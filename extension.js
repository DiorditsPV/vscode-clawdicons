'use strict';

const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { writeThemeIfChanged } = require('./lib/themeBuilder');
const { createProvider } = require('./lib/decorations');
const { SUBDIR_ICONS } = require('./lib/associations');
const { mergeRootScans, unionNames } = require('./lib/discovery');

const THEME_ID = 'clawdicons';
// pre-rename id; migrate a leftover setting so the icons don't silently vanish
const LEGACY_THEME_ID = 'claude-icons';
const THEME_FILE = path.join('themes', 'claude-icon-theme.json');
const STATE_BASE_THEME = 'clawdicons.baseTheme';
const STATE_PROMPTED = 'clawdicons.promptedActivation';
const STATE_ROOT_SCANS = 'clawdicons.rootScans';

function config() {
  return vscode.workspace.getConfiguration('clawdicons');
}

/** Find the theme JSON contributed by any installed extension under the given icon-theme id. */
function resolveIconTheme(themeId) {
  if (!themeId || themeId === THEME_ID) return null;
  for (const ext of vscode.extensions.all) {
    const themes = ext.packageJSON?.contributes?.iconThemes || [];
    for (const theme of themes) {
      if (theme.id === themeId) {
        return path.join(ext.extensionPath, theme.path);
      }
    }
  }
  return null;
}

/** All installed icon themes except ours, for the base-theme quick pick. */
function listIconThemes() {
  const found = [];
  for (const ext of vscode.extensions.all) {
    const themes = ext.packageJSON?.contributes?.iconThemes || [];
    for (const theme of themes) {
      if (theme.id !== THEME_ID) {
        found.push({ id: theme.id, label: theme.label || theme.id, ext: ext.id });
      }
    }
  }
  return found;
}

/** Pick the base theme id: explicit setting > remembered > currently active. */
function baseThemeId(context) {
  const configured = config().get('baseTheme');
  if (configured) return configured;
  const remembered = context.globalState.get(STATE_BASE_THEME);
  if (remembered) return remembered;
  const active = vscode.workspace.getConfiguration('workbench').get('iconTheme');
  return active && active !== THEME_ID ? active : null;
}

/** .claude roots to scan: every workspace folder plus the home dir. */
function claudeRoots() {
  const roots = (vscode.workspace.workspaceFolders || []).map((wf) =>
    path.join(wf.uri.fsPath, '.claude')
  );
  roots.push(path.join(os.homedir(), '.claude'));
  return roots;
}

function subdirs(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const names = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    try {
      // stat (not dirent) so symlinked skill dirs count
      if (fs.statSync(path.join(dir, entry.name)).isDirectory()) {
        names.push(entry.name.toLowerCase());
      }
    } catch {
      /* dangling symlink */
    }
  }
  return names;
}

/**
 * Scan one .claude root for the dynamic bits: installed skill names (dirs in
 * skills/) and non-standard top-level dirs (personal KBs etc.).
 * @returns {{skills: string[], custom: string[]}}
 */
function scanRoot(root) {
  const skills = subdirs(path.join(root, 'skills'));
  const custom = subdirs(root).filter((n) => !SUBDIR_ICONS[n]);
  return { skills, custom };
}

/**
 * The dynamic keys must be identical no matter which window writes the shared
 * theme file — otherwise opening a second window (e.g. a worktree, whose
 * .claude has fewer skills) would rewrite the file and drop icons everywhere.
 * So we keep a per-root scan cache in (cross-window) globalState, refresh the
 * roots this window can see, drop roots that no longer exist, and build the
 * union. A worktree window that can't see the main repo's .claude still emits
 * the cached main-repo keys, so the file it writes is byte-identical.
 * @returns {{skillNames: string[], customDirNames: string[]}}
 */
function discoverNames(context) {
  const prior = context.globalState.get(STATE_ROOT_SCANS) || {};
  const cache = mergeRootScans(prior, claudeRoots(), scanRoot, fs.existsSync);
  context.globalState.update(STATE_ROOT_SCANS, cache);
  return unionNames(cache, {
    skills: config().get('skillFolderIcons'),
    custom: config().get('customDirIcons'),
  });
}

