# Changelog

## 0.8.0

- Bigger folder icons: the folder shape is drawn tall (filling more of the 24px viewBox) and the glyph enlarged, so icons read noticeably larger at explorer size. VS Code fixes file icons to a 16px box with no size setting, so filling the viewBox is the only theme-side lever — this uses it.

## 0.7.1

- Display name styled as **ClawdIcons** (identifiers stay lowercase `clawdicons`).

## 0.7.0

- Renamed to **ClawdIcons** (from "Claude Icons") — clearer that it's an unofficial, community project. Extension id, icon-theme id, commands and settings are now under `clawdicons.*`; a leftover `claude-icons` icon-theme selection is migrated automatically.
- Marketplace icon fixed: the white background is gone — the tile now has fully transparent rounded corners (rendered full-bleed, then masked), so it sits cleanly on light and dark themes.

## 0.6.1

- Extracted the cross-window name union into a pure, tested module; added a test asserting a worktree window and the main window derive byte-identical themes (the actual multi-window fix).
- README: note that discovered skill/custom-dir keys are unioned across all opened `.claude/` roots.

## 0.6.0

- Fixed icons breaking when a second window (e.g. a `.claude/worktrees/` checkout) is opened and not restoring after closing it. The generated theme file is now written atomically and only when its content actually changed, and the dynamic skill/custom-dir keys are unioned across all known `.claude` roots (cached in global state) so every window writes a byte-identical file.
- `.claude` now uses the same pure starburst icon as `CLAUDE.md` (previously a folder-with-glyph).
- Added a Marketplace/gallery icon (`icon.png`).

## 0.5.0

- Folder glyphs are ~35% bigger — legible at explorer size.
- Every standard `.claude/` subdir now has an icon: `worktrees` (git branch), `projects`/`sessions`/`session-env`/`shell-snapshots`/`file-history` (clock), `backups`/`skills-archive`/`downloads`/`cache`/`paste-cache` (box), `plans`/`todos` (check), `daemon`/`ide`/`chrome`/`jobs`/`tasks`/`telemetry`/`statsig` (gear).
- Non-standard dirs found directly inside `.claude/` (personal KBs etc.) get a dark-starburst folder (Simple Icons Claude glyph, `clawdicons.customDirIcons`).

## 0.4.0

- Installed skill folders (`.claude/skills/<name>` in the workspace or `~/.claude`) are marked with **Clawd**, the Claude Code mascot, via per-skill icon keys generated at startup (`clawdicons.skillFolderIcons`, on by default). Icon themes can't express "any child of .claude/skills", so keys are generated per installed skill name; a same-named dir under another `skills/` parent will match too.
- Nothing under `.claude/worktrees/` (ephemeral worktree checkouts) gets the ✻ badge anymore. Note: file *icons* inside worktrees can't be excluded — icon themes match at most parent/name.
- Skill folders under `.claude/skills` also get the ✻ badge.

## 0.3.0

- Icons and ✻ badges now apply only to standard Claude Code paths: `skills/`, `agents/`, `commands/`, `hooks/`, `plugins/`, `workflows/`, `output-styles/` are painted only as direct children of `.claude/` (project or `~/.claude`). A bare `skills/` elsewhere, or nested like `.claude/foo/skills`, stays untouched.
- All standard `.claude/` subdirs get icons by default now that they are path-scoped (previously `commands`/`hooks`/`plugins`/`workflows` were opt-in).
- `clawdicons.extendedFolderIcons` now means: also paint bare names (`skills`, `agents`, …) anywhere — for skill-bank repos.
- Added icons for `.claude/settings.json` and `.claude/settings.local.json`; dropped the non-standard `mcp.json` (only `.mcp.json` is painted).

## 0.2.0

- The Claude spark is now the official starburst symbol (Wikimedia Commons "Claude AI symbol.svg", CC0, as published on anthropic.com), in brand terracotta `#D97757`.
- `CLAUDE.md` / `CLAUDE.local.md` / `AGENTS.md` now use the pure starburst as their file icon.

## 0.1.0

- Initial release.
- Merged icon theme: clones the active base icon theme and overlays Claude icons for `.claude/`, `.claude-plugin/`, `skills/`, `agents/`, `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `SKILL.md`, `.mcp.json`, `.claudeignore`, `.claude.json`.
- Optional extended folder icons: `commands/`, `hooks/`, `plugins/`, `workflows/`, `output-styles/`.
- Path-aware `✻` file decorations with themable color `clawdicons.decorationForeground`.
