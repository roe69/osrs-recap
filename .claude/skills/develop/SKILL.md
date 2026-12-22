---
name: develop
description: Change or debug the recap page - "group recap", "wise old man recap", "crystalmathlabs", "a card is wrong", "summary card", "boss picker", "the scene doesn't load", "loading the stage", "recap is slow", "tracker rate limit", "recap counter", "card pace". Where each part lives, how to run it with the 3D stage, how to check it, and the traps.
---
# develop

## Where things live
| What | Path |
|---|---|
| Form, story, controls, pickers, snap of pixel text | `src/main.ts`, `src/story.ts`, `src/dropdown.ts`, `src/snap.ts`, `src/tip.ts`, `src/music.ts` |
| Player cards, group cards | `src/cards.ts`, `src/groupCards.ts` |
| Trackers and their cache (only sites that allow CORS) | `src/sources`, `src/cache.ts` |
| Boss table (tracker metric to stage slot) | `src/bosses.ts` |
| Stage host: a same-origin frame of the boss simulator at `../osrs-boss-simulator/`, sharing its IndexedDB cache | `src/stage.ts` |
| Scenes: generated from an upstream copy, never edited by hand | `src/scenes` |
| Pixel fonts (CC0) | `src/fonts` |
| Long docs; keep call counts and cache times in step with `src/sources` | `docs/architecture.md`, `docs/data-sources.md`, `docs/development.md` |

## Run and check
- `SIM_DIST=<simulator dist dir> npx vite --port 5291 --strictPort --host 127.0.0.1` serves the simulator's built page at
  `/osrs-boss-simulator/`. Build that dist from a clean copy: `git archive HEAD` of the simulator into a scratch
  directory, `npm ci`, `npm run build`.
- `npm run typecheck`, `npm test`, then headless shots of every changed card, wide and narrow, on the real GPU: launch
  flags from `tools/headless_gpu.mjs`; `node tools/headless_gpu.mjs --check <node_modules dir>` prints `GPU` or
  `SOFTWARE`. Linux headless Chromium may also need `--no-sandbox`.
- Reuse one browser profile: a fresh one downloads the whole game cache (minutes) behind "Loading the stage".
- Jump to the browsing state (the bottom card dock): set localStorage
  `recap.seen.<source>.<name lowercased | g<groupId>>.<year>` to `1` before load.
- Force one fresh tracker load: remove localStorage `recap.cache.<player|group>:<source>:<name lowercased | groupId>:<year>`
  and that recap's URLs in Cache API `tracker-v1`. With only the first gone it rebuilds from cached answers.
- Tracker answers are cached per URL by `getJson` / `src/sources/httpCache.ts`: 7 days for a past year, else 30 minutes.
- npm 9 can crash installing here (arborist edgesOut): use a newer npm. `node_modules` may be a symlink, which is why
  `.gitignore` lists it without a slash.

## Facts and traps
- Counter (`src/counter.ts`) is on only with the build-time `VITE_COUNTER_URL`. To see it, run a mock on a free port that
  answers its routes with CORS and a second vite pointed at the mock; never the live counter, where each check is a real
  count. The second port is a new origin, so the game cache downloads again.
- Summary: one `grid: true` tiles view (`summaryEl` in `src/story.ts`, CSS only): figures in rows of 4 whose value font
  shrinks with the container, names below in two. Check long values at 1280, 578, 520 and 400 wide.
- Card pace: `timeCards` in `src/cards.ts` (each view's `readMs`; a rotation scene lasts its rotation, a looping scene is
  cut at the reading time). A `cardTimes` rotation plays once and stays on its last scene.
- Boss pickers list the player's own bosses, then every other `BOSSES` slot. The stage takes only its first `sim:ring`, so
  a boss off the ring comes in a second frame booted under the shown one (`Stage.grow` in `src/stage.ts`).
- Lists carry every row the recap has, never sliced: `.spotList` shows `LIST_ROWS` lines and scrolls; `inScroller` in
  `src/story.ts` keeps the wheel and `onKey` the vertical keys. The only cuts are at the source (`PAGE`, `WINNERS` in
  `src/sources/wom.ts`).
- The bottom bar has no card pager on purpose: cards move by the panel arrows, the keys and the dock.
- Scenes show no danger-tile marks.
- The commit hooks block curly quotes and `\u` escapes in code: build such characters with `String.fromCharCode`.
- Puppeteer's headless launch adds `--hide-scrollbars`: a shot that must show one passes
  `ignoreDefaultArgs: ['--hide-scrollbars']`.

## Keep this current
If you had to search for something this skill should have told you, or found a line here wrong, fix it in the same commit
as your change. One line per fact: paths, steps, traps - no history.
