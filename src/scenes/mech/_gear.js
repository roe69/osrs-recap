// The player's gear on a boss card ("random gear according to what the wiki recommends, reselected
// each scene load"). BOSS_GEAR: per stage slot, setups from the boss's OSRS wiki Strategies page ("Recommended
// equipment" tables): a style, a tier (a table's best, middle or budget columns), the weapons those columns list and
// the armour columns the tables share (KIT). A list in a slot is the table's alternatives: one is drawn per load.
// Weapon seqs and shots are the sim's (src/engine/items/table.ts weaponExtra / shotFor, src/shared/spells.ts
// COMBAT_SPELLS); tools/test-recap-gear.mjs checks every id against the cache and the sim.

// Item ids (cache names; an id may be any copy of the item the cache index folds together).
export const I = {
	// Melee armour.
	torvaHelm: 26382,
	torvaBody: 26384,
	torvaLegs: 26386,
	oathHelm: 30750,
	oathBody: 30753,
	oathLegs: 30756,
	inqHelm: 24419,
	inqBody: 24420,
	inqLegs: 24421,
	justHelm: 22326,
	justBody: 22327,
	justLegs: 22328,
	bandosBody: 11832,
	bandosLegs: 11834,
	faceguard: 24271,
	serpHelm: 12931,
	nezzy: 10828,
	bmHelm: 29028,
	bmBody: 29022,
	bmLegs: 29025,
	torso: 10551,
	obsLegs: 21304,
	voidMeleeHelm: 11665,
	voidRangeHelm: 11664,
	eliteTop: 13072,
	eliteRobe: 13073,
	voidGloves: 8842,
	slayerHelm: 11865,
	blackMask: 11784,
	runeHelm: 1163,
	runeChain: 1113,
	runeSkirt: 1093,
	addyHelm: 1161,
	addyChain: 1111,
	addySkirt: 1091,
	// Necks.
	rancour: 29801,
	torture: 19553,
	bloodFury: 24780,
	fury: 6585,
	glory: 1704,
	strength: 1725,
	power: 1731,
	magicAmulet: 1727,
	salveE: 10588,
	salveEI: 12018,
	rupture: 33639,
	anguish: 19547,
	occult: 12002,
	// Capes.
	infernal: 21295,
	fireCape: 6570,
	mythical: 22114,
	quiver: 28951,
	assembler: 22109,
	accumulator: 10499,
	saraCape: 21791,
	zammyCape: 21795,
	guthixCape: 21793,
	redCape: 1007,
	// Hands, feet, rings.
	ferocious: 22981,
	barrowsGloves: 7462,
	zaryteVambs: 26235,
	confliction: 31106,
	tormented: 19544,
	leatherVambs: 1063,
	greenVambs: 1065,
	blackVambs: 2491,
	avernicTreads: 31097,
	primordial: 13239,
	pegasian: 13237,
	eternal: 13235,
	dragonBoots: 11840,
	echoBoots: 28945,
	rangerBoots: 2577,
	infinityBoots: 6920,
	mysticBoots: 4097,
	leatherBoots: 1061,
	ultor: 28307,
	bellator: 28316,
	magus: 28313,
	venator: 28310,
	lightbearer: 25975,
	berserker: 11773,
	suffering: 19710,
	archers: 11771,
	seers: 11770,
	godsRing: 13202,
	shadows: 28327,
	// Ranged armour.
	masoriHelm: 27235,
	masoriBody: 27238,
	masoriLegs: 27241,
	masoriMask: 27226,
	masoriTop: 27229,
	masoriChaps: 27232,
	crystalHelm: 23971,
	crystalBody: 23975,
	crystalLegs: 23979,
	armaHelm: 11826,
	armaBody: 11828,
	armaLegs: 11830,
	karilCoif: 4732,
	karilTop: 4736,
	karilSkirt: 4738,
	hueyCoif: 30073,
	hueyBody: 30076,
	hueyChaps: 30079,
	hueyVambs: 30082,
	saraCoif: 10390,
	saraBody: 10386,
	saraChaps: 10388,
	saraBracers: 10384,
	saraBoots: 19933,
	zamCoif: 10374,
	zamBody: 10370,
	zamChaps: 10372,
	zamBracers: 10368,
	zamBoots: 19936,
	eclipseHelm: 29010,
	eclipseBody: 29004,
	eclipseLegs: 29007,
	blackBody: 2503,
	blackChaps: 2497,
	coif: 1169,
	greenBody: 1135,
	greenChaps: 1099,
	// Magic armour.
	ancHat: 21018,
	ancTop: 21021,
	ancBottom: 21024,
	virtusMask: 26241,
	virtusTop: 26243,
	virtusBottom: 26245,
	ahrimHood: 4708,
	ahrimTop: 4712,
	ahrimSkirt: 4714,
	bloodbarkHelm: 25413,
	bloodbarkBody: 25404,
	bloodbarkLegs: 25416,
	mysticHat: 4089,
	mysticTop: 4091,
	mysticBottom: 4093,
	wizHat: 579,
	wizRobe: 577,
	wizSkirt: 1011,
	// Shields.
	avernic: 22322,
	dragonDefender: 12954,
	dfs: 11283,
	rondache: 34719,
	elysian: 12817,
	spectral: 12821,
	buckler: 21000,
	dfw: 22002,
	antiDragon: 1540,
	odium: 11926,
	elidinisF: 27251,
	arcane: 12825,
	tomeFire: 20714,
	magesBook: 6889,
	malediction: 11924,
	crystalShield: 23991,
	runeKite: 1201,
	addyKite: 1199,
	// Ammo.
	dragonArrow: 11212,
	amethystArrow: 21326,
	runeArrow: 892,
	adamantArrow: 890,
	rubyDragon: 21944,
	diamondDragon: 21946,
	rubyBolts: 9242,
	diamondBolts: 9243,
	rada4: 22947,
	// Weapons.
	scythe: 22325,
	whip: 4151,
	tentacle: 12006,
	saeldor: 24551,
	rapier: 22324,
	fang: 26219,
	inqMace: 24417,
	dhl: 22978,
	dscim: 4587,
	rscim: 1333,
	addyScim: 1331,
	barroniteMace: 25641,
	arclight: 19675,
	emberlight: 29589,
	soulreaper: 28338,
	hasta: 11889,
	macuahuitl: 28997,
	ursine: 27660,
	boneMace: 28792,
	cudgel: 23528,
	bludgeon: 13263,
	tbow: 20997,
	scorching: 29591,
	bowfa: 25865,
	blowpipe: 12926,
	zcb: 26374,
	acb: 11785,
	dhcb: 21012,
	dcb: 21902,
	rcb: 9185,
	msbi: 12788,
	webweaver: 27655,
	mapleSb: 853,
	shadow: 27275,
	sang: 22323,
	swamp: 12899,
	seas: 11907,
	warped: 28585,
	accursed: 27665,
	ahrimStaff: 4710,
	staffFire: 1387,
	// The Gauntlet's own gear (nothing else goes in with you).
	corruptedHelm: 23842,
	corruptedBody: 23845,
	corruptedLegs: 23848,
	corruptedBow: 23857,
	corruptedStaff: 23854,
	corruptedHalberd: 23851,
	crystalHelmP: 23888,
	crystalBodyP: 23891,
	crystalLegsP: 23894,
	crystalBowP: 23903,
	crystalStaffP: 23900,
	crystalHalberdP: 23897,
};

