# OSRS Recap

A year in review for any player or group, built in the browser from Wise Old Man or CrystalMathLabs, with the bosses
on a 3D stage. Vite + TypeScript, no framework, no server. This repo is public and standalone.

Read `CONTRIBUTING.md` first (original work only, be gentle with the trackers, design, commits). Depth:
`docs/architecture.md`, `docs/data-sources.md`, `docs/development.md`.

## Playbooks (`.claude/skills/`)
| Request | Skill |
|---|---|
| Cards, story, pickers, trackers, caching, the stage, scenes, counter; running and checking the page | `develop` |
| Push, deploy to GitHub Pages, SEO text, share and preview pictures | `release` |

If you had to search for something a playbook should have told you, or found a line in one wrong, fix it in the same
commit: one line per fact, no history.

## Rules
- Code, comments, UI text, docs and commit messages describe the game, the trackers and this page only. Never name
  private projects, servers, hosts or tools. Private notes go in `CLAUDE.local.md` (gitignored) or Claude memory.
- `src/scenes/` is generated: never edit it by hand.
- Preview pictures never show a player or a group.
- Smallest change that satisfies the request. Never claim "fixed" without evidence; say what was not tested.
- UI changes: look at them in a real browser, wide and narrow, before calling them done.
- Say "clicks", not "taps".

## Commits
- `Area: what changed`, one plain sentence (areas in `CONTRIBUTING.md`).
- Commit finished work before the turn ends, by explicit path; never `git add -A`, never `--no-verify`.
- No AI credit lines. 7-bit ASCII everywhere; `.githooks/` and CI check both. Never rewrite pushed history.
- A push to `main` deploys the page: read the `release` skill first.
