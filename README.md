# OSRS Recap

A year in review for Old School RuneScape players and groups. Enter a name (or a group), pick the tracker that
follows it ([Wise Old Man](https://wiseoldman.net) or [CrystalMathLabs](https://crystalmathlabs.com)) and a year,
and the page tells the story of that year card by card, with the bosses fought on a 3D stage drawn by the
open-source [OSRS Boss Simulator](https://github.com/roe69/osrs-boss-simulator).

Try it: https://roe69.github.io/osrs-recap/ (coming once GitHub Pages is switched on for this repository).

![The summary card of a player's year: XP, levels, boss kills and top boss over a 3D scene, with the card dock below](docs/screens/recap.webp)

The screenshot shows game art the page loaded at runtime; that art is the property of Jagex Ltd and is not covered
by this project's licence.

## Features

- Player recaps: experience and the busiest month, a daily XP calendar, best day / week / month, top skills,
  levels and new 99s, boss kills, skilling bosses, clues and minigames, personal bests, milestones, competitions.
- Group recaps (Wise Old Man, by name or id): the members' gains over the year, achievements, joins, name changes
  and competitions.
- A 3D scene behind every card: the year's fires, five skills in their own places, the top bosses in their arenas
  under a ring of their loot, and game music.
- A card dock to jump between cards, replay, shuffle the scenes, and a shareable link per recap
  (`?rsn=<name>&source=wom&year=2026`, or `?group=<id>&source=wom&year=2026`).

## How it works

- The trackers are asked straight from your browser (both allow cross-origin requests). There is no server,
  no account, no analytics and no cookies; nothing is sent anywhere except the tracker you picked and, for the 3D
  stage, the [OpenRS2 archive](https://archive.openrs2.org) the simulator reads the game cache from.
- A player recap asks only what a card can use (Wise Old Man 3 to 6 calls, CrystalMathLabs 1); a group recap
  one call per member plus 7 to 10 more.
- Everything is kept in the browser so the trackers are not asked twice: finished recaps in `localStorage`, and
  every Wise Old Man answer per URL in the Cache API. A past year is kept for 7 days, the current year for 30
  minutes, a not-found answer for 5 minutes.
- Rate limits: identical calls in flight share one request; a 429 answer is retried after the tracker's
  `Retry-After` (or 3 s, then 8 s) and pauses every other call to that host; a wait over 20 s gives up with
  "The tracker is busy".
- The stage is the simulator's page in a frame on the same origin, so it shares the game cache the simulator
  keeps in IndexedDB: a visitor who has used the simulator downloads nothing again. Without WebGL2, or when the
  stage fails or makes no progress for a minute, the recap plays without it.
- A tracker only knows what it checked: an account it updated once in the year has nothing to compare. The
  official hiscores hold only current totals (no history, no cross-origin access), so they cannot make a recap.

## Running locally

Node 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

For the 3D stage, build the simulator once and point `SIM_DIST` at its `dist` folder:

```sh
git clone https://github.com/roe69/osrs-boss-simulator ../osrs-boss-simulator
(cd ../osrs-boss-simulator && npm ci && npm run build)
SIM_DIST=../osrs-boss-simulator/dist npx vite
```

The dev server serves the simulator's built `index.html` at `/osrs-boss-simulator/` (`SIM_DIST` defaults to
`../osrs-boss-simulator/dist`, so the clone above works without it). Without a simulator build the recap still
runs: the stage does not start and the cards play without it.

| Build-time variable | Default | What |
|---|---|---|
| `VITE_SIM_URL` | `../osrs-boss-simulator/` | The simulator page the stage frames; keep it same-origin to share its cache |

## Tests

```sh
npm run typecheck
npm test
npm run build
```

## Project layout

| Path | What |
|---|---|
| `src/main.ts` | The form, loading screen and recap start |
| `src/story.ts`, `src/cards.ts`, `src/groupCards.ts` | The card story, player cards, group cards |
| `src/model.ts`, `src/bosses.ts` | Year data model; tracker boss names to simulator stage slots |
| `src/sources/` | Wise Old Man and CrystalMathLabs clients, retries and the tracker cache |
| `src/cache.ts` | Finished recaps in `localStorage` |
| `src/stage.ts`, `src/music.ts` | The simulator stage frame and the music frame |
| `src/scenes/` | The 3D scene scripts for each card and boss (see CONTRIBUTING.md) |
| `src/fonts/` | The game's pixel fonts |

## Credits

- [Wise Old Man](https://wiseoldman.net) and [CrystalMathLabs](https://crystalmathlabs.com): the tracker data.
- [OSRS Boss Simulator](https://github.com/roe69/osrs-boss-simulator): the 3D stage and music.
- [OpenRS2 archive](https://archive.openrs2.org): the game cache, fetched at runtime.
- [RuneStar/fonts](https://github.com/RuneStar/fonts): Plain 12, Bold 12 and Quill, CC0 1.0, in `src/fonts/`.

## Licence

MIT with attribution, see [LICENSE](LICENSE): anything built on this code, including an improved or modified
version, must show a visible link back to https://github.com/roe69/osrs-recap. The fonts in `src/fonts/` are CC0 1.0 (RuneStar).

Not affiliated with or endorsed by Jagex Ltd. Old School RuneScape is a trademark of Jagex Ltd.
