'use strict';

// Node-level harness for the theme builder: merges against a real installed
// base theme (helium if present, else any installed icon theme) and validates
// that every icon path in the result resolves to an existing file.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildTheme, writeTheme, writeThemeIfChanged } = require('../lib/themeBuilder');
const { isClaudePath } = require('../lib/decorations');
const { mergeRootScans, unionNames } = require('../lib/discovery');

function findInstalledTheme() {
  const extRoot = path.join(os.homedir(), '.vscode', 'extensions');
  if (!fs.existsSync(extRoot)) return null;
  const dirs = fs.readdirSync(extRoot).sort();
  const preferred = dirs.filter((d) => d.includes('icon-theme')).concat(dirs);
  for (const dir of preferred) {
    const pkgPath = path.join(extRoot, dir, 'package.json');
    if (!fs.existsSync(pkgPath)) continue;
    let pkg;
    try {
      pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    } catch {
      continue;
    }
    const themes = pkg.contributes?.iconThemes || [];
    if (themes.length) {
      return path.join(extRoot, dir, themes[0].path);
    }
  }
  return null;
}

function collectIconPaths(theme) {
  const paths = [];
  for (const def of Object.values(theme.iconDefinitions || {})) {
    if (def.iconPath) paths.push(def.iconPath);
  }
  for (const font of theme.fonts || []) {
    for (const src of font.src || []) {
      if (src.path) paths.push(src.path);
    }
  }
  return paths;
}

// write the theme into a themes/ dir next to a real icons/ copy, mirroring
// the layout inside the extension (overlay paths are ../icons/*.svg)
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-icons-stage-'));
fs.mkdirSync(path.join(stage, 'themes'));
fs.cpSync(path.join(__dirname, '..', 'icons'), path.join(stage, 'icons'), { recursive: true });
const stagedFile = path.join(stage, 'themes', 'claude-icon-theme.json');

// --- standalone theme (no base) ---
const standalone = writeTheme(null, stagedFile);
assert.ok(standalone.iconDefinitions['claude-folder'], 'standalone has claude-folder');
assert.strictEqual(standalone.folderNames['.claude'], 'claude-folder');
assert.strictEqual(standalone.fileNames['claude.md'], 'claude-file');
for (const p of collectIconPaths(standalone)) {
  const resolved = path.resolve(path.dirname(stagedFile), p);
  assert.ok(fs.existsSync(resolved), `standalone icon exists: ${p}`);
}
console.log('ok: standalone theme, all icon paths resolve');

