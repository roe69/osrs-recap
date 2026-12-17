// A group's recap: the same cards and stage as a player's, built from one GroupYear. Each card plays a scene the
// player recap already has: the fire line for the year, the five skills behind the top gainers, the group's own
// competition bosses fought for its top bossers, the skilling bosses' crews for the members, a fight behind the lists.
// A card with nothing to say is left out.
import { BOSSES, SLOT_GEAR, bossName } from './bosses';
import { bossChoices, ehbText, plural, ringFrom, timeCards, type Card, type Recap, type Tile, type View } from './cards';
import { dayText, full, hours, short } from './dom';
import { keyOf, type Gainer, type GroupYear } from './model';
import { cardRand, outfitFor, shuffled, SKILL_BOSS_KINDS } from './scenes/scenes.js';

const LIST = 4;
const pct = (part: number, whole: number) => `${Math.round((part / Math.max(1e-9, whole)) * 100)}%`;

const TYPE_NAME: Record<string, string> = {
  regular: 'Regular',
  ironman: 'Ironman',
  hardcore: 'Hardcore',
  ultimate: 'Ultimate',
  group_ironman: 'Group ironman',
  unknown: 'Unknown',
};
const typeName = (t: string) => TYPE_NAME[keyOf(t)] ?? t.charAt(0).toUpperCase() + t.slice(1).replace(/_/g, ' ');

/** A competition's top score in its metric's own words. */
function scoreText(metric: string, v: number): string {
  const m = keyOf(metric);
  return m === 'ehp' || m === 'ehb' ? `${hours(v)} h` : short(v);
}

const gainList = (label: string, top: Gainer[], fmt: (v: number) => string): View => ({
  kind: 'list',
  label,
  items: top.slice(0, 5).map((g, i) => ({ label: `${i + 1}. ${g.name}`, value: fmt(g.value) })),
});