// Equipment slots of a setup (the sim wears each id in its own slot by the cache's wear position).
export const GEAR_SLOTS = ['head', 'cape', 'neck', 'ammo', 'weapon', 'body', 'shield', 'legs', 'hands', 'feet', 'ring'];

// Shots by flight (the sim's FLIGHT: start cycle, heights, slope) and projectile / launch / impact ids.
const ARROW = { delay: 41, sh: 163, eh: 146, slope: 15 };
const BOLT = { delay: 41, sh: 155, eh: 146, slope: 5 };
const DART = { delay: 32, sh: 142, eh: 146, slope: 15 };
const STAFF = { delay: 51, sh: 92, eh: 60, slope: 16 };
const SPELL = { delay: 51, sh: 172, eh: 124, slope: 16 };
// An arrow or bolt's own shot (sim AMMO_SHOT / ammoShot).
const AMMO_SHOT = {
	[I.dragonArrow]: { id: 1120, launch: 1116, ...ARROW },
	[I.amethystArrow]: { id: 1384, launch: 1385, ...ARROW },
	[I.runeArrow]: { id: 15, launch: 24, ...ARROW },
	[I.adamantArrow]: { id: 13, launch: 22, ...ARROW },
	[I.rubyDragon]: { id: 1468, ...BOLT },
	[I.diamondDragon]: { id: 1468, ...BOLT },
	[I.rubyBolts]: { id: 27, ...BOLT },
	[I.diamondBolts]: { id: 27, ...BOLT },
};
const staffShot = (id, launch, impact, impactH) => ({ id, launch, launchH: 92, impact, impactH, ...STAFF });

// Each weapon: style, attack seq, ticks between attacks (rapid on bows and crossbows, a divisor of the fights' loops),
// splat range, ticks to the splat. `ammo`: the arrows / bolts it fires, drawn per load (its shot follows them); else
// `shot` is its own. `spell`: a staff autocasting it (sim COMBAT_SPELLS id; its seq and spotanims). `two`: two-handed.
const melee = (seq, speed, hit, more = {}) => ({ style: 'melee', seq, speed, hit, land: 1, ...more });
const ranged = (seq, speed, hit, more = {}) => ({ style: 'ranged', seq, speed, hit, land: 3, ...more });
const magic = (seq, speed, hit, more = {}) => ({ style: 'magic', seq, speed, hit, land: 3, ...more });
export const WEAPONS = {
	[I.scythe]: melee(8056, 5, [1, 58], { two: true, sweep: true }),
	[I.whip]: melee(1658, 4, [1, 34]),
	[I.tentacle]: melee(1658, 4, [1, 38]),
	[I.saeldor]: melee(390, 4, [1, 46]),
	[I.rapier]: melee(386, 4, [1, 46]),
	[I.fang]: melee(9471, 5, [6, 50]),
	[I.inqMace]: melee(4503, 4, [1, 46]),
	[I.dhl]: melee(382, 4, [1, 50]),
	[I.dscim]: melee(390, 4, [1, 30]),
	[I.rscim]: melee(390, 4, [1, 24]),
	[I.addyScim]: melee(390, 4, [1, 18]),
	[I.barroniteMace]: melee(401, 4, [1, 24]),
	[I.arclight]: melee(390, 4, [1, 38]),
	[I.emberlight]: melee(390, 4, [1, 44]),
	[I.soulreaper]: melee(10172, 5, [1, 56], { two: true }),
	[I.hasta]: melee(1711, 4, [1, 38]),
	[I.macuahuitl]: melee(10989, 4, [1, 36], { two: true }),
	[I.ursine]: melee(401, 4, [1, 40]),
	[I.boneMace]: melee(401, 4, [1, 36]),
	[I.cudgel]: melee(401, 4, [1, 34]),
	[I.bludgeon]: melee(3298, 4, [1, 46], { two: true }),
	[I.corruptedHalberd]: melee(428, 4, [1, 42], { two: true }),
	[I.crystalHalberdP]: melee(428, 4, [1, 32], { two: true }),
	[I.tbow]: ranged(426, 5, [1, 72], { two: true, ammo: [I.dragonArrow] }),
	[I.scorching]: ranged(426, 4, [1, 44], { two: true, ammo: [I.dragonArrow, I.amethystArrow] }),
	[I.bowfa]: ranged(426, 4, [1, 42], { two: true, shot: { id: 1887, launch: 1888, ...ARROW } }),
	[I.corruptedBow]: ranged(426, 4, [1, 40], { two: true, shot: { id: 1887, launch: 1888, ...ARROW } }),
	[I.crystalBowP]: ranged(426, 4, [1, 30], { two: true, shot: { id: 1887, launch: 1888, ...ARROW } }),
	[I.webweaver]: ranged(426, 4, [1, 38], { two: true, shot: { id: 2282, launch: 2283, ...ARROW } }),
	[I.blowpipe]: ranged(5061, 2, [1, 26], { two: true, shot: { id: 1122, ...DART } }),
	[I.zcb]: ranged(9168, 5, [1, 50], { ammo: [I.rubyDragon, I.diamondDragon] }),
	[I.acb]: ranged(7552, 5, [1, 46], { ammo: [I.rubyDragon, I.diamondDragon] }),
	[I.dhcb]: ranged(7552, 5, [1, 50], { ammo: [I.rubyDragon, I.diamondDragon] }),
	[I.dcb]: ranged(7552, 5, [1, 42], { ammo: [I.rubyDragon, I.rubyBolts] }),
	[I.rcb]: ranged(7552, 5, [1, 36], { ammo: [I.rubyBolts, I.diamondBolts] }),
	[I.msbi]: ranged(426, 4, [1, 22], { two: true, ammo: [I.amethystArrow, I.runeArrow] }),
	[I.mapleSb]: ranged(426, 4, [1, 14], { two: true, ammo: [I.adamantArrow] }),
	[I.shadow]: magic(9493, 5, [1, 60], {
		two: true,
		shot: { id: 2126, launch: 2125, launchH: 92, impact: 2127, impactH: 124, delay: 56, sh: 250, eh: 124, slope: 32 },
	}),
	[I.sang]: magic(1167, 4, [1, 40], { shot: staffShot(1539, 1540, 1541, 60) }),
	[I.swamp]: magic(1167, 4, [1, 34], { shot: staffShot(1040, 665, 1042, 92) }),
	[I.seas]: magic(1167, 4, [1, 30], { shot: staffShot(1252, 1251, 1253, 124) }),
	[I.warped]: magic(10501, 4, [1, 30], {
		shot: { id: 2569, launch: 2567, launchH: 92, impact: 2568, impactH: 100, delay: 46, sh: 200, eh: 124, slope: 2 },
	}),
	[I.accursed]: magic(1167, 4, [1, 38], { shot: { id: 2337, ...STAFF } }),
	[I.corruptedStaff]: magic(1167, 4, [1, 38], { shot: staffShot(1723, 1722, 1724, 60) }),
	[I.crystalStaffP]: magic(1167, 4, [1, 30], { shot: staffShot(1720, 1719, 1721, 60) }),
	// Autocasting: Ahrim's staff on Fire Wave, a staff of fire on Fire Blast.
	[I.ahrimStaff]: magic(727, 5, [1, 20], {
		spell: 3321,
		shot: { id: 156, launch: 155, launchH: 92, impact: 157, impactH: 124, ...SPELL },
	}),
	[I.staffFire]: magic(711, 5, [1, 16], {
		spell: 3307,
		shot: { id: 130, launch: 129, launchH: 92, impact: 131, impactH: 124, ...SPELL },
	}),
};

