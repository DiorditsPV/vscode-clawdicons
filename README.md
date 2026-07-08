# ClawdIcons

File and folder icons for **Claude Code** artifacts, merged on top of your current VS Code icon theme — plus path-aware `✻` badges.

> An unofficial, community project — not affiliated with or endorsed by Anthropic.

## What gets an icon

Only paths Claude Code actually loads from — a `skills/` directory somewhere Claude wouldn't pick it up stays unpainted.

| Item | Icon |
| --- | --- |
| `.claude/` (anywhere, incl. `~/.claude`) | official Claude starburst on a terracotta folder |
| `.claude-plugin/` | puzzle folder |
| `.claude/skills/` | lightning folder |
| `.claude/agents/` | person folder |
| `.claude/commands/`, `.claude/output-styles/` | terminal folder |
| `.claude/hooks/` | hook folder |
| `.claude/plugins/` | puzzle folder |
| `.claude/workflows/` | sync folder |
| `.claude/skills/<installed skill>/` | Clawd, the Claude Code mascot |
| `.claude/worktrees/` | git-branch folder |
| `.claude/projects\|sessions\|session-env\|shell-snapshots\|file-history/` | clock folder |
| `.claude/backups\|skills-archive\|downloads\|cache\|paste-cache/` | box folder |
| `.claude/plans\|todos/` | check folder |
| `.claude/daemon\|ide\|chrome\|jobs\|tasks\|telemetry\|statsig/` | gear folder |
| non-standard dirs inside `.claude/` | dark starburst folder |
| `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md` | official starburst |
| `SKILL.md` | lightning document |
| `.mcp.json` | plug |
| `.claudeignore` | blocked document |
| `.claude.json`, `.claude/settings.json`, `.claude/settings.local.json` | gear document |

Directory associations match one parent segment (a VS Code icon-theme capability), so `skills/` gets its icon only as a direct child of `.claude/` — a bare `skills/` at repo root or nested deeper does not. If you *want* bare names painted anywhere (e.g. a skill-bank repo), enable `clawdicons.extendedFolderIcons`.

Skill folders and non-standard `.claude/` dirs are matched dynamically: on startup the extension scans `.claude/` of the workspace and `~/.claude/`, generating a per-skill icon key for each installed skill and a dark-starburst key for every non-standard dir it finds (run *ClawdIcons: Rebuild* after adding skills mid-session). Disable via `clawdicons.skillFolderIcons` / `clawdicons.customDirIcons`.

Because VS Code contributes a single icon-theme file shared by every window, these discovered keys are unioned and cached across all `.claude/` roots you've opened (pruned when a root is deleted), so opening a second window — e.g. a `.claude/worktrees/` checkout — never rewrites the file and blanks your icons. A side effect: a `skills/<name>` or `.claude/<custom>` folder in one project can pick up an icon from a same-named folder discovered in another; harmless, and it clears once the other project's `.claude` is gone.

Independently of the icon theme, a **`✻` badge** (Claude terracotta) marks Claude-related files and folders in the explorer, following the same standard-paths rule. Nothing under `.claude/worktrees/` (ephemeral checkouts) is badged; note that file *icons* in there can't be suppressed — VS Code icon themes match at most one parent segment and have no negative rules.

## How it works

VS Code icon themes are all-or-nothing — an extension can't inject icons into someone else's theme. So on activation this extension **clones your active icon theme** (Helium, Material, Seti, …), rewrites its icon paths, overlays the Claude definitions, and registers the result as the icon theme **“ClawdIcons (your theme + Claude)”**. Everything looks exactly like your theme, except Claude artifacts.

- The merged theme is rebuilt automatically when settings change and on startup (e.g. after the base theme updates); you'll be prompted to reload when it changes.
- No base theme installed? A minimal standalone theme with neutral defaults is used.

## Commands

- **ClawdIcons: Enable (merge into current icon theme)** — build and switch to the merged theme.
- **ClawdIcons: Rebuild Merged Icon Theme** — force a rebuild (e.g. after updating the base theme).
- **ClawdIcons: Select Base Icon Theme** — choose which installed icon theme to merge into.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `clawdicons.baseTheme` | `null` | Icon theme id to merge into. Default: the theme active on first run. |
| `clawdicons.decorations.enabled` | `true` | `✻` badge + tint on Claude paths. |
| `clawdicons.extendedFolderIcons` | `false` | Also paint bare dir names (`skills`, `agents`, `hooks`, …) anywhere, not only under `.claude/`. |

Badge color is themable via the `clawdicons.decorationForeground` color (default `#D97757`).

## Credits

The Claude starburst glyph is the official symbol as published on anthropic.com, taken from [Wikimedia Commons "Claude AI symbol.svg"](https://commons.wikimedia.org/wiki/File:Claude_AI_symbol.svg) (CC0 / public domain), recolored to brand terracotta `#D97757`. The reference copy lives in `tools/claude-symbol-official.svg`.

## Development

```bash
python3 tools/generate-icons.py   # regenerate SVGs
node test/build-theme.test.js     # merge-logic tests against installed themes
npm run package                   # build the .vsix
```
