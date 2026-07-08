'use strict';

// Everything Claude-related that gets an icon or a decoration badge.
// Icons apply only to paths Claude Code actually loads from. folderNames/
// fileNames keys support one parent segment ('.claude/skills' matches a
// skills dir whose direct parent is .claude — project or ~/.claude), so the
// default set is scoped; a bare skills/ elsewhere stays untouched. Bare-name
// matching anywhere is opt-in via clawdicons.extendedFolderIcons.

const ICON_DEFINITIONS = {
  'claude-folder': { iconPath: '../icons/folder-claude.svg' },
  'claude-folder-open': { iconPath: '../icons/folder-claude-open.svg' },
  'claude-folder-skills': { iconPath: '../icons/folder-claude-skills.svg' },
  'claude-folder-skills-open': { iconPath: '../icons/folder-claude-skills-open.svg' },
  'claude-folder-agents': { iconPath: '../icons/folder-claude-agents.svg' },
  'claude-folder-agents-open': { iconPath: '../icons/folder-claude-agents-open.svg' },
  'claude-folder-commands': { iconPath: '../icons/folder-claude-commands.svg' },
  'claude-folder-commands-open': { iconPath: '../icons/folder-claude-commands-open.svg' },
  'claude-folder-hooks': { iconPath: '../icons/folder-claude-hooks.svg' },
  'claude-folder-hooks-open': { iconPath: '../icons/folder-claude-hooks-open.svg' },
  'claude-folder-plugins': { iconPath: '../icons/folder-claude-plugins.svg' },
  'claude-folder-plugins-open': { iconPath: '../icons/folder-claude-plugins-open.svg' },
  'claude-folder-workflows': { iconPath: '../icons/folder-claude-workflows.svg' },
  'claude-folder-workflows-open': { iconPath: '../icons/folder-claude-workflows-open.svg' },
  'claude-folder-worktrees': { iconPath: '../icons/folder-claude-worktrees.svg' },
  'claude-folder-worktrees-open': { iconPath: '../icons/folder-claude-worktrees-open.svg' },
  'claude-folder-archive': { iconPath: '../icons/folder-claude-archive.svg' },
  'claude-folder-archive-open': { iconPath: '../icons/folder-claude-archive-open.svg' },
  'claude-folder-history': { iconPath: '../icons/folder-claude-history.svg' },
  'claude-folder-history-open': { iconPath: '../icons/folder-claude-history-open.svg' },
  'claude-folder-internals': { iconPath: '../icons/folder-claude-internals.svg' },
  'claude-folder-internals-open': { iconPath: '../icons/folder-claude-internals-open.svg' },
  'claude-folder-plans': { iconPath: '../icons/folder-claude-plans.svg' },
  'claude-folder-plans-open': { iconPath: '../icons/folder-claude-plans-open.svg' },
  'claude-folder-custom': { iconPath: '../icons/folder-claude-custom.svg' },
  'claude-folder-custom-open': { iconPath: '../icons/folder-claude-custom-open.svg' },
  'claude-folder-skill-item': { iconPath: '../icons/folder-skill-item.svg' },
  'claude-file': { iconPath: '../icons/file-claude.svg' },
  'claude-file-skill': { iconPath: '../icons/file-skill.svg' },
  'claude-file-settings': { iconPath: '../icons/file-claude-settings.svg' },
  'claude-file-ignore': { iconPath: '../icons/file-claude-ignore.svg' },
  'claude-file-mcp': { iconPath: '../icons/file-mcp.svg' },
  // neutral fallbacks, used only by the standalone theme (no base theme found)
  'claude-fallback-file': { iconPath: '../icons/file.svg' },
  'claude-fallback-folder': { iconPath: '../icons/folder.svg' },
  'claude-fallback-folder-open': { iconPath: '../icons/folder-open.svg' },
};