// The armour columns the wiki tables share, per style: a tier (max / mid / low) or a named set a table lists as a
// whole (crystal with the bow of Faerdhinen, void, the wilderness risk setups). Head, body and legs stay one set.
export const KIT = {
	melee: {
		max: {
			head: I.torvaHelm,
			body: I.torvaBody,
			legs: I.torvaLegs,
			cape: I.infernal,
			neck: I.rancour,
			hands: I.ferocious,
			feet: I.avernicTreads,
			ring: [I.ultor, I.bellator, I.lightbearer],
			ammo: I.rada4,
			shield: I.avernic,
		},
		oath: { head: I.oathHelm, body: I.oathBody, legs: I.oathLegs },
		inq: { head: I.inqHelm, body: I.inqBody, legs: I.inqLegs },
		mid: {
			head: [I.faceguard, I.serpHelm],
			body: I.bandosBody,
			legs: I.bandosLegs,
			cape: I.fireCape,
			neck: I.torture,
			hands: I.barrowsGloves,
			feet: I.primordial,
			ring: I.berserker,
			ammo: I.rada4,
			shield: I.dragonDefender,
		},
		just: { head: I.justHelm, body: I.justBody, legs: I.justLegs },
		bm: { head: I.bmHelm, body: I.bmBody, legs: I.bmLegs },
		low: {
			head: I.nezzy,
			body: I.torso,
			legs: I.obsLegs,
			cape: [I.fireCape, I.mythical],
			neck: I.fury,
			hands: I.barrowsGloves,
			feet: I.dragonBoots,
			ring: I.berserker,
			ammo: I.rada4,
			shield: I.dragonDefender,
		},
		void: { head: I.voidMeleeHelm, body: I.eliteTop, legs: I.eliteRobe, hands: I.voidGloves },
		// Wilderness bosses: what players risk there (helm of Neitiznot, fighter torso, black d'hide chaps).
		wildy: {
			head: I.nezzy,
			body: I.torso,
			legs: I.blackChaps,
			cape: [I.infernal, I.fireCape],
			neck: [I.rancour, I.strength],
			hands: I.barrowsGloves,
			feet: I.dragonBoots,
			ring: [I.ultor, I.berserker],
			ammo: I.rada4,
			shield: [I.avernic, I.dragonDefender],
		},
		f2p: {
			head: I.runeHelm,
			body: I.runeChain,
			legs: I.runeSkirt,
			cape: I.redCape,
			neck: I.strength,
			hands: I.leatherVambs,
			feet: I.leatherBoots,
			ring: 0,
			ammo: 0,
			shield: I.runeKite,
		},
	},
	ranged: {
		max: {
			head: I.masoriHelm,
			body: I.masoriBody,
			legs: I.masoriLegs,
			cape: I.quiver,
			neck: I.rupture,
			hands: I.zaryteVambs,
			feet: I.avernicTreads,
			ring: [I.venator, I.lightbearer],
			shield: I.buckler,
		},
		crystal: { head: I.crystalHelm, body: I.crystalBody, legs: I.crystalLegs },
		arma: { head: I.armaHelm, body: I.armaBody, legs: I.armaLegs },
		huey: { head: I.hueyCoif, body: I.hueyBody, legs: I.hueyChaps },
		karil: { head: I.karilCoif, body: I.karilTop, legs: I.karilSkirt },
		void: { head: I.voidRangeHelm, body: I.eliteTop, legs: I.eliteRobe, hands: I.voidGloves },
		// Masori before its fortification (crystal goes only with the bow of Faerdhinen: the `crystal` set).
		mid: {
			head: I.masoriMask,
			body: I.masoriTop,
			legs: I.masoriChaps,
			cape: I.assembler,
			neck: I.anguish,
			hands: I.barrowsGloves,
			feet: I.pegasian,
			ring: [I.archers, I.godsRing],
			shield: I.dfw,
		},
		// Blessed d'hide: one god's whole set.
		low: [
			{ head: I.saraCoif, body: I.saraBody, legs: I.saraChaps, hands: I.saraBracers, feet: I.saraBoots },
			{ head: I.zamCoif, body: I.zamBody, legs: I.zamChaps, hands: I.zamBracers, feet: I.zamBoots },
		].map(s => ({
			...s,
			cape: I.accumulator,
			neck: I.fury,
			ring: I.suffering,
			shield: I.odium,
		})),
		wildy: {
			head: [I.saraCoif, I.karilCoif],
			body: I.masoriBody,
			legs: I.blackChaps,
			cape: I.assembler,
			neck: [I.rupture, I.anguish],
			hands: I.barrowsGloves,
			feet: I.saraBoots,
			ring: I.shadows,
			shield: I.buckler,
		},
		f2p: {
			head: I.coif,
			body: I.greenBody,
			legs: I.greenChaps,
			cape: I.redCape,
			neck: I.power,
			hands: I.greenVambs,
			feet: I.leatherBoots,
			ring: 0,
			shield: 0,
		},
	},
	magic: {
		max: {
			head: I.ancHat,
			body: I.ancTop,
			legs: I.ancBottom,
			cape: [I.saraCape, I.zammyCape, I.guthixCape],
			neck: I.occult,
			hands: I.confliction,
			feet: I.avernicTreads,
			ring: [I.magus, I.lightbearer],
			ammo: I.rada4,
			shield: I.elidinisF,
		},
		mid: {
			head: I.virtusMask,
			body: I.virtusTop,
			legs: I.virtusBottom,
			cape: [I.saraCape, I.zammyCape, I.guthixCape],
			neck: I.occult,
			hands: I.tormented,
			feet: I.eternal,
			ring: [I.magus, I.seers],
			ammo: I.rada4,
			shield: I.arcane,
		},
		low: {
			head: I.ahrimHood,
			body: I.ahrimTop,
			legs: I.ahrimSkirt,
			cape: [I.saraCape, I.zammyCape, I.guthixCape],
			neck: [I.occult, I.fury],
			hands: I.barrowsGloves,
			feet: I.infinityBoots,
			ring: [I.suffering, I.seers],
			ammo: I.rada4,
			shield: [I.magesBook, I.malediction],
		},
		mystic: { head: I.mysticHat, body: I.mysticTop, legs: I.mysticBottom, feet: I.mysticBoots },
		bloodbark: { head: I.bloodbarkHelm, body: I.bloodbarkBody, legs: I.bloodbarkLegs },
		wildy: {
			head: I.bloodbarkHelm,
			body: I.bloodbarkBody,
			legs: I.bloodbarkLegs,
			cape: [I.saraCape, I.zammyCape, I.guthixCape],
			neck: I.occult,
			hands: [I.confliction, I.tormented],
			feet: I.mysticBoots,
			ring: I.shadows,
			ammo: I.rada4,
			shield: [I.elidinisF, I.malediction],
		},
		f2p: {
			head: I.wizHat,
			body: I.wizRobe,
			legs: I.wizSkirt,
			cape: I.redCape,
			neck: I.magicAmulet,
			hands: I.leatherVambs,
			feet: I.leatherBoots,
			ring: 0,
			ammo: 0,
			shield: 0,
		},
	},
};

