# Contributing

Bug reports, ideas and critique are as welcome as code. Open an issue with one of the templates (bug, feature
idea, design feedback); questions go to Discussions.

## Setup

```sh
npm ci
npm run dev
```

See the README for building the simulator once so the 3D stage shows.

Enable the hooks once per clone: `git config core.hooksPath .githooks`. They block non-ASCII text in added lines,
file names and commit messages (`-` not dashes, straight quotes, `...`; no backslash-u escapes or HTML entities
standing in for such characters either) and AI credit lines (`Co-Authored-By` an AI, "Generated with ...").
CI runs the same check over every pull request. Build a character the hooks would block with
`String.fromCharCode` in code.

## Original work

Write the code yourself. Do not copy or port code from another recap, tracker or simulator project, whatever its
licence. Facts come from the OSRS wiki, the trackers' public APIs and the game cache. Contributions are accepted
under the project's licence (MIT with attribution, see LICENSE).

## Before a pull request

```sh
npm run typecheck
npm test
npm run build
```

- A change to how tracker data is read or added up comes with a test (see `src/wom.test.ts`, `src/model.test.ts`).
- UI changes: screenshots of the changed card or screen in the pull request, wide (about 1440 x 900) and narrow
  (about 390 x 844). Keep the existing look: no fading gradient trims, coloured glows or left accent stripes.

## Be gentle with the trackers

Wise Old Man and CrystalMathLabs are free community services with rate limits, and every visitor's browser asks
them directly.

- Ask only for what a card shows, and go through `getJson` in `src/sources/common.ts` so the answer is cached,
  shared with identical calls in flight and retried politely on a 429.
- While developing, reuse cached answers instead of reloading recaps over and over.
- Never add a proxy, a server or a scraper in front of a tracker. The page talks to the trackers directly or not
  at all.

## The scenes (`src/scenes/`)

`src/scenes/**` is generated from an upstream copy by a script. Changes there are welcome as pull requests; a
maintainer applies them upstream and regenerates the files, so your change lands in the next sync rather than as
your commit.

## Commits

Write commit messages as `Area: what changed`, one plain sentence, for example
`Recap: the boss and scene pickers open wide enough to read every name`. Areas in use: Recap, Trackers, Loading,
Scenes, Docs, CI, Hooks.
