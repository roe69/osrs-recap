# OSRS Recap

Your year in Old School RuneScape: enter a name, pick the tracker that follows the account
([Wise Old Man](https://wiseoldman.net) or [CrystalMathLabs](https://crystalmathlabs.com)) and a year, and get a short story of
it - experience and the busiest month, top skills, levels and new 99s, boss kills, clues and minigames, milestones.

With the 3D boss stage on, every card plays a scene behind it: a line of fires for the year, Lord Drakan and the
Maggot King for the busiest month, five skills in their own places, the skilling bosses, and your top bosses fought
in their arenas under a ring of their loot (`src/scenes/`). The stage is drawn by the
[OSRS Boss Simulator](https://github.com/roe69/osrs-boss-simulator)'s stage embed. The stage is the simulator page in a
frame on the same origin, so it uses the game cache the simulator keeps in the browser (IndexedDB is per origin): a
visitor who has used the simulator downloads nothing again, and the other way round. Turn the stage off and nothing is
fetched from OpenRS2.

## Run it

```sh
npm ci
SIM_DIST=<path to an osrs-boss-simulator dist folder> npm run dev
```

The dev server serves the simulator's built `index.html` at `/osrs-boss-simulator/` (default `SIM_DIST` is
`../osrs-boss-simulator/dist`). `npm test`, `npm run typecheck`, `npm run build`.

## Data sources

- Wise Old Man: read straight from the browser (`api.wiseoldman.net/v2`): the year's gains (xp, levels, EHP per
  skill, kills and EHB per boss, rank), the overall xp timeline (daily calendar, best day / week / month), personal
  bests set this year, achievements, competitions and name changes.
- CrystalMathLabs: read straight from the browser (`crystalmathlabs.com/tracker/api.php`, `datapoints`), skills only.
  Its API answers every call with `-3` (its database error) at the time of writing; the recap says so.

Group recaps (Wise Old Man, by name or id): the members' overall, EHP and EHB gains over the year (one call each), the
newest page of achievements, joins and name changes, competitions and the top of the latest three finished ones (7 to
10 calls). A player recap asks only what a card can use (Wise Old Man: 3 to 6 calls, CrystalMathLabs 1). Finished
recaps and every tracker answer are kept in the browser (a past year's for 7 days, the rest for 30 minutes), so a
reload or the same recap again asks the tracker nothing, and another year asks only its year's calls.

The official hiscores hold only current totals (no history, no CORS), so they cannot make a year recap.

A tracker only knows what it checked: a player it updated once in the year has nothing to compare.

## Settings at build time

| Variable | Default | What |
|---|---|---|
| `VITE_SIM_URL` | `../osrs-boss-simulator/` | The simulator page the stage frames; same origin to share its cache |

## Fonts

The game's own fonts (Plain 12, Bold 12 and Quill) from [RuneStar/fonts](https://github.com/RuneStar/fonts), CC0 1.0,
in `src/fonts/`. They are pixel fonts: used only at whole multiples of their design size (16px, Quill 32px), unsmoothed.

## Licence

MIT. The fonts are CC0 (RuneStar).
