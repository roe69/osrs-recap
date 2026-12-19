# Data sources

The page has no backend of its own. The visitor's browser asks the tracker directly (both trackers allow cross-origin requests),
and nothing else is contacted except the [OpenRS2 archive](https://archive.openrs2.org) the simulator reads the game
cache from and, only when the site is built with `VITE_COUNTER_URL`, the recap counter (below).

The official hiscores cannot make a recap: they hold only current totals (no history) and allow no cross-origin
access. A tracker only knows what it checked: an account it checked once in the year has nothing to compare.

## Wise Old Man (`src/sources/wom.ts`)

Base `https://api.wiseoldman.net/v2`. Players and groups.

| Recap | Calls |
|---|---|
| Player (3 to 6) | `players/<name>/gained` for the year, `competitions` and `names` always; `snapshots/timeline` only when XP was gained; `achievements` and `records` only when anything was gained |
| Group (7 to 11) | `groups/<id>/gained` for overall, EHP and EHB, `achievements`, `competitions`, `name-changes`, `activity`; then `competitions/<id>` for up to 3 of the year's finished competitions, and `groups/<id>` when nothing else gave the group's name |
| Group search | `groups?name=<text>&limit=10` while a group name is typed |

## CrystalMathLabs (`src/sources/cml.ts`)

One call: `https://crystalmathlabs.com/tracker/api.php?type=datapoints` for the player. Players only (no groups).

## Rate limits (`src/sources/common.ts`)

- Every Wise Old Man call goes through `getJson`: identical calls in flight share one request.
- A 429 is retried after the tracker's `Retry-After` (or `RateLimit-Reset`), else after 3 s, then 8 s, and pauses
  every other call to that host meanwhile. A wait over 20 s gives up with "The tracker is busy".
- Any other failure is not retried.

## Caching

Two layers, both in the visitor's browser:

| What | Where | Kept |
|---|---|---|
| Each Wise Old Man answer, per URL (`src/sources/httpCache.ts`) | Cache API `tracker-v1` (in memory for the page where that is missing), at most 2000 entries | 7 days for a date range wholly before this year or a finished competition; 5 min for a 404; else 30 min |
| Each finished recap (`src/cache.ts`) | `localStorage`, `recap.cache.<player or group>:<source>:<name or id>:<year>` | 7 days for a past year, 30 min for this year |

Only 2xx JSON and 404 answers are kept, and a recap with a call that failed is not kept, so it is asked again next
time. Clearing a recap from `localStorage` alone rebuilds it from the cached tracker answers without asking the
tracker; clear the `tracker-v1` cache too for a fresh load.

## The recap counter (`src/counter.ts`, optional)

Only with `VITE_COUNTER_URL` (see `.env.example`): when a recap has loaded, the page tells the counter that a player
recap or a group recap was made - no name, group, tracker or year, and no cookies or credentials. Each recap is
counted once per browser per day (a mark in `localStorage`). The totals are read once per page load (kept 5 minutes
in `sessionStorage`) and shown under the form and on the summary card. A counter that fails or is unset never holds
a recap up; unset, the page makes no counter requests and shows no count.
