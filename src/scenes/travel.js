// Which recap bosses walk in their fight, and the reach rules the fight scenes and tools/test-recap-fights.mjs share.
// Scene tiles: x to the viewer's right, y toward the viewer, the boss's home front row is y 0, its footprint the rows
// behind it.

// Which bosses step after the player, from the sim's own fight controllers (sim/src/content/<id>/fight.ts, the line
// where it calls stepToward at the player while he is out of its reach). All of these close to melee distance and then
// stand (never trail a player who stays in reach), so their scenes keep the fighter in reach; the
// others in STAYS never have to move.
export const MOVERS = {
	graardor: 'graardor/fight.ts:92 punches only in melee range, steps toward him otherwise',
	'npc:3129': "kril/fight.ts:162 (K'ril, same rule as Graardor)",
	'npc:2205': 'zilyana/fight.ts:82',
	vardorvis: 'vardorvis/fight.ts:429 steps onto him when out of reach',
	callisto: 'callisto/fight.ts:280 inReach, else stepToward',
	'npc:11992': "callisto/fight.ts:280 (Artio stands in Callisto's fight data)",
	'npc:6611': "vetion/fight.ts:304 step() closes in; he bashes at distance 1",
	'npc:11993': "vetion/fight.ts:304 (Calvar'ion stands in Vet'ion's fight data)",
	'npc:6615': 'scorpia/fight.ts:97',
	'npc:5779': 'giant-mole/fight.ts:188',
	'npc:8195': 'bryophyta/fight.ts:182',
	'npc:7416': 'obor/fight.ts:183',
	'npc:2267': 'dagannoth-kings/fight.ts:156 (Rex is the melee king)',
	scurrius: 'scurrius/fight.ts:382',
	'npc:12596': 'royal-titans/fight.ts:249 (Branda, melee)',
	'npc:12077': 'phantom-muspah/fight.ts:614',
	'npc:14860': 'shellbane-gryphon/fight.ts:324 walks into melee reach',
	araxxor: 'araxxor/fight.ts:404 steps in until beside him',
	'npc:9425': 'nightmare/fight.ts:904 steps in while the gap is over 1',
	phosani: 'phosani/fight.ts:1110 same rule',
	verzik: 'verzik/fight.ts:720 (her last form walks to melee)',
	sol: 'sol/fight.ts:522 chase (runs when 2+ tiles out; one step a tick here)',
	'npc:8633': 'mimic/fight.ts:127 one step onto the player beside him',
	'npc:7888': 'grotesque-guardians/fight.ts:701 (Dusk steps in once the move window opens)',
	'maggot-king': 'maggot-king/fight.ts:248 walks between his far and near rows and along them after the player',
};

// Bosses that never step, and why (sim file:line). A ranged / magic boss steps only when the player leaves its attack
// range, which is wider than the whole wander box, so it never does here.
export const STAYS = {
	jad: 'jad/data.ts:83 ATTACK_RANGE 15, steps only past it (fight.ts:169)',
	zuk: 'zuk stands on his platform; zuk/fight.ts:303 is the Jad add',
	zulrah: 'zulrah/fight.ts: moves only between its pool spots; stepToward is the snakelings',
	olm: 'olm: a loc, no steps',
	'npc:494': 'kraken/fight.ts: no stepToward, stays in its pool',
	vorkath: 'vorkath/fight.ts: stays; stepToward is the spawn at :387',
	cerberus: 'cerberus/fight.ts:216 only steps aside from under her',
	wardens: 'wardens/: the obelisk phases, no steps',
	'npc:319': 'corporeal-beast/: no steps in the sim',
	'npc:8583': 'hespori/: no steps',
	hunllef: 'hunllef/: no steps (kited in place)',
	'npc:9021': 'crystalline-hunllef/: no steps',
	'npc:239': 'kbd/data.ts:76 ATTACK_RANGE 10',
	'kalphite-queen': 'kalphite-queen/data.ts:96 ATTACK_RANGE 10',
	'npc:499': 'smoke-devil/data.ts:53 ATTACK_RANGE 8',
	'npc:7286': 'skotizo/data.ts:119 MAGIC_RANGE 12',
	'npc:2054': 'chaos-elemental/data.ts:69 RANGE 15',
	'npc:6618': 'crazy-archaeologist/data.ts:69 RANGE 10',
	'npc:7806': 'deranged-archaeologist/data.ts:68 RANGE 10',
	'npc:2266': 'dagannoth-kings/data.ts:107 RANGED_REACH 10 (Prime)',
	'npc:2265': 'dagannoth-kings/data.ts:107 RANGED_REACH 10 (Supreme)',
	'npc:6619': 'chaos-fanatic/: no stepToward',
	duke: 'duke/fight.ts:337 only the orb walks; also a 2x scene (a step is two ticks)',
	'kree-arra': 'kree-arra/fight.ts:171 only to pull aggro; a 2x scene',
	hydra: 'hydra/fight.ts:448 walks only for the fire special',
	leviathan: 'leviathan/fight.ts:501,520 move the adds, not him',
	whisperer: 'whisperer/fight.ts:609 walks only during the bind',
	hueycoatl: 'hueycoatl/fight.ts: only the tail moves',
	'npc:11278': 'nex/fight.ts:616 chases in one phase only',
	yama: 'yama/fight.ts:741 chases in a melee stance only, which the scene does not model',
	sarachnis: 'sarachnis/fight.ts:249 only steps off a player under her',
	'npc:11998': 'venenatis/fight.ts:202 only steps off a player under her (Spindel)',
	venenatis: 'venenatis/fight.ts:202 only steps off a player under her',
	'npc:5887': 'abyssal-sire/fight.ts:395 is the minions; the Sire stays',
	amoxliatl: 'amoxliatl/fight.ts:351 follows only at 3+ tiles',
	'npc:13011': 'moons/: the Blood Moon fights from its arena spot',
	doom: 'doom/: burrows and resurfaces, never walks',
	colosseum: 'colosseum/fight.ts:241 walks the wave monsters',
	'npc:15626': 'brutus/fight.ts:347 charges; the scene plays his marked strips from his home tile',
	'npc:15628': 'brutus/fight.ts:347 (Demonic Brutus, same scene)',
	'npc:13528': 'no sim fight data: Balance Elemental stays',
	'npc:8917': 'no sim fight data: Fragment of Seren stays',
	'npc:8095': 'no sim fight data: Galvek stays',
	'npc:9049': 'zalcano/fight.ts:467 wanders in her prison, never at the player',
};

// The boss's allowed offset from its home tile (the checker's bound; no scene walks a boss now).
export const BOSS_BOX = { x: 3, y0: 0, y1: 2 };
// Everything a boss fight may use, the player's strolls included (the checker's bound); `half` = meleeHalf.
export const AREA = half => ({ x0: -(half + 6), x1: half + 6, y0: -2, y1: 4 });

// The gap from tile p to the boss's footprint (columns bx +- half, rows by - depth .. by - 1): [columns, rows].
const gapOf = ([x, y], [bx, by], half, depth) => [
	Math.max(0, Math.abs(x - bx) - half),
	y > by - 1 ? y - (by - 1) : y < by - depth ? by - depth - y : 0,
];
// Melee reach: a tile that shares a side with the footprint.
export const inReach = (p, b, half, depth) => {
	const [dx, dy] = gapOf(p, b, half, depth);
	return dx + dy === 1;
};
export const inside = (p, b, half, depth) => {
	const [dx, dy] = gapOf(p, b, half, depth);
	return dx === 0 && dy === 0;
};

