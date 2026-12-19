# Architecture

A static page: Vite + TypeScript, no framework, no backend of its own. Everything runs in the visitor's browser.

## How a recap is made

1. **Form** (`src/main.ts`): player or group, tracker, year (2020 to this year). A shared link
   (`?rsn=<name>&source=wom&year=2026` or `?group=<id>&source=wom&year=2026`) skips the form.
2. **Tracker** (`src/sources/`): the chosen tracker is asked straight from the browser and its answers are turned
   into the one data shape in `src/model.ts`. See [data-sources.md](data-sources.md) for the calls, caching and rate
   limits.
3. **Cards** (`src/cards.ts` for a player, `src/groupCards.ts` for a group): each card picks the numbers it can show
   from the data; a card with nothing to show is left out.
   - Player: the year, daily XP, best day / week / month, XP and top skills, top bosses, skilling bosses, personal
     bests, clues and minigames, milestones, competitions, summary.
   - Group: the year, MVP, top bossers, members, milestones, competitions, summary.
4. **Story** (`src/story.ts`): one card at a time over the stage, with the card dock, replay, shuffle and the share
   link. A first viewing plays the cards in order; once the last card is reached (or Browse is pressed) the card
   dock stays up and a later visit opens on the summary.
5. **Stage** (`src/stage.ts`): the [OSRS Boss Simulator](https://github.com/roe69/osrs-boss-simulator)'s stage embed in
   a frame behind the cards, driven by `sim:*` messages (`postMessage`). Each card sends a scene (`src/scenes/`) and,
   for boss cards, the bosses to stand in it (`src/bosses.ts` maps tracker boss names to simulator slots).
6. **Music** (`src/music.ts`): one game track per page load from the simulator's music-only embed, in a hidden frame
   of its own so it can start on the loading screen.

## The stage frame

- The frame is the simulator's page on the **same origin** (`VITE_SIM_URL`, default `../osrs-boss-simulator/`; on
  GitHub Pages `roe69.github.io/osrs-recap/` next to `roe69.github.io/osrs-boss-simulator/`). IndexedDB is per origin,
  so the recap and the simulator share one game cache: a visitor who has used one downloads nothing again in the other.
- The game cache comes from the [OpenRS2 archive](https://archive.openrs2.org), fetched by the simulator.
- Without WebGL2 (`canDrawStage`), or when the frame fails or loads nothing for 60 s, the recap plays without it.

## The scenes

`src/scenes/**` is generated from an upstream copy by a maintainer's script and is never edited by hand; see
[CONTRIBUTING.md](../CONTRIBUTING.md#the-scenes-srcscenes). `src/sceneNames.ts` reads readable scene names for the
summary's scene picker, so the copy stays a plain port.

## Pixel text

The game's pixel fonts (`src/fonts/`, RuneStar, CC0) are crisp only on whole device pixels; `src/snap.ts` nudges
centred text onto them. The pickers are drawn by the page (`src/dropdown.ts`) rather than native selects, and chart
tooltips live in `src/tip.ts`.

## Project layout

```
osrs-recap/
  index.html            the page: meta tags, JSON-LD, crawler intro (replaced by the app)
  public/               copied as-is to the site root: icons, og.png, robots.txt, sitemap.xml
  src/
    main.ts             form, loading screen, boot from a shared link
    story.ts            the card story, dock and controls
    cards.ts            player cards
    groupCards.ts       group cards
    model.ts            year data model and helpers
    bosses.ts           tracker boss names -> simulator stage slots
    cache.ts            finished recaps in localStorage
    counter.ts          optional recap counter (VITE_COUNTER_URL)
    stage.ts, music.ts  the simulator frames
    dom.ts, dropdown.ts, snap.ts, tip.ts, sceneNames.ts
    sources/            wom.ts, cml.ts, common.ts (fetch, retries), httpCache.ts (tracker answers)
    scenes/             generated scene scripts (do not edit by hand)
    fonts/              RuneStar pixel fonts
    *.test.ts           Vitest tests
  docs/                 these pages and screens/ (README pictures)
  .github/              issue and PR templates, CI workflow
  .githooks/            ASCII and AI-tell checks for commits
```