export function buildGroupRecap(g: GroupYear, sourceName: string, seed: number): Recap {
  const cards: Omit<Card, 'ms'>[] = [];
  const comps = g.competitions ?? [];
  const ach = g.achievements?.items ?? [];
  const joined = g.joined?.items ?? [];
  const names = g.names?.items ?? [];
  const bossSlots = g.bosses.map((k) => BOSSES[k]!.slot);
  const ring = ringFrom(bossSlots, seed);
  const mvp = g.xp?.top[0];
  const bossers = (g.ehb?.top ?? []).filter((b) => b.value > 0);

  // The year at a glance: the fire line.
  const first: Tile[] = g.xp
    ? [
        { label: 'XP gained', value: short(g.xp.total) },
        ...(g.ehp ? [{ label: 'Efficient hours, skilling', value: hours(g.ehp.total) }] : []),
        ...(g.ehb ? [{ label: 'Efficient hours, bossing', value: hours(g.ehb.total) }] : []),
        { label: 'Members', value: full(g.members) },
      ]
    : [
        { label: 'Members', value: full(g.members) },
        ...(g.joined?.all && joined.length ? [{ label: 'Joined this year', value: full(joined.length) }] : []),
        ...(comps.length ? [{ label: 'Competitions', value: full(comps.length) }] : []),
        ...(g.achievements?.all && ach.length ? [{ label: 'Milestones', value: full(ach.length) }] : []),
      ];
  const second: Tile[] = g.xp
    ? ([
        { label: 'Active members', value: full(g.xp.active), note: `of ${full(g.members)}` },
        g.maxed ? { label: 'Maxed', value: full(g.maxed) } : null,
        comps.length ? { label: 'Competitions', value: full(comps.length) } : null,
        g.achievements?.all && ach.length ? { label: 'Milestones', value: full(ach.length) } : null,
      ].filter(Boolean) as Tile[])
    : [];
  cards.push({
    id: 'year',
    eyebrow: `${g.year} group recap`,
    title: g.name,
    empty: true,
    boss: null,
    views: [
      { kind: 'tiles', items: first },
      ...(second.length ? [{ kind: 'tiles', label: sourceName, items: second } as View] : []),
    ],
    viewMs: second.length ? [10000, 7000] : undefined,
    scene: { id: 'year', empty: true },
  });

  // The MVP: most XP gained, then the top of XP and EHP.
  if (g.xp && mvp) {
    const mvpEhp = g.ehp?.top.find((x) => x.name === mvp.name);
    cards.push({
      id: 'mvp',
      eyebrow: 'MVP of the year',
      title: mvp.name,
      empty: true,
      boss: null,
      views: [
        {
          kind: 'tiles',
          items: [
            { label: 'XP gained', value: short(mvp.value), note: `${pct(mvp.value, g.xp.total)} of the group's XP` },
            ...(mvpEhp ? [{ label: 'Efficient hours', value: hours(mvpEhp.value) }] : []),
          ],
        },
        gainList('Most XP gained', g.xp.top, short),
        ...(g.ehp?.top.length ? [gainList('Most efficient hours of play', g.ehp.top, (v) => `${hours(v)} h`)] : []),
      ],
      scene: { id: 'xp', empty: true },
    });
  }

  // Top bossers: each one at a boss the group competed on (else a ring boss).
  if (bossers.length && g.ehb) {
    const total = g.ehb.total;
    const fights = ring.length ? ring : [null];
    cards.push({
      id: 'bossers',
      eyebrow: 'By efficient hours',
      title: 'Top bossers',
      empty: false,
      boss: null,
      rows: bossers.slice(0, 5).map((b, i) => ({
        slot: fights[i % fights.length] ?? null,
        view: { kind: 'row', label: `${hours(total)} efficient hours of bossing`, i, name: b.name, value: `${ehbText(b.value)} EHB`, meta: `${pct(b.value, total)} of the group's EHB` },
      })),
      views: [],
      scene: { id: 'top-boss' },
    });
  }

  // Members: account types, who was active, joins, leaves and new names. The skilling bosses' crews on stage.
  const types = Object.entries(g.types).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (g.members > 0) {
    const counts: Tile[] = [];
    if (g.xp) counts.push({ label: 'Active this year', value: full(g.xp.active), note: `of ${full(g.members)}` });
    if (g.maxed) counts.push({ label: 'Maxed', value: full(g.maxed) });
    if (g.joined?.all && joined.length) counts.push({ label: 'Joined', value: full(joined.length), note: 'this year' });
    if (g.joined?.all && g.left) counts.push({ label: 'Left', value: full(g.left), note: 'this year' });
    if (g.names?.all && names.length) counts.push({ label: 'New names', value: full(names.length) });
    const views: View[] = [];
    if (types.length > 1 || (types[0] && types[0][0] !== 'unknown')) {
      views.push({ kind: 'tiles', label: 'Account types', items: types.slice(0, 4).map(([t, n]) => ({ label: typeName(t), value: full(n), note: pct(n, g.members) })) });
    }
    if (counts.length) views.push({ kind: 'tiles', items: counts.slice(0, 4) });
    if (joined.length) views.push({ kind: 'list', label: g.joined?.all ? 'New this year' : 'Latest to join', items: joined.slice(0, LIST).map((j) => ({ label: j.name, value: dayText(j.date) })) });
    if (names.length) views.push({ kind: 'list', label: g.names?.all ? 'Name changes' : 'Latest name changes', items: names.slice(0, LIST).map((n) => ({ label: `${n.from} to ${n.to}`, value: dayText(n.date) })) });
    if (views.length) {
      const kinds = shuffled(SKILL_BOSS_KINDS.map(([, k]) => k), cardRand(seed, 'members', 'kinds')).slice(0, 2);
      cards.push({
        id: 'members',
        eyebrow: 'Members',
        title: plural(g.members, 'member'),
        empty: true,
        boss: null,
        views,
        scene: { id: 'skillbosses', empty: true, kind: kinds.join('+') },
      });
    }
  }

  // Milestones with who reached them.
  if (ach.length) {
    const item = (a: (typeof ach)[number]) => ({ label: `${a.who}: ${a.what}`, value: dayText(a.date) });
    cards.push({
      id: 'milestones',
      eyebrow: 'Milestones',
      title: g.achievements?.all ? plural(ach.length, 'milestone') : 'Latest milestones',
      empty: false,
      boss: null,
      views: [
        { kind: 'list', label: g.achievements?.all ? 'Latest' : 'This year, newest first', items: ach.slice(0, LIST).map(item) },
        ...(ach.length > LIST ? [{ kind: 'list', label: 'Before that', items: ach.slice(LIST, LIST * 2).map(item) } as View] : []),
      ],
      scene: { id: 'top-boss' },
    });
  }

  // Competitions held and the top of the latest finished ones.
  if (comps.length) {
    const tops = comps.filter((c) => c.top);
    cards.push({
      id: 'competitions',
      eyebrow: 'Competitions',
      title: plural(comps.length, 'competition'),
      empty: false,
      boss: null,
      views: [
        { kind: 'list', label: 'Held this year', items: comps.slice(0, LIST).map((c) => ({ label: c.title, value: dayText(c.start) })) },
        ...(tops.length
          ? [{
              kind: 'list',
              label: 'Top of the table',
              items: tops.map((c) => ({ label: `${c.title}: ${c.top!.team ? 'team ' : ''}${c.top!.name}`, value: scoreText(c.metric, c.top!.value) })),
            } as View]
          : []),
        ...(g.bosses.length
          ? [{ kind: 'list', label: 'Bosses competed on', items: g.bosses.slice(0, LIST).map((k, i) => ({ label: `${i + 1}. ${bossName(k)}`, value: '' })) } as View]
          : []),
      ],
      scene: { id: 'top-boss' },
    });
  }

  // The summary: every empty-stage scene in turn.
  const seen = new Set<string>();
  const from = cards
    .filter((c) => c.empty)
    .map((c) => ({ id: c.scene.id, ...(c.scene.kind ? { kind: c.scene.kind } : {}) }))
    .filter((f) => !seen.has(f.id) && seen.add(f.id));
  const tiles: Tile[] = [];
  if (g.xp) tiles.push({ label: 'XP', value: short(g.xp.total) });
  if (g.ehb) tiles.push({ label: 'EHB', value: hours(g.ehb.total) });
  tiles.push({ label: 'Members', value: full(g.members) });
  if (mvp) tiles.push({ label: 'MVP', value: mvp.name });
  if (g.ehp) tiles.push({ label: 'EHP', value: hours(g.ehp.total) });
  if (bossers[0]) tiles.push({ label: 'Top bosser', value: bossers[0].name });
  if (comps.length) tiles.push({ label: 'Competitions', value: full(comps.length) });
  if (g.achievements?.all && ach.length) tiles.push({ label: 'Milestones', value: full(ach.length) });
  cards.push({
    id: 'summary',
    eyebrow: `${g.name}, ${g.year}`,
    title: 'That was the year',
    empty: true,
    boss: null,
    views: [
      { kind: 'tiles', items: tiles.slice(0, 4) },
      ...(tiles.length > 4 ? [{ kind: 'tiles', items: tiles.slice(4, 8) } as View] : []),
    ],
    scene: { id: 'summary', empty: true, from },
  });

  // The group's look: a seasoned crew dressed for its most competed boss.
  const top = g.bosses[0] ? BOSSES[g.bosses[0]] : undefined;
  const outfit = outfitFor({ style: top?.style, topKills: 250, totalKills: 1000, endgame: !!top?.endgame, bosses: SLOT_GEAR });
  const choices = bossChoices(g.bosses.map((k) => ({ slot: BOSSES[k]!.slot, name: bossName(k) })), ring);
  return { cards: timeCards(cards, ring, seed), ring, outfit, seed, bossChoices: choices };
}