// A setup: style, tier ('max' / 'mid' / 'low' / 'f2p'), the weapons the table's columns name for it, and `kit`
// (named KIT sets laid over the tier's, in order) and slots of the boss's own table (a slayer helmet, a salve
// amulet, a dragonfire shield) over that.
const S = (style, tier, weapon, more = {}) => ({ style, tier, weapon: [].concat(weapon), ...more });
const SLAYER = { head: [I.slayerHelm, I.blackMask] };
const ON_TASK = [I.slayerHelm];
const DRAGON_MELEE = { shield: [I.dfs, I.antiDragon] };
const DRAGON_RANGED = { shield: [I.dfw, I.antiDragon] };
// The Gauntlet: its own armour and weapons, nothing else worn.
const GAUNTLET = (armour, bow, staff, halberd) => {
	const bare = { cape: 0, neck: 0, ammo: 0, shield: 0, hands: 0, feet: 0, ring: 0, ...armour };
	return [
		S('ranged', 'max', bow, { set: bare }),
		S('magic', 'max', staff, { set: bare }),
		S('melee', 'max', halberd, { set: bare }),
	];
};
const NEX = [
	S('ranged', 'max', [I.zcb, I.tbow]),
	S('ranged', 'mid', [I.tbow, I.acb], { kit: ['arma'], shield: I.buckler }),
	S('ranged', 'mid', I.blowpipe, { kit: ['arma'] }),
	S('ranged', 'low', [I.dhcb, I.dcb], { kit: ['karil'] }),
];

