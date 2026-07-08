'use strict';

const fs = require('fs');
const path = require('path');
const { buildOverlay } = require('./associations');

/**
 * VS Code cannot extend a file-icon theme in place, so this module clones the
 * user's base icon theme JSON, rewrites its relative icon paths to keep
 * pointing into the base extension's directory, and overlays the Claude
 * definitions on top. The result is written to themes/claude-icon-theme.json
 * inside this extension, which package.json contributes as theme id
 * "clawdicons".
 */

function rewriteIconPaths(defs, baseDir, outDir) {
  const out = {};
  for (const [id, def] of Object.entries(defs || {})) {
    const clone = { ...def };
    if (clone.iconPath && !path.isAbsolute(clone.iconPath)) {
      const abs = path.resolve(baseDir, clone.iconPath);
      let rel = path.relative(outDir, abs);
      if (path.sep === '\\') rel = rel.split('\\').join('/');
      clone.iconPath = rel;
    }
    out[id] = clone;
  }
  return out;
}

function rewriteFonts(fonts, baseDir, outDir) {
  if (!Array.isArray(fonts)) return fonts;
  return fonts.map((font) => ({
    ...font,
    src: (font.src || []).map((src) => {
      if (!src.path || path.isAbsolute(src.path)) return src;
      const abs = path.resolve(baseDir, src.path);
      let rel = path.relative(outDir, abs);
      if (path.sep === '\\') rel = rel.split('\\').join('/');
      return { ...src, path: rel };
    }),
  }));
}

/**
 * Merge a base icon theme with the Claude overlay.
 * @param {string|null} baseThemePath absolute path to the base theme JSON, or
 *   null for the standalone (Claude-only) theme.
 * @param {string} outDir directory the merged theme will be written to.
 * @param {{extended?: boolean}} options
 * @returns {object} merged theme JSON object
 */
function buildTheme(baseThemePath, outDir, options = {}) {
  const overlay = buildOverlay(options);

  if (!baseThemePath) {
    // standalone: Claude icons + neutral defaults so the explorer isn't bare
    return {
      iconDefinitions: overlay.iconDefinitions,
      folderNames: overlay.folderNames,
      folderNamesExpanded: overlay.folderNamesExpanded,
      fileNames: overlay.fileNames,
      file: 'claude-fallback-file',
      folder: 'claude-fallback-folder',
      folderExpanded: 'claude-fallback-folder-open',
      hidesExplorerArrows: false,
    };
  }

  const base = JSON.parse(fs.readFileSync(baseThemePath, 'utf8'));
  const baseDir = path.dirname(baseThemePath);

  const merged = { ...base };
  merged.iconDefinitions = {
    ...rewriteIconPaths(base.iconDefinitions, baseDir, outDir),
    ...overlay.iconDefinitions,
  };
  if (base.fonts) merged.fonts = rewriteFonts(base.fonts, baseDir, outDir);
  merged.folderNames = { ...(base.folderNames || {}), ...overlay.folderNames };
  merged.folderNamesExpanded = {
    ...(base.folderNamesExpanded || {}),
    ...overlay.folderNamesExpanded,
  };
  merged.fileNames = { ...(base.fileNames || {}), ...overlay.fileNames };

  // light/highContrast blocks fall back to the defaults above for any key
  // they don't override, but if they define their own name maps the Claude
  // entries must win there too
  for (const variant of ['light', 'highContrast']) {
    const block = base[variant];
    if (!block || typeof block !== 'object') continue;
    const cloned = { ...block };
    if (cloned.folderNames) cloned.folderNames = { ...cloned.folderNames, ...overlay.folderNames };
    if (cloned.folderNamesExpanded) {
      cloned.folderNamesExpanded = { ...cloned.folderNamesExpanded, ...overlay.folderNamesExpanded };
    }
    if (cloned.fileNames) cloned.fileNames = { ...cloned.fileNames, ...overlay.fileNames };
    merged[variant] = cloned;
  }

  return merged;
}

/**
 * Write `content` to `outFile` only if it differs from what's already there,
 * and do it atomically (temp file + rename) so a file watcher — VS Code
 * watches the active icon theme — never observes a half-written file. This is
 * what keeps a second window (e.g. a worktree) from momentarily blanking the
 * icons in every window while the theme is being rewritten.
 */
function atomicWriteIfChanged(outFile, content) {
  let before = null;
  try {
    before = fs.readFileSync(outFile, 'utf8');
  } catch {
    /* not present yet */
  }
  if (before === content) return false;
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const tmp = `${outFile}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, outFile);
  return true;
}

/**
 * Build the merged theme and write it only when it changed.
 * @returns {{merged: object, changed: boolean}}
 */
function writeThemeIfChanged(baseThemePath, outFile, options = {}) {
  const merged = buildTheme(baseThemePath, path.dirname(outFile), options);
  const changed = atomicWriteIfChanged(outFile, JSON.stringify(merged, null, 1));
  return { merged, changed };
}

/** Build and write the theme file. Returns the merged object. */
function writeTheme(baseThemePath, outFile, options = {}) {
  return writeThemeIfChanged(baseThemePath, outFile, options).merged;
}

module.exports = { buildTheme, writeTheme, writeThemeIfChanged };
