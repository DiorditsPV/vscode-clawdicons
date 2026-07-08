'use strict';

const path = require('path');
const { SUBDIR_ICONS } = require('./associations');

// Badges follow the same rule as icons: only standard Claude Code paths.
// Generic dir names (skills, hooks, ...) and settings files are badged only
// as direct children of .claude — a skills/ dir elsewhere (or nested deeper,
// like .claude/foo/skills) is not picked up by Claude and stays unpainted.
const CLAUDE_DIRS = new Set(['.claude', '.claude-plugin']);
const CLAUDE_SUBDIRS = new Set(Object.keys(SUBDIR_ICONS));
const CLAUDE_FILES = new Set([
  'claude.md', 'claude.local.md', 'agents.md', 'skill.md',
  '.claudeignore', '.claude.json', '.mcp.json',
]);
const CLAUDE_SETTINGS_FILES = new Set(['settings.json', 'settings.local.json']);

/** @returns {boolean} whether the path should carry the Claude badge */
function isClaudePath(fsPath) {
  const segments = fsPath.split(path.sep).map((s) => s.toLowerCase());
  const base = segments[segments.length - 1];
  if (!base) return false;
  // .claude/worktrees/ holds ephemeral checkouts of the whole repo; nothing
  // inside them should be painted, even Claude-named files
  for (let i = 0; i < segments.length - 2; i++) {
    if (segments[i] === '.claude' && segments[i + 1] === 'worktrees') return false;
  }
  if (CLAUDE_DIRS.has(base) || CLAUDE_FILES.has(base)) return true;
  const parent = segments[segments.length - 2];
  if (parent === 'skills' && segments[segments.length - 3] === '.claude') {
    return true; // an installed skill folder
  }
  if (parent !== '.claude') return false;
  return CLAUDE_SUBDIRS.has(base) || CLAUDE_SETTINGS_FILES.has(base);
}

function createProvider(vscode) {
  return {
    provideFileDecoration(uri) {
      if (uri.scheme !== 'file' && uri.scheme !== 'vscode-remote') return undefined;
      if (!isClaudePath(uri.fsPath)) return undefined;
      return {
        badge: '✻',
        color: new vscode.ThemeColor('clawdicons.decorationForeground'),
        tooltip: 'Claude',
        propagate: false,
      };
    },
  };
}

module.exports = { createProvider, isClaudePath };
