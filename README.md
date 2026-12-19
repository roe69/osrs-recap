# <img src="public/icon.svg" alt="" width="32" height="32"> OSRS Recap

Your Old School RuneScape year in review - an "OSRS Wrapped" for any player or group, read from Wise Old Man or
CrystalMathLabs, with the bosses fought on a 3D stage.

![The summary card of a player's year: XP, levels, boss kills and top boss over a 3D scene, with the card dock below](docs/screens/recap.webp)

**Try it: https://roe69.github.io/osrs-recap/** -
[Architecture](docs/architecture.md) - [Data sources](docs/data-sources.md) - [Development](docs/development.md) -
[Contributing](CONTRIBUTING.md)

## What you get

- **The year**: XP gained, levels, boss kills, rank, efficient hours.
- **Daily XP**: a calendar of every day, the longest streak and the best day.
- **Best stretches**: best day, week and month.
- **Top skills**, levels and new 99s.
- **Top bosses on a 3D stage**: each fought in its own arena under a ring of its loot; skilling bosses too.
- **Personal bests**, **clues and minigames**, **milestones**, **competitions**.
- **Group recaps** (Wise Old Man groups, by name or id): the members' gains, the MVP, top bossers, milestones and
  competitions.
- **Game music** while the cards play.
- **Shareable links**: `?rsn=<name>&source=wom&year=2026` or `?group=<id>&source=wom&year=2026`.

## How it works

- Your browser asks the tracker directly (Wise Old Man or CrystalMathLabs). No account, no login, no cookies.
- Answers are kept in your browser, so the same recap does not ask the tracker twice (a past year 7 days, this
  year 30 minutes).
- The 3D stage is the open-source [OSRS Boss Simulator](https://github.com/roe69/osrs-boss-simulator) in a frame;
  it reads the game cache from the [OpenRS2 archive](https://archive.openrs2.org) and keeps it in your browser.
- Recaps made: the live site counts that a player or group recap was made (once per browser per day) and shows the
  totals - no name, group, tracker or year is sent. A build without `VITE_COUNTER_URL` makes no counter requests.

Details: [docs/data-sources.md](docs/data-sources.md) (calls, rate limits, caching, the counter) and
[docs/architecture.md](docs/architecture.md).

## Quick start

Node 20.19+ or 22.12+.

```sh
git clone https://github.com/roe69/osrs-recap
cd osrs-recap
npm ci
npm run dev
```

For the 3D stage, build the simulator once next to it - see [docs/development.md](docs/development.md).

## FAQ

**Why is my name not found?**
The recap reads a tracker, not the official hiscores (they keep no history). Look your name up on
[Wise Old Man](https://wiseoldman.net) (or [CrystalMathLabs](https://crystalmathlabs.com)) so it starts tracking
you. An account the tracker checked only once in the year has nothing to compare.

**Can I make a recap for my clan or group?**
Yes: pick Group and enter a Wise Old Man group name or id.

**Do I need an account, and does it cost anything?**
No account, no login, free.

**Why is there no 3D stage?**
It needs WebGL2. Without it, or when the stage fails or loads nothing for a minute, the cards play without it.

**Is this official?**
No. It is a fan project, not affiliated with Jagex, Wise Old Man or CrystalMathLabs.

## Contributing

Bug reports, ideas and design critique are welcome - see [CONTRIBUTING.md](CONTRIBUTING.md). Questions and
open-ended ideas: [Discussions](https://github.com/roe69/osrs-recap/discussions). Security issues:
[SECURITY.md](SECURITY.md).

## Credits

- [Wise Old Man](https://wiseoldman.net) and [CrystalMathLabs](https://crystalmathlabs.com): the tracker data.
- [OSRS Boss Simulator](https://github.com/roe69/osrs-boss-simulator): the 3D stage and music.
- [OpenRS2 archive](https://archive.openrs2.org): the game cache, fetched at runtime.
- [RuneStar/fonts](https://github.com/RuneStar/fonts): Plain 12, Bold 12 and Quill, CC0 1.0, in `src/fonts/`.

## Licence

MIT with attribution, see [LICENSE](LICENSE): anything built on this code, including an improved or modified
version, must show a visible link back to https://github.com/roe69/osrs-recap. The fonts in `src/fonts/` are CC0
1.0 (RuneStar).

Not affiliated with or endorsed by Jagex Ltd. Old School RuneScape is a trademark of Jagex Ltd. Screenshots show
game art the page loads at runtime; that art is the property of Jagex Ltd and is not covered by this project's
licence.
