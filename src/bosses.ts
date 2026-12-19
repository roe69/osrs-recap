// Tracker metrics by canonical key (model.ts keyOf of Wise Old Man's metric names): the display name, and the 3D
// stage slot standing for each boss with its combat level, the style most players bring and whether it is end game
// (the scenes dress the player from these). A slot is an OSRS Boss Simulator encounter id or `npc:<id>`, a cache npc
// in its combat form; null = no model on the stage (the recap still lists it). Level 0 = not a fight: a skilling
// boss, played on its own card.

export type Style = 'melee' | 'ranged' | 'magic';

export interface BossEntry {
  name: string;
  slot: string | null;
  level: number;
  style: Style;
  endgame?: boolean;
}

const b = (name: string, slot: string | null, level: number, style: Style, endgame = false): BossEntry => ({
  name, slot, level, style, ...(endgame ? { endgame } : {}),
});

export const BOSSES: Readonly<Record<string, BossEntry>> = {
  abyssal_sire: b('Abyssal Sire', 'npc:5887', 350, 'melee'),
  alchemical_hydra: b('Alchemical Hydra', 'hydra', 426, 'ranged'),
  amoxliatl: b('Amoxliatl', 'amoxliatl', 263, 'melee'),
  araxxor: b('Araxxor', 'araxxor', 890, 'melee'),
  artio: b('Artio', 'npc:11992', 320, 'melee'),
  barrows_chests: b('Barrows chests', 'barrows', 115, 'magic'),
  brutus: b('Brutus', 'npc:15626', 30, 'melee'),
  bryophyta: b('Bryophyta', 'npc:8195', 128, 'melee'),
  callisto: b('Callisto', 'callisto', 470, 'melee'),
  calvarion: b("Calvar'ion", 'npc:11993', 264, 'melee'),
  cerberus: b('Cerberus', 'cerberus', 318, 'melee'),
  chambers_of_xeric: b('Chambers of Xeric', 'olm', 1043, 'ranged', true),
  chambers_of_xeric_challenge_mode: b('Chambers of Xeric: CM', 'olm', 1043, 'ranged', true),
  chaos_elemental: b('Chaos Elemental', 'npc:2054', 305, 'ranged'),
  chaos_fanatic: b('Chaos Fanatic', 'npc:6619', 202, 'ranged'),
  commander_zilyana: b('Commander Zilyana', 'npc:2205', 596, 'ranged'),
  corporeal_beast: b('Corporeal Beast', 'npc:319', 785, 'melee'),
  crazy_archaeologist: b('Crazy Archaeologist', 'npc:6618', 204, 'ranged'),
  dagannoth_prime: b('Dagannoth Prime', 'npc:2266', 303, 'ranged'),
  dagannoth_rex: b('Dagannoth Rex', 'npc:2267', 303, 'magic'),
  dagannoth_supreme: b('Dagannoth Supreme', 'npc:2265', 303, 'melee'),
  deranged_archaeologist: b('Deranged Archaeologist', 'npc:7806', 276, 'ranged'),
  doom_of_mokhaiotl: b('Doom of Mokhaiotl', 'doom', 558, 'melee', true),
  duke_sucellus: b('Duke Sucellus', 'duke', 758, 'melee'),
  general_graardor: b('General Graardor', 'graardor', 624, 'melee'),
  giant_mole: b('Giant Mole', 'npc:5779', 230, 'melee'),
  grotesque_guardians: b('Grotesque Guardians', 'npc:7888', 328, 'melee'),
  hespori: b('Hespori', 'npc:8583', 284, 'melee'),
  kalphite_queen: b('Kalphite Queen', 'kalphite-queen', 333, 'melee'),
  king_black_dragon: b('King Black Dragon', 'npc:239', 276, 'melee'),
  kraken: b('Kraken', 'npc:494', 291, 'magic'),
  kreearra: b("Kree'arra", 'kree-arra', 580, 'ranged'),
  kril_tsutsaroth: b("K'ril Tsutsaroth", 'npc:3129', 650, 'melee'),
  lunar_chests: b('Lunar chests', 'npc:13011', 329, 'melee'),
  mad_angel: b('Mad Angel', 'mad-angel', 588, 'melee'),
  maggot_king: b('Maggot King', 'maggot-king', 741, 'melee'),
  mimic: b('Mimic', 'npc:8633', 186, 'melee'),
  nex: b('Nex', 'npc:11278', 1001, 'ranged', true),
  nightmare: b('The Nightmare', 'npc:9425', 814, 'melee'),
  phosanis_nightmare: b("Phosani's Nightmare", 'phosani', 1024, 'melee', true),
  obor: b('Obor', 'npc:7416', 106, 'melee'),
  phantom_muspah: b('Phantom Muspah', 'npc:12077', 741, 'ranged'),
  sarachnis: b('Sarachnis', 'sarachnis', 318, 'melee'),
  scorpia: b('Scorpia', 'npc:6615', 225, 'melee'),
  scurrius: b('Scurrius', 'scurrius', 250, 'melee'),
  shellbane_gryphon: b('Shellbane Gryphon', 'npc:14860', 235, 'melee'),
  skotizo: b('Skotizo', 'npc:7286', 321, 'melee'),
  sol_heredit: b('Sol Heredit', 'sol', 1563, 'melee', true),
  spindel: b('Spindel', 'npc:11998', 302, 'ranged'),
  tempoross: b('Tempoross', 'npc:10572', 0, 'melee'),
  the_gauntlet: b('The Gauntlet', 'npc:9021', 674, 'ranged'),
  the_corrupted_gauntlet: b('The Corrupted Gauntlet', 'hunllef', 894, 'ranged'),
  the_fractured_archive: b('The Fractured Archive', 'ocellus', 1121, 'ranged', true),
  the_hueycoatl: b('The Hueycoatl', 'hueycoatl', 642, 'melee'),
  the_leviathan: b('The Leviathan', 'leviathan', 798, 'ranged'),
  the_royal_titans: b('The Royal Titans', 'npc:12596', 350, 'magic'),
  the_whisperer: b('The Whisperer', 'whisperer', 791, 'magic'),
  theatre_of_blood: b('Theatre of Blood', 'verzik', 1520, 'melee', true),
  theatre_of_blood_hard_mode: b('Theatre of Blood: HM', 'verzik', 1520, 'melee', true),
  thermonuclear_smoke_devil: b('Thermonuclear Smoke Devil', 'npc:499', 301, 'melee'),
  tombs_of_amascut: b('Tombs of Amascut', 'wardens', 544, 'magic', true),
  tombs_of_amascut_expert: b('Tombs of Amascut: Expert', 'wardens', 544, 'magic', true),
  tzkal_zuk: b('TzKal-Zuk', 'zuk', 1400, 'ranged', true),
  tztok_jad: b('TzTok-Jad', 'jad', 702, 'ranged'),
  vardorvis: b('Vardorvis', 'vardorvis', 784, 'melee'),
  venenatis: b('Venenatis', 'venenatis', 464, 'ranged'),
  vetion: b("Vet'ion", 'npc:6611', 454, 'melee'),
  vorkath: b('Vorkath', 'vorkath', 732, 'ranged'),
  wintertodt: b('Wintertodt', 'npc:7371', 0, 'melee'),
  yama: b('Yama', 'yama', 1238, 'magic', true),
  zalcano: b('Zalcano', 'npc:9049', 336, 'melee'),
  zulrah: b('Zulrah', 'zulrah', 725, 'ranged'),
};