// --- merged theme against a real installed base ---
const basePath = findInstalledTheme();
if (!basePath) {
  console.log('skip: no installed icon theme found to merge against');
} else {
  const merged = writeTheme(basePath, stagedFile, { extended: true });
  const base = JSON.parse(fs.readFileSync(basePath, 'utf8'));

  // base associations survive
  const baseFolderKeys = Object.keys(base.folderNames || {});
  for (const k of baseFolderKeys.slice(0, 20)) {
    assert.ok(merged.folderNames[k], `base folderName kept: ${k}`);
  }
  // claude overlay wins, scoped to standard paths
  assert.strictEqual(merged.folderNames['.claude'], 'claude-folder');
  assert.strictEqual(merged.folderNames['.claude/skills'], 'claude-folder-skills');
  assert.strictEqual(merged.folderNames['.claude/agents'], 'claude-folder-agents');
  assert.strictEqual(merged.folderNamesExpanded['.claude'], 'claude-folder-open');
  assert.strictEqual(merged.folderNamesExpanded['.claude/skills'], 'claude-folder-skills-open');
  assert.strictEqual(merged.fileNames['claude.md'], 'claude-file');
  assert.strictEqual(merged.fileNames['.mcp.json'], 'claude-file-mcp');
  assert.strictEqual(merged.fileNames['.claude/settings.json'], 'claude-file-settings');
  // extended set present (extended: true): bare names anywhere
  assert.strictEqual(merged.folderNames['skills'], 'claude-folder-skills');
  assert.strictEqual(merged.folderNames['hooks'], 'claude-folder-hooks');
  // base defaults survive
  assert.strictEqual(merged.file, base.file);
  assert.strictEqual(merged.folder, base.folder);

  // every icon path (rewritten base + overlay) resolves from themes/ dir
  let checked = 0;
  for (const p of collectIconPaths(merged)) {
    const resolved = path.resolve(path.dirname(stagedFile), p);
    assert.ok(fs.existsSync(resolved), `merged icon exists: ${p} -> ${resolved}`);
    checked += 1;
  }
  console.log(`ok: merged with ${path.basename(basePath)} — ${checked} icon paths resolve`);

  // default (non-extended) build must not touch bare generic names
  const safe = buildTheme(basePath, path.dirname(stagedFile));
  for (const bare of ['skills', 'agents', 'hooks', 'commands', 'plugins', 'workflows']) {
    const icon = safe.folderNames[bare];
    assert.ok(
      icon === undefined || !icon.startsWith('claude-'),
      `bare '${bare}' not claimed by default (got ${icon})`
    );
  }
  assert.strictEqual(safe.folderNames['.claude/skills'], 'claude-folder-skills');
  console.log('ok: default build leaves bare folder names to the base theme');

  // all standard .claude subdirs have scoped icons
  for (const [dir, icon] of [
    ['worktrees', 'claude-folder-worktrees'],
    ['projects', 'claude-folder-history'],
    ['backups', 'claude-folder-archive'],
    ['todos', 'claude-folder-plans'],
    ['daemon', 'claude-folder-internals'],
  ]) {
    assert.strictEqual(merged.folderNames[`.claude/${dir}`], icon, `.claude/${dir}`);
    assert.strictEqual(merged.folderNamesExpanded[`.claude/${dir}`], `${icon}-open`);
  }
  console.log('ok: all standard .claude subdirs have icons, incl. worktrees');

  // per-skill dynamic keys + custom (non-standard) dirs
  const withSkills = buildTheme(basePath, path.dirname(stagedFile), {
    skillNames: ['cdp-browser', 'Grill-Me'],
    customDirNames: ['rvi', 'skills'],
  });
  assert.strictEqual(withSkills.folderNames['skills/cdp-browser'], 'claude-folder-skill-item');
  assert.strictEqual(withSkills.folderNames['skills/grill-me'], 'claude-folder-skill-item');
  assert.strictEqual(withSkills.folderNamesExpanded['skills/grill-me'], 'claude-folder-skill-item');
  assert.strictEqual(withSkills.folderNames['.claude/rvi'], 'claude-folder-custom');
  assert.strictEqual(withSkills.folderNamesExpanded['.claude/rvi'], 'claude-folder-custom-open');
  // a custom name colliding with a standard dir must not override it
  assert.strictEqual(withSkills.folderNames['.claude/skills'], 'claude-folder-skills');
  console.log('ok: skills get Clawd keys, custom .claude dirs get dark starburst');
}

// --- THE multi-window fix: worktree window must derive the same names as the
//     main window, so both write a byte-identical theme file ---
{
  const mainRoot = '/proj/.claude';
  const homeRoot = '/home/user/.claude';
  // a worktree checkout's own .claude does not exist (gitignored)
  const wtRoot = '/proj/.claude/worktrees/wt/.claude';

  const dirs = {
    [mainRoot]: { skills: ['proj-a', 'proj-b', 'proj-c', 'proj-d'], custom: ['rvi'] },
    [homeRoot]: {
      skills: Array.from({ length: 23 }, (_, i) => `home-skill-${i}`),
      custom: ['docs'],
    },
  };
  const exists = (p) => p === mainRoot || p === homeRoot; // wtRoot absent
  const scan = (p) => dirs[p] || { skills: [], custom: [] };

  // main window: sees [mainRoot, homeRoot], empty prior cache
  const mainCache = mergeRootScans({}, [mainRoot, homeRoot], scan, exists);
  const mainNames = unionNames(mainCache);
  assert.strictEqual(mainNames.skillNames.length, 27, 'main sees 4 project + 23 home skills');
  assert.deepStrictEqual(mainNames.customDirNames, ['docs', 'rvi']);

  // worktree window: sees [wtRoot(absent), homeRoot], starts from the shared
  // (persisted) cache the main window left behind
  const wtCache = mergeRootScans(mainCache, [wtRoot, homeRoot], scan, exists);
  const wtNames = unionNames(wtCache);

  assert.deepStrictEqual(wtNames, mainNames, 'worktree window derives identical names');

  const opts = (n) => ({ skillNames: n.skillNames, customDirNames: n.customDirNames });
  const themeMain = JSON.stringify(buildTheme(basePath || null, path.dirname(stagedFile), opts(mainNames)));
  const themeWt = JSON.stringify(buildTheme(basePath || null, path.dirname(stagedFile), opts(wtNames)));
  assert.strictEqual(themeWt, themeMain, 'both windows produce a byte-identical theme');

  // and if the main repo is later deleted, its keys are pruned
  const afterDelete = mergeRootScans(mainCache, [homeRoot], scan, (p) => p === homeRoot);
  assert.ok(!Object.keys(afterDelete).includes(mainRoot), 'deleted root pruned');
  assert.ok(!unionNames(afterDelete).customDirNames.includes('rvi'), 'its custom dirs drop');

  // toggles are honored
  assert.deepStrictEqual(unionNames(mainCache, { skills: false }).skillNames, []);
  assert.deepStrictEqual(unionNames(mainCache, { custom: false }).customDirNames, []);
  console.log('ok: worktree window and main window derive byte-identical themes');
}