// every standard dir that lives directly under .claude (project or ~/.claude)
const SUBDIR_ICONS = {
  // content the user authors
  'skills': 'claude-folder-skills',
  'agents': 'claude-folder-agents',
  'commands': 'claude-folder-commands',
  'hooks': 'claude-folder-hooks',
  'plugins': 'claude-folder-plugins',
  'workflows': 'claude-folder-workflows',
  'output-styles': 'claude-folder-commands',
  // worktree checkouts
  'worktrees': 'claude-folder-worktrees',
  // session history and state
  'projects': 'claude-folder-history',
  'sessions': 'claude-folder-history',
  'session-env': 'claude-folder-history',
  'shell-snapshots': 'claude-folder-history',
  'file-history': 'claude-folder-history',
  // archives and caches
  'backups': 'claude-folder-archive',
  'skills-archive': 'claude-folder-archive',
  'downloads': 'claude-folder-archive',
  'cache': 'claude-folder-archive',
  'paste-cache': 'claude-folder-archive',
  // planning
  'plans': 'claude-folder-plans',
  'todos': 'claude-folder-plans',
  // runtime internals
  'daemon': 'claude-folder-internals',
  'ide': 'claude-folder-internals',
  'chrome': 'claude-folder-internals',
  'jobs': 'claude-folder-internals',
  'tasks': 'claude-folder-internals',
  'telemetry': 'claude-folder-internals',
  'statsig': 'claude-folder-internals',
};

// standard Claude Code locations only
const FOLDER_NAMES = {
  '.claude': 'claude-folder',
  '.claude-plugin': 'claude-folder-plugins',
};
for (const [name, icon] of Object.entries(SUBDIR_ICONS)) {
  FOLDER_NAMES[`.claude/${name}`] = icon;
}

// bare names matched anywhere (e.g. skill-bank repos), opt-in
// (clawdicons.extendedFolderIcons); only authored-content dirs — bare
// 'cache'/'tasks'/... are far too generic
const FOLDER_NAMES_EXTENDED = {
  'skills': 'claude-folder-skills',
  'agents': 'claude-folder-agents',
  'commands': 'claude-folder-commands',
  'hooks': 'claude-folder-hooks',
  'plugins': 'claude-folder-plugins',
  'workflows': 'claude-folder-workflows',
  'output-styles': 'claude-folder-commands',
};

const FILE_NAMES = {
  // CLAUDE.md/AGENTS.md are picked up in any traversed directory, and a file
  // literally named SKILL.md is Claude's skill format — these stay global
  'claude.md': 'claude-file',
  'claude.local.md': 'claude-file',
  'agents.md': 'claude-file',
  'skill.md': 'claude-file-skill',
  '.claudeignore': 'claude-file-ignore',
  '.claude.json': 'claude-file-settings',
  '.mcp.json': 'claude-file-mcp',
  '.claude/settings.json': 'claude-file-settings',
  '.claude/settings.local.json': 'claude-file-settings',
};

function openVariants(folderNames) {
  const out = {};
  for (const [name, icon] of Object.entries(folderNames)) {
    out[name] = `${icon}-open`;
  }
  return out;
}

/**
 * The Claude overlay in icon-theme JSON shape. iconPath values are relative
 * to the themes/ directory where the generated theme file lives.
 *
 * skillNames: names of actually installed skills (dirs in .claude/skills of
 * the workspace or ~/.claude). Icon themes can't express "any child of
 * .claude/skills", so per-skill keys 'skills/<name>' are generated instead —
 * the Clawd mascot marks each installed skill folder. Caveat: such a key
 * matches any dir with that exact name whose parent is named 'skills'.
 *
 * customDirNames: non-standard dirs found directly inside a .claude/ (user
 * KBs and the like) — marked with the dark starburst variant, same
 * scan-and-generate approach.
 */
function buildOverlay({ extended = false, skillNames = [], customDirNames = [] } = {}) {
  const folderNames = extended
    ? { ...FOLDER_NAMES, ...FOLDER_NAMES_EXTENDED }
    : { ...FOLDER_NAMES };
  for (const name of customDirNames) {
    const key = `.claude/${String(name).toLowerCase()}`;
    if (!folderNames[key]) folderNames[key] = 'claude-folder-custom';
  }
  const folderNamesExpanded = openVariants(folderNames);
  for (const name of skillNames) {
    const key = `skills/${String(name).toLowerCase()}`;
    folderNames[key] = 'claude-folder-skill-item';
    folderNamesExpanded[key] = 'claude-folder-skill-item';
  }
  return {
    iconDefinitions: { ...ICON_DEFINITIONS },
    folderNames,
    folderNamesExpanded,
    fileNames: { ...FILE_NAMES },
  };
}

module.exports = { buildOverlay, SUBDIR_ICONS, FOLDER_NAMES, FOLDER_NAMES_EXTENDED, FILE_NAMES };