/** Skilling bosses (level 0) -> the scene kind the skilling card plays (scenes.js SKILL_BOSS_KINDS). */
export const SKILL_KIND: Readonly<Record<string, string>> = {
  wintertodt: 'wintertodt',
  tempoross: 'tempoross',
  zalcano: 'zalcano',
};

/**
 * A skilling boss's stage slot -> its scene kind. Nobody fights one with a weapon (Tempoross and Wintertodt are
 * skilled, Zalcano only takes thrown tephra): never on the ring or the boss picker, and a card that would fight one
 * plays its skilling scene on an empty stage instead (story.ts).
 */
export const SKILL_SLOT: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(SKILL_KIND).flatMap(([k, kind]) => (BOSSES[k]?.slot ? [[BOSSES[k]!.slot!, kind]] : [])),
);

/**
 * Every boss the stage can show that is not in `own` (one per slot, under the first name that uses it, never a
 * skilling boss), by name: the boss pickers' second group after the player's own.
 */
/** Bosses the tracker names after their place: the picker adds the boss's own name so it can be found. */
const ALSO_KNOWN: Readonly<Record<string, string>> = { ocellus: 'Ocellus' };

/** A picker label: the tracker's name, plus the boss's own name where they differ. */
export function pickLabel(b: { slot: string; name: string }): string {
  const aka = ALSO_KNOWN[b.slot];
  return aka && !b.name.includes(aka) ? `${b.name} (${aka})` : b.name;
}

