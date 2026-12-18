# Contributing

Bug reports, ideas and critique are as welcome as code.

## Checklist

1. Fork the repository and clone your fork.
2. `npm ci`
3. `git config core.hooksPath .githooks` (once per clone)
4. Make the change; for the 3D stage build the simulator once ([docs/development.md](docs/development.md)).
5. `npm run typecheck`, `npm test`, `npm run build`
6. Open a pull request. UI changes: a screenshot of the changed card or screen wide (about 1440 x 900) and narrow
   (about 390 x 844).

Setup, scripts, tests and screenshots in detail: [docs/development.md](docs/development.md). How the page fits
together: [docs/architecture.md](docs/architecture.md).

## Critique welcome

Something reads badly, looks off or gets in the way? Say so, no code needed: open a
[design feedback issue](https://github.com/roe69/osrs-recap/issues/new?template=design_feedback.yml) (the card or
screen, what feels off, your browser and window size, a screenshot if you can). Bugs and ideas have their own
templates under [New issue](https://github.com/roe69/osrs-recap/issues/new/choose); questions go to Discussions.

## Rules

### Original work

Write the code yourself. Do not copy or port code from another recap, tracker or simulator project, whatever its
licence. Facts come from the OSRS wiki, the trackers' public APIs and the game cache. Contributions are accepted
under the project's licence (MIT with attribution, see [LICENSE](LICENSE)).

### Be gentle with the trackers

Wise Old Man and CrystalMathLabs are free community services with rate limits, and every visitor's browser asks
them directly ([docs/data-sources.md](docs/data-sources.md)).

- Ask only for what a card shows, and go through `getJson` in `src/sources/common.ts` so the answer is cached,
  shared with identical calls in flight and retried politely on a 429.
- While developing, reuse cached answers instead of reloading recaps over and over.
- Never add a proxy, a server or a scraper in front of a tracker. The page talks to the trackers directly or not
  at all.

### Design

- Keep the existing look: no fading gradient trims, coloured glows or left accent stripes.
- A change to how tracker data is read or added up comes with a test (see `src/wom.test.ts`, `src/model.test.ts`).

### The scenes (`src/scenes/`)

`src/scenes/**` is generated from an upstream copy by a script. Changes there are welcome as pull requests; a
maintainer applies them upstream and regenerates the files, so your change lands in the next sync rather than as
your commit.

### Text and commits

- Plain ASCII in code, docs and commit messages: `-` not dashes, straight quotes, `...`. The hooks and CI block
  anything else, including HTML entities and backslash-u escapes standing in for such characters; build one in code
  with `String.fromCharCode`. AI credit lines (`Co-Authored-By` an AI, "Generated with ...") are blocked too.
- Commit messages are `Area: what changed`, one plain sentence, for example
  `Recap: the boss and scene pickers open wide enough to read every name`. Areas in use: Recap, Trackers, Loading,
  Scenes, Site, Docs, CI, Hooks.