export const BOSS_GEAR = {
	// Abyssal Sire: melee phase 2 weapons, magic phase 1, ranged with the twisted bow; slayer helmet or black mask.
	'npc:5887': [
		S('melee', 'max', [I.scythe, I.emberlight], SLAYER),
		S('melee', 'mid', [I.fang, I.rapier, I.arclight], SLAYER),
		S('melee', 'low', [I.inqMace, I.saeldor], SLAYER),
		S('magic', 'max', I.shadow, SLAYER),
		S('magic', 'mid', [I.sang, I.swamp], SLAYER),
		S('ranged', 'max', I.tbow, SLAYER),
	],
	hydra: [
		S('ranged', 'max', I.tbow, { head: ON_TASK, neck: [I.rupture, I.anguish] }),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'], head: ON_TASK }),
		S('ranged', 'mid', [I.dhcb, I.blowpipe], { kit: ['huey'], head: ON_TASK, shield: [I.buckler, I.dfw] }),
		S('ranged', 'low', I.dhcb, { head: ON_TASK, shield: I.dfw }),
	],
	amoxliatl: [
		S('melee', 'max', I.scythe, { kit: ['inq'] }),
		S('melee', 'mid', [I.macuahuitl, I.inqMace], { kit: ['bm'] }),
		S('melee', 'low', [I.soulreaper, I.bludgeon, I.hasta]),
	],
	araxxor: [
		S('melee', 'max', I.scythe, { kit: ['inq'], head: ON_TASK }),
		S('melee', 'mid', [I.inqMace, I.soulreaper], { kit: ['max'], head: ON_TASK, shield: [I.avernic, I.rondache] }),
		S('melee', 'low', [I.bludgeon, I.ursine, I.hasta]),
	],
	// Artio and Callisto: the wilderness ranged tables.
	'npc:11992': [
		S('ranged', 'max', I.webweaver, { set: { ...KIT.ranged.wildy, shield: 0 } }),
		S('ranged', 'mid', I.bowfa, { set: { ...KIT.ranged.wildy, shield: 0 }, kit: ['crystal'] }),
		S('ranged', 'low', [I.dcb, I.zcb], { set: { ...KIT.ranged.wildy, body: I.blackBody, head: I.karilCoif } }),
	],
	callisto: [
		S('ranged', 'max', I.webweaver, { set: { ...KIT.ranged.wildy, shield: 0 } }),
		S('ranged', 'mid', I.bowfa, { set: { ...KIT.ranged.wildy, shield: 0 }, kit: ['crystal'] }),
		S('ranged', 'low', [I.zcb, I.acb, I.dcb, I.rcb], {
			set: { ...KIT.ranged.wildy, body: I.blackBody, head: I.karilCoif },
		}),
	],
	'npc:11278': NEX,
	// No gear table on the wiki (a quest fight that changes style): one setup of each style.
	'npc:13528': [
		S('melee', 'mid', [I.whip, I.tentacle]),
		S('ranged', 'mid', I.blowpipe, { kit: ['arma'] }),
		S('magic', 'mid', I.swamp),
	],
	// Barrows: magic on the brothers (the low-level table: mystic, Ahrim's staff), or Ahrim's with a trident.
	barrows: [
		S('magic', 'low', I.ahrimStaff, { kit: ['mystic'], shield: I.dragonDefender }),
		S('magic', 'low', [I.swamp, I.seas]),
	],
	// Brutus: the free-to-play table. Demonic Brutus has no table: Skotizo's demon one (Emberlight, Arclight).
	'npc:15626': [
		S('melee', 'f2p', [I.rscim, I.barroniteMace]),
		S('melee', 'f2p', I.addyScim, { head: I.addyHelm, body: I.addyChain, legs: I.addySkirt, shield: I.addyKite }),
	],
	'npc:15628': [
		S('melee', 'max', I.emberlight, { kit: ['oath'] }),
		S('melee', 'mid', I.arclight, { kit: ['max'], head: I.torvaHelm }),
	],
	// Free-to-play bosses (Obor, Bryophyta): rune, green d'hide with a maple shortbow, blue wizard with Fire Blast.
	'npc:8195': [S('melee', 'f2p', I.rscim), S('ranged', 'f2p', I.mapleSb), S('magic', 'f2p', I.staffFire)],
	'npc:7416': [S('melee', 'f2p', I.rscim), S('ranged', 'f2p', I.mapleSb), S('magic', 'f2p', I.staffFire)],
	cerberus: [
		S('melee', 'max', [I.scythe, I.emberlight], { kit: ['inq'], head: ON_TASK, legs: I.torvaLegs }),
		S('melee', 'mid', [I.soulreaper, I.inqMace], { kit: ['max'], head: ON_TASK, shield: [I.avernic, I.spectral] }),
		S('melee', 'low', [I.arclight, I.rapier, I.fang], { kit: ['just'], head: ON_TASK }),
	],
	// The Great Olm: the head with a bow or crossbow, the left claw in melee, the right claw in magic.
	olm: [
		S('ranged', 'max', I.tbow),
		S('ranged', 'mid', [I.dhcb, I.blowpipe], { kit: ['arma'], shield: I.buckler }),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'] }),
		S('melee', 'max', I.scythe),
		S('melee', 'mid', [I.dhl, I.rapier, I.macuahuitl]),
		S('magic', 'max', I.shadow),
		S('magic', 'mid', [I.sang, I.swamp]),
	],
	'npc:2054': [
		S('ranged', 'max', [I.webweaver, I.tbow], { set: { ...KIT.ranged.wildy, shield: 0 } }),
		S('ranged', 'mid', I.bowfa, { set: { ...KIT.ranged.wildy, shield: 0 }, kit: ['crystal'] }),
		S('ranged', 'low', I.blowpipe, { set: { ...KIT.ranged.wildy, body: I.blackBody } }),
	],
	'npc:6619': [
		S('ranged', 'max', [I.webweaver, I.tbow], { set: { ...KIT.ranged.wildy, shield: 0 } }),
		S('ranged', 'mid', [I.bowfa, I.scorching], { set: { ...KIT.ranged.wildy, shield: 0 }, kit: ['crystal'] }),
		S('ranged', 'low', I.msbi, { set: { ...KIT.ranged.wildy, body: I.blackBody } }),
	],
	// Commander Zilyana: the magic table (imbued Saradomin cape).
	'npc:2205': [
		S('magic', 'max', I.shadow, { cape: I.saraCape }),
		S('magic', 'mid', I.shadow, {
			cape: I.saraCape,
			kit: ['max'],
			head: I.virtusMask,
			body: I.virtusTop,
			legs: I.virtusBottom,
		}),
	],
	// Corporeal Beast: stab, in ranged armour (its magic).
	'npc:319': [
		S('melee', 'max', I.fang, { body: I.masoriBody, legs: I.masoriLegs }),
		S('melee', 'mid', [I.fang, I.hasta], { kit: ['max'], body: I.karilTop, legs: I.karilSkirt, head: I.faceguard }),
		S('melee', 'low', I.fang, { body: I.bmBody, legs: I.bmLegs, head: I.nezzy }),
	],
	// The Corrupted Gauntlet: perfected corrupted armour; the Gauntlet: perfected crystal.
	hunllef: GAUNTLET(
		{ head: I.corruptedHelm, body: I.corruptedBody, legs: I.corruptedLegs },
		I.corruptedBow,
		I.corruptedStaff,
		I.corruptedHalberd,
	),
	'npc:9021': GAUNTLET(
		{ head: I.crystalHelmP, body: I.crystalBodyP, legs: I.crystalLegsP },
		I.crystalBowP,
		I.crystalStaffP,
		I.crystalHalberdP,
	),
	'npc:6618': [
		S('magic', 'max', I.accursed, { set: KIT.magic.wildy }),
		S('magic', 'mid', [I.sang, I.swamp, I.seas], { set: KIT.magic.wildy, kit: ['mystic'] }),
	],
	'npc:7806': [
		S('magic', 'max', I.shadow),
		S('magic', 'mid', [I.sang, I.swamp]),
		S('magic', 'low', [I.seas, I.warped]),
	],
	// Dagannoth Kings: Supreme in melee, Prime in ranged, Rex in magic.
	'npc:2265': [
		S('melee', 'max', I.scythe, { shield: I.spectral }),
		S('melee', 'mid', [I.fang, I.tentacle]),
		S('melee', 'low', I.whip, { kit: ['just'] }),
	],
	'npc:2266': [
		S('ranged', 'max', [I.tbow, I.bowfa]),
		S('ranged', 'mid', I.blowpipe),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'] }),
	],
	'npc:2267': [
		S('magic', 'max', I.sang, { kit: ['max'], body: I.justBody, legs: I.justLegs, head: I.justHelm }),
		S('magic', 'mid', [I.swamp, I.seas], { body: I.bandosBody, legs: I.bandosLegs }),
	],
	// Doom of Mokhaiotl: the twisted bow in masori or elite void.
	doom: [
		S('ranged', 'max', I.tbow),
		S('ranged', 'max', I.tbow, { kit: ['void'] }),
		S('ranged', 'mid', I.scorching, { head: I.masoriHelm }),
	],
	duke: [
		S('melee', 'max', I.scythe, { kit: ['oath'] }),
		S('melee', 'mid', [I.emberlight, I.soulreaper], { kit: ['max'] }),
		S('melee', 'mid', [I.saeldor]),
		S('melee', 'low', [I.arclight, I.whip], { kit: ['void'] }),
	],
	// Fortis Colosseum and Sol Heredit: the melee, ranged and magic columns of its table.
	colosseum: [
		S('melee', 'max', I.scythe),
		S('melee', 'mid', [I.soulreaper, I.saeldor], { kit: ['max', 'oath'] }),
		S('melee', 'low', I.tentacle, { kit: ['mid'] }),
		S('ranged', 'max', I.tbow),
		S('ranged', 'mid', [I.bowfa, I.blowpipe], { kit: ['crystal'] }),
		S('magic', 'max', I.shadow),
	],
	sol: [
		S('melee', 'max', I.scythe),
		S('melee', 'mid', [I.soulreaper, I.saeldor], { kit: ['max', 'oath'] }),
		S('melee', 'low', I.tentacle, { kit: ['mid'] }),
	],
	graardor: [
		S('melee', 'max', I.fang, { shield: [I.rondache, I.elysian], neck: I.bloodFury, ring: I.lightbearer }),
		S('melee', 'mid', [I.inqMace, I.rapier, I.saeldor], { kit: ['just'], shield: I.dfs }),
		S('melee', 'low', [I.tentacle, I.hasta], { shield: I.avernic }),
	],
	'npc:5779': [
		S('ranged', 'max', I.tbow, { head: [I.masoriHelm, I.slayerHelm] }),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'] }),
		S('ranged', 'mid', I.zcb, { kit: ['void'], shield: I.buckler }),
	],
	'npc:7888': [
		S('melee', 'max', I.scythe, { head: I.slayerHelm }),
		S('melee', 'mid', I.soulreaper, { kit: ['max'], head: I.slayerHelm }),
		S('melee', 'low', [I.tentacle, I.fang, I.whip], { head: I.slayerHelm }),
		// The ranged switch table: for Dawn (phases 1 and 3), who melee cannot reach.
		S('ranged', 'max', I.blowpipe, { head: I.slayerHelm }),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'], head: I.slayerHelm }),
	],
	// Hespori: no gear table (a farming boss); melee as players bring to it.
	'npc:8583': [S('melee', 'mid', [I.whip, I.tentacle]), S('melee', 'max', I.scythe)],
	hueycoatl: [
		S('melee', 'max', [I.scythe, I.dhl], { kit: ['inq'] }),
		S('melee', 'mid', [I.inqMace, I.soulreaper], { kit: ['max'], head: I.faceguard }),
		S('melee', 'low', I.macuahuitl, { kit: ['bm'] }),
	],
	'npc:3129': [
		S('ranged', 'max', [I.scorching, I.tbow]),
		S('ranged', 'mid', I.tbow, { kit: ['arma'] }),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'] }),
	],
	'kalphite-queen': [
		S('melee', 'max', [I.inqMace, I.scythe, I.soulreaper], { kit: ['inq'] }),
		S('melee', 'mid', I.inqMace),
		S('ranged', 'max', [I.blowpipe, I.tbow]),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'] }),
		S('magic', 'max', I.shadow, { shield: I.elysian }),
		S('magic', 'mid', I.sang),
	],
	// King Black Dragon: a lance or fang with a dragonfire shield, or a bow, or a crossbow behind a dragonfire ward.
	'npc:239': [
		S('melee', 'max', [I.dhl, I.fang], { shield: [I.avernic, I.dfs] }),
		S('melee', 'mid', [I.rapier, I.hasta], { kit: ['low'], body: I.torso, ...DRAGON_MELEE }),
		S('ranged', 'max', [I.tbow, I.bowfa], { head: I.saraCoif }),
		S('ranged', 'mid', [I.dhcb, I.acb, I.dcb], {
			kit: ['low'],
			body: I.blackBody,
			legs: I.blackChaps,
			...DRAGON_RANGED,
		}),
	],
	'npc:494': [
		S('magic', 'max', I.shadow, { head: I.slayerHelm }),
		S('magic', 'mid', [I.sang, I.swamp], { head: I.slayerHelm }),
		S('magic', 'low', [I.swamp, I.seas], { head: I.slayerHelm }),
	],
	// Kree'arra: the magic table (imbued Zamorak cape).
	'kree-arra': [
		S('magic', 'max', I.shadow, { cape: I.zammyCape, head: [I.ancHat, I.slayerHelm] }),
		S('magic', 'mid', I.shadow, {
			cape: I.zammyCape,
			kit: ['max'],
			head: I.virtusMask,
			body: I.virtusTop,
			legs: I.virtusBottom,
		}),
	],
	leviathan: [
		S('ranged', 'max', I.zcb),
		S('ranged', 'mid', [I.acb, I.dcb], { kit: ['void'], shield: I.buckler }),
		S('ranged', 'mid', I.tbow, { kit: ['max'] }),
		S('ranged', 'low', I.bowfa, { kit: ['crystal'] }),
		S('magic', 'max', I.shadow),
	],
	'npc:8633': [
		S('magic', 'max', I.shadow),
		S('magic', 'mid', [I.sang, I.swamp]),
		S('magic', 'low', I.swamp, { kit: ['low'] }),
	],
	// Moons of Peril: the shared armour table with each moon's weapons.
	'npc:13011': [
		S('melee', 'max', [I.scythe, I.soulreaper]),
		S('melee', 'mid', [I.rapier, I.saeldor, I.inqMace], { kit: ['max', 'just'] }),
		S('melee', 'low', [I.macuahuitl, I.tentacle], { kit: ['mid'] }),
	],
	'npc:9425': [
		S('melee', 'max', I.scythe, { kit: ['inq'] }),
		S('melee', 'mid', [I.inqMace, I.soulreaper], { kit: ['max'] }),
		S('melee', 'low', [I.bludgeon, I.macuahuitl, I.hasta]),
		S('magic', 'max', I.shadow, { shield: I.tomeFire }),
		S('magic', 'mid', I.sang),
		S('magic', 'low', I.swamp),
	],
	phosani: [
		S('melee', 'max', [I.scythe, I.inqMace], { kit: ['inq'] }),
		S('melee', 'mid', I.soulreaper, { kit: ['max'] }),
		S('melee', 'low', [I.bludgeon, I.macuahuitl]),
		S('magic', 'max', I.shadow, { shield: I.tomeFire }),
		S('magic', 'mid', [I.sang, I.swamp]),
	],
	'npc:12077': [
		S('magic', 'max', I.shadow),
		S('magic', 'mid', I.sang),
		S('magic', 'low', [I.swamp, I.seas]),
		S('ranged', 'max', I.tbow),
		S('ranged', 'mid', [I.bowfa, I.blowpipe], { kit: ['crystal'] }),
		S('ranged', 'low', [I.zcb, I.acb], { kit: ['low'], shield: I.buckler }),
		S('melee', 'max', I.scythe, { kit: ['oath'] }),
		S('melee', 'mid', [I.inqMace, I.soulreaper], { kit: ['max'] }),
	],
	'npc:12596': [
		S('melee', 'max', I.scythe, { kit: ['inq'] }),
		S('melee', 'mid', [I.inqMace, I.soulreaper], { kit: ['max'] }),
		S('melee', 'low', [I.macuahuitl, I.tentacle, I.whip, I.dscim], { kit: ['bm'], neck: I.fury }),
		S('ranged', 'max', [I.blowpipe, I.bowfa], { kit: ['max'] }),
		S('ranged', 'low', [I.blowpipe, I.dcb, I.rcb, I.msbi], { kit: ['huey'] }),
	],
	// Sarachnis: the low-level melee table.
	sarachnis: [
		S('melee', 'low', I.macuahuitl, { kit: ['bm'], neck: I.fury }),
		S('melee', 'low', [I.hasta, I.cudgel, I.tentacle], { body: I.karilTop, legs: I.karilSkirt, neck: I.fury }),
	],
	'npc:6615': [
		S('magic', 'max', I.accursed, { set: KIT.magic.wildy }),
		S('magic', 'mid', [I.sang, I.swamp, I.seas], { set: KIT.magic.wildy, kit: ['mystic'] }),
	],
	// Scurrius: the mid-level melee table (void).
	scurrius: [
		S('melee', 'low', [I.boneMace, I.tentacle, I.whip], { kit: ['void'] }),
		S('melee', 'low', [I.cudgel, I.dscim, I.rscim], { body: I.torso, neck: I.fury }),
	],
	'npc:14860': [
		S('melee', 'max', [I.scythe, I.soulreaper], { head: [I.blackMask, I.slayerHelm] }),
		S('melee', 'mid', [I.rapier, I.fang, I.saeldor], { head: [I.blackMask, I.slayerHelm] }),
		S('melee', 'low', [I.tentacle, I.hasta, I.whip], { head: [I.blackMask, I.slayerHelm] }),
	],
	'npc:7286': [
		S('melee', 'max', I.emberlight, { kit: ['oath'] }),
		S('melee', 'mid', I.arclight, { kit: ['max'] }),
		S('melee', 'low', I.arclight, { kit: ['mid'] }),
	],
	// Spindel and Venenatis: the wilderness melee (chainmaces) and ranged tables.
	'npc:11998': [
		S('melee', 'max', I.ursine, { set: KIT.melee.wildy }),
		S('melee', 'mid', [I.inqMace, I.soulreaper, I.hasta], { set: KIT.melee.wildy }),
		S('ranged', 'max', I.webweaver, { set: { ...KIT.ranged.wildy, shield: 0 } }),
		S('ranged', 'mid', [I.zcb, I.acb, I.dcb], { set: KIT.ranged.wildy }),
	],
	venenatis: [
		S('melee', 'max', I.ursine, { set: KIT.melee.wildy }),
		S('melee', 'mid', [I.inqMace, I.soulreaper, I.hasta], { set: KIT.melee.wildy }),
		S('ranged', 'max', I.webweaver, { set: { ...KIT.ranged.wildy, shield: 0 } }),
		S('ranged', 'mid', [I.zcb, I.acb, I.dcb], { set: KIT.ranged.wildy }),
	],
	'npc:499': [
		S('magic', 'max', I.shadow, { head: I.slayerHelm, kit: ['mid'], body: I.virtusTop }),
		S('magic', 'mid', I.sang, { head: I.slayerHelm }),
		S('magic', 'low', I.swamp, { head: I.slayerHelm }),
	],
	// Theatre of Blood (Verzik): the melee table, elite void for learners.
	verzik: [
		S('melee', 'max', I.scythe),
		S('melee', 'mid', [I.soulreaper, I.saeldor], { kit: ['max'] }),
		S('melee', 'mid', [I.tentacle, I.fang]),
		S('melee', 'low', [I.saeldor, I.fang, I.tentacle], { kit: ['max', 'void'] }),
	],
	// Tombs of Amascut (the Wardens, phases 3 and 4).
	wardens: [
		S('magic', 'max', I.shadow),
		S('ranged', 'max', I.tbow),
		S('ranged', 'mid', [I.zcb], { kit: ['max'] }),
		S('ranged', 'mid', I.bowfa, { kit: ['crystal'] }),
		S('ranged', 'low', [I.acb, I.dcb], { shield: I.buckler }),
	],
	// TzTok-Jad (and the TzHaar-Ket-Rak challenges).
	jad: [
		S('ranged', 'max', I.tbow),
		S('ranged', 'mid', [I.blowpipe, I.bowfa], { kit: ['crystal'] }),
		S('ranged', 'mid', I.zcb, { kit: ['huey'], shield: I.buckler }),
		S('ranged', 'low', [I.dcb, I.rcb], { kit: ['karil'] }),
	],
	// TzKal-Zuk: the Inferno's ranged columns (justiciar faceguard, ring of suffering).
	zuk: [
		S('ranged', 'max', [I.tbow, I.blowpipe], { head: I.justHelm, ring: I.suffering }),
		S('ranged', 'mid', [I.bowfa, I.blowpipe], { kit: ['crystal'], ring: [I.suffering, I.lightbearer] }),
	],
	vardorvis: [
		S('melee', 'max', [I.soulreaper, I.scythe], { kit: ['oath'], shield: [I.rondache, I.avernic] }),
		S('melee', 'mid', [I.saeldor], { kit: ['max'] }),
		S('melee', 'low', [I.tentacle, I.whip]),
	],
	// Vet'ion and Calvar'ion: the wilderness melee table with a salve amulet.
	'npc:6611': [
		S('melee', 'max', I.ursine, { set: KIT.melee.wildy, neck: I.salveE }),
		S('melee', 'mid', [I.soulreaper, I.inqMace, I.hasta], { set: KIT.melee.wildy, neck: I.salveE }),
	],
	'npc:11993': [
		S('melee', 'max', I.ursine, { set: KIT.melee.wildy, neck: I.salveE }),
		S('melee', 'mid', [I.soulreaper, I.inqMace, I.hasta], { set: KIT.melee.wildy, neck: I.salveE }),
	],
	// Vorkath: a crossbow behind a dragonfire ward, the blowpipe, or a lance with a salve amulet.
	vorkath: [
		S('ranged', 'max', I.dhcb, { neck: I.salveEI, shield: [I.buckler, I.dfw] }),
		S('ranged', 'max', I.dhcb, { kit: ['void'], neck: I.salveEI, shield: I.dfw }),
		S('ranged', 'mid', I.blowpipe, { neck: I.salveEI }),
		S('ranged', 'low', [I.acb, I.dcb], { kit: ['karil'], neck: I.salveEI, shield: [I.dfw, I.antiDragon] }),
		S('melee', 'max', I.dhl, { neck: I.salveE, shield: I.avernic }),
		S('melee', 'mid', [I.fang, I.rapier], { neck: I.salveE, ...DRAGON_MELEE }),
	],
	whisperer: [
		S('magic', 'max', I.shadow, { shield: [I.elidinisF] }),
		S('magic', 'mid', I.sang),
		S('magic', 'low', I.sang, { kit: ['low'] }),
	],
	yama: [
		S('melee', 'max', I.emberlight, { kit: ['max'] }),
		S('melee', 'max', [I.emberlight, I.scythe], { kit: ['oath'] }),
		S('melee', 'mid', I.arclight, { kit: ['mid'] }),
		S('magic', 'max', I.shadow),
	],
	zulrah: [
		S('magic', 'max', I.shadow, { head: [I.ancHat, I.slayerHelm], shield: I.tomeFire }),
		S('magic', 'mid', I.sang),
		S('magic', 'low', I.swamp),
		S('ranged', 'max', [I.tbow, I.blowpipe]),
		S('ranged', 'mid', [I.bowfa], { kit: ['crystal'] }),
		S('ranged', 'low', [I.rcb, I.msbi], { kit: ['karil'], shield: I.odium }),
	],
	// Galvek: no gear table (a quest fight); a dragonfire ward with the dragon hunter crossbow, or a trident.
	'npc:8095': [S('ranged', 'mid', I.dhcb, { shield: I.dfw }), S('magic', 'mid', I.swamp)],
	// Fragment of Seren: the quest guide's list (mage robes and the trident of the swamp).
	'npc:8917': [S('magic', 'low', I.swamp), S('magic', 'low', I.swamp, { kit: ['mystic'] })],
};

