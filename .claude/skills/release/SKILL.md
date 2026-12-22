---
name: release
description: Ship the recap page and its search and share text - "push it", "deploy the recap", "is it live", "pages failed", "better seo", "share picture", "og image", "social preview", "readme screenshot", "favicon". What a push to main does, how to push without deploying, and the picture and share-text rules.
---
# release

- **A push to `main` is a deploy**: `.github/workflows/pages.yml` tests, builds with the repository variable
  `COUNTER_URL` and publishes https://roe69.github.io/osrs-recap/. Do it only when the owner asked, and watch it to the end.
- `[skip ci]` in the head commit pushes without deploying: only for changes the page does not contain (docs, `CLAUDE.md`,
  `.claude/`, `tools/`).
- Before a push: `npm run typecheck`, `npm test`, `npm run build`.
- The stage is the boss simulator's own Pages site: a change that needs a new stage feature ships after the simulator does.
- `main` blocks force pushes and deletion. Workflow runs of outside contributors need approval, and their checks run on
  GitHub's runners only.
- A commit that changes `.githooks/` while another tool sets `core.hooksPath` needs
  `git -c core.hooksPath=.githooks commit`; the hooks still run.

## Search and share text
- Meta, og and JSON-LD are in `index.html` (its FAQ mirrors the README's); the crawler intro in `#app` is replaced at boot.
  Icons, robots and sitemap are in `public`.
- Fixed wording: page title and og / twitter title "OSRS Recap - Your year wrapped up", description "A year in review for
  any player or WiseOldMan group.", no og:site_name.
- Preview pictures (`public/og.png`, `docs/screens`) never show a player or group: shoot a player's "Top bosses" card,
  which names no one; never a summary, MVP, members or group card.
- `public/og.png` is that card at 1200x630, then PIL `quantize(method=LIBIMAGEQUANT)` (about 140 KB; median-cut loses the
  colours). GitHub's social preview picture is set by hand in Settings.
- Favicon PNGs: render `public/icon.svg` in headless Chromium, never redraw it.
- Crawlers ignore `robots.txt` under a project path; the sitemap reaches Google through Search Console.

## Keep this current
If you had to search for something this skill should have told you, or found a line here wrong, fix it in the same commit
as your change. One line per fact: paths, steps, traps - no history.
