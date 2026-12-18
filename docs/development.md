# Development

## Setup

Node 20.19+ or 22.12+.

```sh
git clone https://github.com/roe69/osrs-recap
cd osrs-recap
npm ci
git config core.hooksPath .githooks
npm run dev
```

The hooks block non-ASCII text, HTML entities or backslash-u escapes standing in for it, and AI credit lines in
added lines, file names and commit messages; CI runs the same check on every pull request.

## The 3D stage (simulator build)

The stage is the [OSRS Boss Simulator](https://github.com/roe69/osrs-boss-simulator)'s built page. Build it once:

```sh
git clone https://github.com/roe69/osrs-boss-simulator ../osrs-boss-simulator
(cd ../osrs-boss-simulator && npm ci && npm run build)
npm run dev
```

The dev server serves the simulator's `dist/index.html` at `/osrs-boss-simulator/` (`vite.config.ts`). `SIM_DIST`
points it at another `dist` folder (`SIM_DIST=/path/to/dist npx vite`); the default is `../osrs-boss-simulator/dist`.
Without a simulator build the recap still runs, without the stage.

The first stage load fetches the game cache (several minutes); later loads read it from IndexedDB.

## Build-time variables

| Variable | Default | What |
|---|---|---|
| `VITE_SIM_URL` | `../osrs-boss-simulator/` | The simulator page the stage frames; keep it same-origin to share its cache |
| `VITE_COUNTER_URL` | unset (no counter) | Base URL of a votes-style counter endpoint (see `.env.example`) |

Put local values in `.env.local` (not committed).

## Scripts

| Command | What |
|---|---|
| `npm run dev` | Dev server |
| `npm run typecheck` | `tsc -p tsconfig.json` |
| `npm test` | `vitest run` (the `src/*.test.ts` files) |
| `npm run build` | Type check, then `vite build` into `dist/` |
| `npm run preview` | Serve the built `dist/` |

`vite.config.ts` builds with `base: './'`, so the built page and its assets work from any sub-path (GitHub Pages
serves it at `/osrs-recap/`). Files in `public/` are copied to the root of `dist/` unchanged.

## Tests

A change to how tracker data is read or added up comes with a test next to the existing ones
(`src/wom.test.ts`, `src/model.test.ts`, `src/group.test.ts`, `src/httpCache.test.ts`). Tests never call a
tracker: they stub `fetch` (`vi.stubGlobal`) and hand out the answers written in the test.

## Working gently with the trackers

Reloading a recap reads its cached answers (see [data-sources.md](data-sources.md#caching)), so iterating on a card
does not ask the tracker again. Clear a recap from `localStorage` to rebuild it from those cached answers; clear the
Cache API `tracker-v1` only when you need a truly fresh load.

## Screenshots for UI pull requests

Show the changed card or screen at two sizes:

- wide, about 1440 x 900
- narrow, about 390 x 844 (a phone)

Browser dev tools' device toolbar gives both. To look at a recap's card dock without playing through it, set
`localStorage['recap.seen.<source>.<name lowercased, or g<groupId>>.<year>'] = '1'` before loading its link.