// --- atomic, change-only writes (keeps multi-window from blanking icons) ---
{
  const first = writeThemeIfChanged(null, stagedFile);
  assert.strictEqual(first.changed, true, 'first write reports changed');
  const again = writeThemeIfChanged(null, stagedFile);
  assert.strictEqual(again.changed, false, 'identical content is not rewritten');
  const different = writeThemeIfChanged(null, stagedFile, { skillNames: ['x'] });
  assert.strictEqual(different.changed, true, 'changed content is rewritten');
  // no temp files left behind by the atomic rename
  const leftovers = fs
    .readdirSync(path.dirname(stagedFile))
    .filter((f) => f.includes('.tmp-'));
  assert.deepStrictEqual(leftovers, [], 'no .tmp- leftovers');
  console.log('ok: writes are atomic and skipped when unchanged');
}

// --- decoration path matching ---
assert.ok(isClaudePath('/repo/.claude'));
assert.ok(isClaudePath('/repo/CLAUDE.md'));
assert.ok(isClaudePath('/repo/CLAUDE.local.md'));
assert.ok(isClaudePath('/repo/.claude/skills'));
assert.ok(isClaudePath('/Users/x/.claude/agents'));
assert.ok(isClaudePath('/repo/.claude/hooks'));
assert.ok(isClaudePath('/repo/.claude/settings.json'));
assert.ok(!isClaudePath('/repo/.claude/rvi/skills'), 'nested skills not loaded by Claude — not badged');
assert.ok(!isClaudePath('/repo/skills'), 'bare skills dir not badged');
assert.ok(!isClaudePath('/repo/src/hooks'), 'react hooks dir not badged');
assert.ok(!isClaudePath('/repo/src/agents'), 'agents outside .claude not badged');
assert.ok(!isClaudePath('/repo/settings.json'), 'settings.json outside .claude not badged');
assert.ok(isClaudePath('/repo/.mcp.json'));
assert.ok(!isClaudePath('/repo/readme.md'));
assert.ok(isClaudePath('/Users/x/.claude/skills/cdp-browser'), 'installed skill folder badged');
assert.ok(!isClaudePath('/repo/skills/cdp-browser'), 'skill copy outside .claude not badged');
// the worktrees dir itself is a standard .claude subdir…
assert.ok(isClaudePath('/repo/.claude/worktrees'));
assert.ok(isClaudePath('/repo/.claude/projects'), 'standard subdirs badged');
// …but nothing inside it is painted — ephemeral checkouts
assert.ok(!isClaudePath('/repo/.claude/worktrees/wt/AGENTS.md'));
assert.ok(!isClaudePath('/repo/.claude/worktrees/wt/CLAUDE.md'));
assert.ok(!isClaudePath('/repo/.claude/worktrees/wt/.claude/settings.local.json'));
assert.ok(!isClaudePath('/repo/.claude/worktrees/wt'));
assert.ok(isClaudePath('/repo/.claude/settings.local.json'), 'main repo settings.local.json still badged');
console.log('ok: decoration path matching');

fs.rmSync(stage, { recursive: true, force: true });
console.log('all tests passed');