/** Rebuild the merged theme file. Returns {changed, basePath}. */
function rebuild(context) {
  const outFile = path.join(context.extensionPath, THEME_FILE);
  const id = baseThemeId(context);
  const basePath = resolveIconTheme(id);
  if (id && basePath) context.globalState.update(STATE_BASE_THEME, id);

  const { skillNames, customDirNames } = discoverNames(context);
  const { changed } = writeThemeIfChanged(basePath, outFile, {
    extended: config().get('extendedFolderIcons'),
    skillNames,
    customDirNames,
  });
  return { changed, basePath, baseId: basePath ? id : null };
}

function activeIconTheme() {
  return vscode.workspace.getConfiguration('workbench').get('iconTheme');
}

async function useClaudeTheme() {
  await vscode.workspace
    .getConfiguration('workbench')
    .update('iconTheme', THEME_ID, vscode.ConfigurationTarget.Global);
}

async function promptReload(message) {
  const pick = await vscode.window.showInformationMessage(message, 'Reload Window');
  if (pick === 'Reload Window') {
    vscode.commands.executeCommand('workbench.action.reloadWindow');
  }
}

function activate(context) {
  // the extension used to ship the theme under a different id; if that stale
  // value is still selected, point it at the current one so icons persist
  if (activeIconTheme() === LEGACY_THEME_ID && !resolveIconTheme(LEGACY_THEME_ID)) {
    useClaudeTheme();
  }

  // path-aware ✻ badges, independent of the icon theme
  let decoRegistration;
  const syncDecorations = () => {
    if (config().get('decorations.enabled')) {
      if (!decoRegistration) {
        decoRegistration = vscode.window.registerFileDecorationProvider(createProvider(vscode));
        context.subscriptions.push(decoRegistration);
      }
    } else if (decoRegistration) {
      decoRegistration.dispose();
      decoRegistration = undefined;
    }
  };
  syncDecorations();

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(async (e) => {
      if (e.affectsConfiguration('clawdicons.decorations.enabled')) syncDecorations();
      if (
        e.affectsConfiguration('clawdicons.baseTheme') ||
        e.affectsConfiguration('clawdicons.extendedFolderIcons') ||
        e.affectsConfiguration('clawdicons.skillFolderIcons') ||
        e.affectsConfiguration('clawdicons.customDirIcons')
      ) {
        const { changed } = rebuild(context);
        if (changed && activeIconTheme() === THEME_ID) {
          promptReload('ClawdIcons theme was rebuilt. Reload to apply.');
        }
      }
    }),

    vscode.commands.registerCommand('clawdicons.rebuild', async () => {
      const { changed, baseId } = rebuild(context);
      const base = baseId ? `base: ${baseId}` : 'standalone (no base theme)';
      if (activeIconTheme() !== THEME_ID) await useClaudeTheme();
      if (changed) {
        promptReload(`ClawdIcons rebuilt (${base}). Reload to apply.`);
      } else {
        vscode.window.showInformationMessage(`ClawdIcons is up to date (${base}).`);
      }
    }),

    vscode.commands.registerCommand('clawdicons.selectBaseTheme', async () => {
      const themes = listIconThemes();
      const pick = await vscode.window.showQuickPick(
        themes.map((t) => ({ label: t.label, description: t.id })),
        { placeHolder: 'Icon theme to merge Claude icons into' }
      );
      if (!pick) return;
      await config().update('baseTheme', pick.description, vscode.ConfigurationTarget.Global);
      // the onDidChangeConfiguration handler picks it up and rebuilds
    }),

    vscode.commands.registerCommand('clawdicons.activate', async () => {
      rebuild(context);
      await useClaudeTheme();
      promptReload('ClawdIcons enabled. Reload to apply.');
    })
  );

  // keep the merged theme in sync with base-theme updates (new extension versions)
  try {
    const { changed } = rebuild(context);
    if (changed && activeIconTheme() === THEME_ID) {
      promptReload('ClawdIcons theme was updated. Reload to apply.');
    } else if (activeIconTheme() !== THEME_ID && !context.globalState.get(STATE_PROMPTED)) {
      context.globalState.update(STATE_PROMPTED, true);
      vscode.window
        .showInformationMessage(
          'ClawdIcons: show Claude icons for .claude/, skills, agents, CLAUDE.md on top of your current icon theme?',
          'Enable', 'Not now'
        )
        .then(async (pick) => {
          if (pick === 'Enable') {
            await useClaudeTheme();
          }
        });
    }
  } catch (err) {
    console.error('ClawdIcons: rebuild failed', err);
  }
}

function deactivate() {}

module.exports = { activate, deactivate };