// The setup's kit: the tier's (one of a list), the named sets laid over it, then the setup's own slots.
const kitOf = (setup, rand) => {
	const base = setup.set || KIT[setup.style][setup.tier];
	let k = Array.isArray(base) ? base[Math.floor(rand() * base.length)] : base;
	for (const name of setup.kit || []) k = { ...k, ...KIT[setup.style][name] };
	const own = Object.fromEntries(
		GEAR_SLOTS.filter(s => s !== 'weapon' && setup[s] !== undefined).map(s => [s, setup[s]]),
	);
	return { ...k, ...own };
};
const one = (v, rand) => (Array.isArray(v) ? v[Math.floor(rand() * v.length)] : v);

// The fight profile of a weapon and the ammo it fires (the shape of PROFILE in scenes.js).
export const profileFor = (weapon, ammo) => {
	const w = WEAPONS[weapon];
	const shot = w.shot || (ammo ? AMMO_SHOT[ammo] : null);
	return {
		weapon,
		seq: w.seq,
		speed: w.speed,
		hit: w.hit,
		land: w.land,
		...(shot ? { shot } : {}),
		...(w.sweep ? { sweep: true } : {}),
	};
};

// One whole setup drawn from a slot's table: { style, tier, slots, profile }. `rand` () => [0, 1).
export const drawGear = (slot, rand = Math.random) => {
	const list = BOSS_GEAR[slot];
	if (!list) return null;
	const setup = list[Math.floor(rand() * list.length)];
	const weapon = one(setup.weapon, rand);
	const w = WEAPONS[weapon];
	const kit = kitOf(setup, rand);
	const slots = {};
	for (const s of GEAR_SLOTS) slots[s] = s === 'weapon' ? weapon : one(kit[s] ?? 0, rand) || 0;
	if (w.ammo) slots.ammo = one(w.ammo, rand);
	else if (w.style === 'ranged' && setup.set?.ammo === undefined) slots.ammo = slots.ammo || I.rada4;
	if (w.two) slots.shield = 0;
	return { style: w.style, tier: setup.tier, slots, profile: profileFor(weapon, slots.ammo) };
};

// Per page load: each boss card showing draws its setup once (Math.random, not the visit's seed, so a reload deals
// again), and every later build of the same showing (preload, the posted scene, the card's timing) gets the same one.
let gearRand = Math.random;
const drawn = new Map();
// Tests: a seeded draw (clears what was drawn); no argument = Math.random again.
export const setGearRandom = fn => {
	gearRand = fn || Math.random;
	drawn.clear();
};
// The outfit `o` dressed for the boss in `slot` (its look and the rest kept), or null when the slot has no table.
// `key`: the showing (card, seed, showing), so one showing keeps one setup. A bareheaded player stays bareheaded.
export const bossGear = (o, slot, key) => {
	if (!slot || !BOSS_GEAR[slot]) return null;
	const k = `${slot}|${key}`;
	if (!drawn.has(k)) drawn.set(k, drawGear(slot, gearRand));
	const g = drawn.get(k);
	return {
		...o,
		style: g.style,
		tier: g.tier,
		profile: g.profile,
		slots: { ...g.slots, ...(o?.slots && !o.slots.head ? { head: 0 } : {}) },
	};
};