export function otherBosses(own: readonly { slot: string }[]): { slot: string; name: string }[] {
  const out: { slot: string; name: string }[] = [];
  for (const e of Object.values(BOSSES)) {
    if (e.slot && !SKILL_SLOT[e.slot] && !own.some((c) => c.slot === e.slot) && !out.some((c) => c.slot === e.slot)) out.push({ slot: e.slot, name: e.name });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export const ACTIVITIES: Readonly<Record<string, string>> = {
  clue_scrolls_all: 'Clue scrolls',
  clue_scrolls_beginner: 'Beginner clues',
  clue_scrolls_easy: 'Easy clues',
  clue_scrolls_medium: 'Medium clues',
  clue_scrolls_hard: 'Hard clues',
  clue_scrolls_elite: 'Elite clues',
  clue_scrolls_master: 'Master clues',
  last_man_standing: 'Last Man Standing',
  pvp_arena: 'PvP Arena',
  soul_wars_zeal: 'Soul Wars zeal',
  guardians_of_the_rift: 'Guardians of the Rift',
  colosseum_glory: 'Colosseum glory',
  collections_logged: 'Collection log slots',
  bounty_hunter_hunter: 'Bounty Hunter (hunter)',
  bounty_hunter_rogue: 'Bounty Hunter (rogue)',
};

/** Other trackers' names for the same metrics (after keyOf). */
export const ALIASES: Readonly<Record<string, string>> = {
  hueycoatl: 'the_hueycoatl',
  the_nightmare: 'nightmare',
  theatre_of_blood_challenge_mode: 'theatre_of_blood_hard_mode',
  runecraft: 'runecrafting',
  rift: 'guardians_of_the_rift',
  lms: 'last_man_standing',
  collections: 'collections_logged',
  clue_all: 'clue_scrolls_all',
  clue_beginner: 'clue_scrolls_beginner',
  clue_easy: 'clue_scrolls_easy',
  clue_medium: 'clue_scrolls_medium',
  clue_hard: 'clue_scrolls_hard',
  clue_elite: 'clue_scrolls_elite',
  clue_master: 'clue_scrolls_master',
};

export function bossName(key: string): string {
  return BOSSES[key]?.name ?? key.replace(/_/g, ' ');
}

/** Each stage slot's style, highest level and end-game flag, so a fight dresses for its boss (scenes.js fightGear). */
export const SLOT_GEAR: Readonly<Record<string, { style: Style; level: number; endgame: boolean }>> = (() => {
  const m: Record<string, { style: Style; level: number; endgame: boolean }> = {};
  for (const e of Object.values(BOSSES)) {
    if (!e.slot || !e.level) continue;
    const g = (m[e.slot] ??= { style: e.style, level: 0, endgame: false });
    g.level = Math.max(g.level, e.level);
    g.endgame ||= !!e.endgame;
  }
  return m;
})();
