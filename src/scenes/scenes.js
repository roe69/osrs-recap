// Recap's 3D scenes: one small play per slide, sent to the sim's stage embed as sim:scene (sim/docs/embed.md
// "Scenes"). Pure data, no React. Every id is the game cache's (names from RuneLite's gameval tables); the sim's
// own fight data was the source where it already plays the same thing (spells, special attacks).

import { attackTicks, dodgePath, kitePath } from './dodge.js';
import { DRAKAN_MIDDLES, DRAKAN_OPENINGS } from './drakan.js';
import { MOVERS, inReach, inside } from './travel.js';
import { cerberusFight } from './mech/cerberus.js';
import { vorkathFight } from './mech/vorkath.js';
import { scurriusFight } from './mech/scurrius.js';
import { gryphonFight } from './mech/gryphon.js';
import { colosseumFight } from './mech/colosseum.js';
import { ocellusFight } from './mech/ocellus.js';
import { sarachnisFight } from './mech/sarachnis.js';
import { krakenFight } from './mech/kraken.js';
import { smokeDevilFight } from './mech/smoke-devil.js';
import { skotizoFight } from './mech/skotizo.js';
import { hesporiFight } from './mech/hespori.js';
import { araxxorFight } from './mech/araxxor.js';
import { yamaFight } from './mech/yama.js';
import { grotesqueGuardiansFight } from './mech/grotesque-guardians.js';
import { doomFight } from './mech/doom.js';
import { kalphiteQueenFight } from './mech/kalphite-queen.js';
import { hydraFight } from './mech/hydra.js';
import { giantMoleFight } from './mech/giant-mole.js';
import { phantomMuspahFight } from './mech/phantom-muspah.js';
import { graardorFight } from './mech/graardor.js';
import { krilFight } from './mech/kril.js';
import { zilyanaFight } from './mech/zilyana.js';
import { kreeArraFight } from './mech/kree-arra.js';
import { jadFight } from './mech/jad.js';
import { dagannothKingsFight } from './mech/dagannoth-kings.js';
import { callistoFight } from './mech/callisto.js';
import { venenatisFight } from './mech/venenatis.js';
import { vetionFight } from './mech/vetion.js';
import { kbdFight } from './mech/kbd.js';
import { chaosElementalFight } from './mech/chaosElemental.js';
import { chaosFanaticFight } from './mech/chaosFanatic.js';
import { archaeologistFight } from './mech/archaeologist.js';
import { oborFight } from './mech/obor.js';
import { bryophytaFight } from './mech/bryophyta.js';
import { scorpiaFight } from './mech/scorpia.js';
import { mimicFight } from './mech/mimic.js';
import { corpFight } from './mech/corp.js';
import { nexFight } from './mech/nex.js';
import { nightmareFight } from './mech/nightmare.js';
import { dukeFight } from './mech/duke.js';
import { vardorvisFight } from './mech/vardorvis.js';
import { amoxliatlFight } from './mech/amoxliatl.js';
import { royalTitansFight } from './mech/royal-titans.js';
import { olmFight } from './mech/olm.js';
import { zulrahFight } from './mech/zulrah.js';
import { verzikFight } from './mech/verzik.js';
import { zukFight } from './mech/zuk.js';
import { moonsFight } from './mech/moons.js';
import { wardensFight } from './mech/wardens.js';
import { leviathanFight } from './mech/leviathan.js';
import { hueycoatlFight } from './mech/hueycoatl.js';
import { sireFight } from './mech/sire.js';
import { maggotKingFight } from './mech/maggot-king.js';
import { balanceFight } from './mech/balance.js';
import { serenFight } from './mech/seren.js';
import { galvekFight } from './mech/galvek.js';
import { barrowsFight } from './mech/barrows.js';
import { bossGear } from './mech/_gear.js';

const DEATH = 836; // human_death
const CHEER = 862; // emote_cheer
const SIT_TEA = 10084; // forestry_sitting_tea_loop
const FLETCH = 1248; // human_fletching
const CHOP = 867; // human_woodcutting_rune_axe
const HARPOON = 7401; // human_harpoon_dragon
const SMITH = 8911; // human_smithing_imcando_hammer
const FIREMAKE = 733; // human_createfire
const FEED = 832; // human_pickuptable: a log fed to Wintertodt's brazier (replays/community/minigames/OSRS-Wintertodt-3254-rev233, 93 feeds), a fish loaded into Tempoross' ammunition crate
const BRUMA_CHOP = 2846; // human_woodcutting_dragon_axe: the recorder's chop at Wintertodt's bruma roots
const MINE = 624; // human_mining_rune_pickaxe
const COOK = 896; // human_cooking
const BOW = 426; // human_bow
const SLASH = 390; // human_sword_slash
// Player emotes (emote_* human seqs from the cache). emotes and fireworks only on an empty
// stage (crowds, the thank you, watchers, skilling celebrations), never on a card with a boss up.
const EMOTE = {
	yes: 855,
	no: 856,
	think: 857,
	bow: 858,
	laugh: 861,
	cheer: CHEER,
	wave: 863,
	beckon: 864,
	clap: 865,
	blowKiss: 1374,
	jumpForJoy: 2109,
	shrug: 2113,
	flex: 8917,
	// The rest of the game's emote tab (gameval AnimationID EMOTE_* / HUMAN_EMOTE_*, the one-shot seqs, not *_LOOP).
	angry: 859,
	cry: 860,
	dance: 866,
	runOnSpot: 868,
	starJumps: 870,
	pushUps: 872,
	sitUps: 874,
	glassWall: 1128,
	lean: 1129,
	climbRope: 1130,
	glassBox: 1131,
	zombieWalk: 3544,
	panic: 2105,
	jig: 2106,
	spin: 2107,
	headbang: 2108,
	yaBoo: 2110,
	yawn: 2111,
	salute: 2112,
	slapHead: 4275,
	idea: 4276,
	stamp: 4278,
	flap: 4280,
	airGuitar: 4751,
	explore: 8541,
	party: 10031,
	crabDance: 10051,
	trick: 10503,
	varlamoreSalute: 10796,
};
// players use every emote the game has (crab dance and all), not a handful.
const ALL_EMOTES = Object.values(EMOTE);
const CRAB_DANCE_LOOP = 10052; // human_emote_crabdance_loop (framemap 0, as stand 808)
// Spotanims.
const FIREWORKS = 1388; // levelup_99_anim
// Npcs, locs, sprites.
const DUMMY = 2668; // poh_combat_dummy_npc: an unseen mark for watchers to face
const FIRE = 26185; // fire
// The death gravestones: the game's two "Grave" npcs (9856 gravestone_default, 9857) and graveyard "Gravestone" locs
// (a loc cannot fade: it shows with its tick). `rot` turns a loc to face the viewer. Names checked against the cache.
const GRAVES = [
	{ npc: 9856 },
	{ npc: 9857 },
	{ loc: 28723, rot: 0 },
	{ loc: 35914, rot: 0 },
	{ loc: 31716, rot: 0 },
	{ loc: 14765, rot: 0 },
	{ loc: 12125, rot: 0 },
];
// The skilling props, each the map's own loc at its own place (SKILL_PLACES).
const WILLOW = 10829; // Willow tree (Draynor Village)
// Iron rocks (Varrock east mine): each mined out is `Rocks`, the same model with no ore.
const SPENT_ROCK = { 11364: 11390, 11365: 11391 };
const READY = 808; // human_ready: the stand, played to end a looping skilling seq
const RANGE = 114; // cooksquestrange (Lumbridge Castle kitchen)
const ANVIL = 2097; // anvil (Varrock west smithy)
const FISH_SPOT = 1520; // 0_44_53_memberfish (Catherby's net / harpoon spot)
// Items.
const ITEM = {
	knife: 946,
	dragonAxe: 6739,
	logs: 1511,
	staff: 4675, // Staff of Zaros (the ancient staff)
	runeAxe: 1359,
	runePickaxe: 1275,
	harpoon: 21028, // dragon harpoon (wieldable, so it is drawn)
	hammer: 25644, // imcando hammer (wieldable)
};

// Scenery under and round a scene (the sim's scene ground + decor): a patch of real floor copied from the game map
// (from = its SW tile, x / y / plane), drawn at the scene's scale and fading into the stage, and a few locs behind
// the actors, mostly to their right (the page's title sits top left, its numbers bottom left). `at` is the scene
// tile the patch centres on.
const SCENERY = {
	// The Great Olm's chamber floor (Chambers of Xeric, with its rubble), crystals behind.
	olm: {
		ground: { from: [3227, 5732, 0], size: [12, 13], at: [0, -1], fade: 4 },
		decor: [
			{ loc: 30018, at: [4, -4] }, // Crystal
			{ loc: 30027, at: [-1, -6], rotation: 1 },
		],
	},
	// Grass and a dirt path west of Lumbridge Castle, trees behind.
	meadow: {
		ground: { from: [3201, 3227, 0], size: [16, 12], at: [0, -1], fade: 4 },
		decor: [
			{ loc: 10820, at: [4, -5] }, // Oak tree
			{ loc: 1276, at: [-2, -7] }, // Tree
			{ loc: 1124, at: [5, -2] }, // Bush
		],
	},
	// Varrock Square's paving east of the fountain, a market stall and a torch behind the crowd.
	town: {
		ground: { from: [3215, 3420, 0], size: [14, 14], at: [0, -1], fade: 4 },
		decor: [
			{ loc: 2307, at: [4, -5] }, // Market stall
			{ loc: 724, at: [-1, -6] }, // Standing torch
		],
	},
};
// A scene that brings its own ground (a real place, skilling) or a rotation of them keeps it.
// `wide`: the ground twice as wide and deep (extra depth behind the actors, never in front) with a soft rim, so an even-lit card (the
// community card) shows paving or grass to every edge of the frame and no pool of light on a small patch.
const widen = g => ({
	...g,
	from: [g.from[0] - Math.floor(g.size[0] / 2), g.from[1], g.from[2]],
	size: [g.size[0] * 2, g.size[1] * 2],
	fade: 6,
});
const dress = (scene, place, wide = false) => {
	if (!scene || scene.ground || scene.rotate || !SCENERY[place]) return scene;
	const set = SCENERY[place];
	return { ...scene, ...set, ...(wide ? { ground: widen(set.ground) } : {}) };
};

// Combat gear is only ever a whole LOADOUT (random gear yes, but a setup a player really brings to
// that content - never pieces of two tiers, never a set with a weapon of another style or tier). Ids in SLOTS order,
// 0 = empty: a two-handed weapon (scythe, bows, blowpipe, shadow) has no shield; ids by name and worn slot in the cache
// obj dump. `style` is what the weapon does (a rune set holding a rune crossbow is ranged). Tiers: f2p (free-to-play
// bosses only), low (budget), mid, high (max).
const SLOTS = ['head', 'cape', 'neck', 'body', 'legs', 'hands', 'feet', 'weapon', 'shield'];
const TIERS = ['f2p', 'low', 'mid', 'high'];
const LOADOUTS = {
	// Free-to-play: rune, green d'hide and maple shortbow, blue wizard robes and staff of fire.
	'melee.f2p': { style: 'melee', tier: 'f2p', ids: [1163, 1007, 1725, 1127, 1079, 1059, 1061, 1333, 1201] },
	'ranged.f2p': { style: 'ranged', tier: 'f2p', ids: [1169, 1007, 1731, 1135, 1099, 1065, 1061, 853, 0] },
	'magic.f2p': { style: 'magic', tier: 'f2p', ids: [579, 1007, 1727, 577, 1011, 1059, 1061, 1387, 0] },
	// Budget: rune or dragon melee (each with its rune crossbow switch), black d'hide, mystic.
	'melee.low': { style: 'melee', tier: 'low', ids: [1163, 1007, 1725, 1127, 1079, 1059, 4131, 1333, 1201] },
	'melee.low.rcb': { style: 'ranged', tier: 'low', ids: [1163, 1007, 1725, 1127, 1079, 1059, 4131, 9185, 1201] },
	'melee.low.dragon': { style: 'melee', tier: 'low', ids: [1149, 6568, 1712, 1127, 4087, 7458, 11840, 4587, 8850] },
	'melee.low.dragon.rcb': {
		style: 'ranged',
		tier: 'low',
		ids: [1149, 6568, 1712, 1127, 4087, 7458, 11840, 9185, 8850],
	},
	'ranged.low': { style: 'ranged', tier: 'low', ids: [1169, 10499, 1731, 2503, 2497, 2491, 6328, 861, 0] },
	'magic.low': { style: 'magic', tier: 'low', ids: [4089, 2412, 1727, 4091, 4093, 4095, 4097, ITEM.staff, 3842] },
	// Mid: bandos and whip (blowpipe switch), fighter torso and tentacle, armadyl or blessed d'hide with a crossbow,
	// elite void (ranger or mage helm), ahrim's and the trident.
	'melee.mid': { style: 'melee', tier: 'mid', ids: [10828, 6570, 6585, 11832, 11834, 7462, 11836, 4151, 12954] },
	'melee.mid.bp': { style: 'ranged', tier: 'mid', ids: [10828, 6570, 6585, 11832, 11834, 7462, 11836, 12926, 0] },
	'melee.mid.tent': { style: 'melee', tier: 'mid', ids: [10828, 6570, 6585, 10551, 21304, 7462, 11840, 12006, 12954] },
	'ranged.mid': { style: 'ranged', tier: 'mid', ids: [11826, 10499, 6585, 11828, 11830, 7462, 2577, 11785, 21000] },
	'ranged.mid.blessed': {
		style: 'ranged',
		tier: 'mid',
		ids: [10390, 10499, 6585, 10386, 10388, 10384, 19933, 21012, 21000],
	},
	'ranged.mid.void': { style: 'ranged', tier: 'mid', ids: [11664, 10499, 6585, 13072, 13073, 8842, 2577, 12926, 0] },
	'magic.mid.void': { style: 'magic', tier: 'mid', ids: [11663, 21791, 12002, 13072, 13073, 8842, 2577, 12899, 6889] },
	'magic.mid': { style: 'magic', tier: 'mid', ids: [4708, 21791, 12002, 4712, 4714, 7462, 6920, 12899, 6889] },
	// Max: torva and scythe, inquisitor's and mace, justiciar and rapier, masori and twisted bow, crystal and bow of
	// faerdhinen, ancestral with Tumeken's shadow, the sanguinesti staff and ward, or the kodai wand and book.
	'melee.high': { style: 'melee', tier: 'high', ids: [26382, 21295, 19553, 26384, 26386, 22981, 13239, 22325, 0] },
	'melee.high.inq': {
		style: 'melee',
		tier: 'high',
		ids: [24419, 21295, 19553, 24420, 24421, 22981, 13239, 24417, 22322],
	},
	'melee.high.just': {
		style: 'melee',
		tier: 'high',
		ids: [22326, 13280, 19553, 22327, 22328, 22981, 13239, 22324, 22322],
	},
	'ranged.high': { style: 'ranged', tier: 'high', ids: [27235, 22109, 19547, 27238, 27241, 26235, 13237, 20997, 0] },
	'ranged.high.crystal': {
		style: 'ranged',
		tier: 'high',
		ids: [23971, 22109, 19547, 23975, 23979, 26235, 13237, 25865, 0],
	},
	'magic.high': { style: 'magic', tier: 'high', ids: [21018, 21791, 12002, 21021, 21024, 19544, 13235, 27275, 0] },
	'magic.high.sang': {
		style: 'magic',
		tier: 'high',
		ids: [21018, 21791, 12002, 21021, 21024, 19544, 13235, 22323, 27251],
	},
	'magic.high.kodai': {
		style: 'magic',
		tier: 'high',
		ids: [21018, 21791, 12002, 21021, 21024, 19544, 13235, 21006, 6889],
	},
};
// The player's own outfit per style and tier (outfitFor): the plain `<style>.<tier>` loadouts.
const OUTFITS = Object.fromEntries(
	['melee', 'ranged', 'magic'].map(s => [s, Object.fromEntries(TIERS.map(t => [t, LOADOUTS[`${s}.${t}`].ids]))]),
);
// Gear switches at the Olm (the danger tiles: CoX), each a pair or triple of one tier's loadouts players swap between
// (the sim's olm presets for max). A switch changes only the pieces that differ, a piece a tick.
const SWITCHES = [
	['melee.low', 'melee.low.rcb'],
	['melee.low.dragon', 'melee.low.dragon.rcb'],
	['ranged.low', 'magic.low'],
	['melee.mid', 'melee.mid.bp'],
	['ranged.mid', 'magic.mid'],
	['ranged.mid.blessed', 'magic.mid'],
	['ranged.mid.void', 'magic.mid.void'],
	['ranged.high', 'magic.high', 'melee.high'],
	['ranged.high', 'magic.high.sang'],
	['ranged.high.crystal', 'magic.high.sang'],
	['melee.high.inq', 'ranged.high'],
	['ranged.high', 'magic.high.kodai'],
];
// Tier thresholds: kills of the top boss, total boss kills, and a top boss from ENDGAME_BOSSES.
export const OUTFIT_TIERS = { midTop: 25, midTotal: 100, highTop: 250, highTotal: 1000, highEndgameTop: 25 };
const tierOf = ({ topKills = 0, totalKills = 0, endgame = false }) => {
	const t = OUTFIT_TIERS;
	if (topKills >= t.highTop || totalKills >= t.highTotal || (endgame && topKills >= t.highEndgameTop)) return 'high';
	if (topKills >= t.midTop || totalKills >= t.midTotal) return 'mid';
	return 'low';
};
// { style, topKills, totalKills, endgame, bosses } -> { style, tier, slots, bosses }; unknown style = melee.
// `bosses`: stage slot -> { style, level, endgame } of that boss (the page's BOSS_MODELS), for fightGear.
export function outfitFor(stats = {}) {
	const style = OUTFITS[stats.style] ? stats.style : 'melee';
	const tier = tierOf(stats);
	return { style, tier, slots: slotsOf(style, tier), ...(stats.bosses ? { bosses: stats.bosses } : {}) };
}
// The tiers a boss is fought in: the free-to-play bosses (Obor, Bryophyta) in f2p gear only, a level 1000+ boss
// (Inferno, Colosseum, ToB, Nex, Yama...) in max gear, other end-game or level 600+ bosses in mid or max, a boss under
// level 300 in budget or mid; the rest any.
const F2P_SLOTS = new Set(['npc:7416', 'npc:8195']);
const bandOf = (slot, b) =>
	F2P_SLOTS.has(slot)
		? ['f2p', 'f2p']
		: !b
			? ['low', 'high']
			: b.level >= 1000
				? ['high', 'high']
				: b.endgame || b.level >= 600
					? ['mid', 'high']
					: b.level < 300
						? ['low', 'mid']
						: ['low', 'high'];
// Bosses whose fighter stands somewhere of its own, with the camera for it: TzKal-Zuk sits on his raised platform and
// the floor players stand on starts 5 rows out (the stage snaps a closer tile out there), so he is ranged from row 6
// in front of him under a steeper camera (sim scene `pitch`; "angled down more so we can see the
// player fighting zuk"). A stage built before that sim change keeps the slot's own pitch. `frame` takes in a row
// past his strolls, so he stands above the bottom stat panel (with no frame he was fitted onto the frame's foot).
const BOSS_STAND = {
	zuk: {
		at: [0, 6],
		style: 'ranged',
		pitch: 2000,
		frame: [
			[-3, 9],
			[3, 9],
			[0, 5],
		],
	},
};
// The tiles a ranged stroll about that tile can reach (stroll's pool: 3 across, a row in, two out).
const standArea = ([x, y]) => ({ x0: x - 3, x1: x + 3, y0: y - 1, y1: y + 2 });
const standCamera = stand => (stand ? { pitch: stand.pitch, frame: stand.frame } : {});
// Bosses only one style reaches: the Leviathan's pool keeps melee off it.
const ONE_STYLE = { leviathan: 'ranged' };
// The player dressed for the boss on stage: that boss's style, the player's tier kept inside the
// boss's band. A bareheaded player stays bareheaded.
const fightGear = (o, slot) => {
	if (!slot) return o;
	const b = o.bosses?.[slot];
	const style = BOSS_STAND[slot]?.style || ONE_STYLE[slot] || (OUTFITS[b?.style] ? b.style : o.style);
	const [lo, hi] = bandOf(slot, b).map(t => TIERS.indexOf(t));
	const tier = TIERS[Math.min(hi, Math.max(lo, TIERS.indexOf(o.tier)))];
	if (style === o.style && tier === o.tier) return o;
	return { ...o, style, tier, slots: { ...slotsOf(style, tier), ...(o.slots.head ? {} : { head: 0 }) } };
};
// The outfit's ids, slots swapped first ({ weapon: id, shield: 0 }; 0 = empty).
const wear = (outfit, swap = {}) => Object.values({ ...outfit.slots, ...swap }).filter(Boolean);

// One OUTFITS set (or LOADOUTS entry by key) as slots (SLOTS keys, 0 = empty).
const slotsOf = (style, tier) => Object.fromEntries(SLOTS.map((k, i) => [k, OUTFITS[style][tier][i]]));
const loadout = key => Object.fromEntries(SLOTS.map((k, i) => [k, LOADOUTS[key].ids[i]]));
const DEFAULT_OUTFIT = outfitFor();

// Skilling outfits (worn ids, head / body / legs / feet / hands; worn slots read from the cache) with the tool each
// skill works with (the sim draws only wieldable tools: no tinderbox, knife or hammer-less smithing). `cape`: the
// skill cape the 99 fireworks show.
const SKILL_KITS = {
	woodcutting: { wear: [10941, 10939, 10940, 10933], tool: ITEM.runeAxe, cape: 9807 }, // lumberjack
	mining: { wear: [12013, 12014, 12015, 12016], tool: ITEM.runePickaxe, cape: 9792 }, // prospector
	fishing: { wear: [13258, 13259, 13260, 13261], tool: ITEM.harpoon, cape: 9798 }, // angler
	cooking: { wear: [1949, 775], tool: 0, cape: 9801 }, // chef's hat, cooking gauntlets
	smithing: { wear: [19988, 27023, 27025, 27027, 27029], tool: ITEM.hammer, cape: 9795 }, // blacksmith's helm, smiths'
	firemaking: { wear: [20708, 20704, 20706, 20710], tool: 0, cape: 9804 }, // pyromancer
};
// What a later showing deals instead (ids by name in the cache obj dump, seqs gameval HUMAN_<skill>_<tool>): other
// outfits, and [tool, the seq that swings it] (the sim draws a seq's own hand item, so tool and seq go together).
// No capes (the 99 fireworks add the skill's own): a skill hood stands in.
const SKILL_ALTS = {
	woodcutting: {
		outfits: [
			[28173, 28169, 28171, 28175], // forestry
			[9809, 10939, 10940, 10933], // woodcutting hood, lumberjack
		],
		tools: [[1359, 867], [6739, 2846], [13241, 2117], [23673, 8324], [1357, 869]], // rune, dragon, infernal, crystal, adamant
	},
	mining: {
		outfits: [
			[25549, 25551, 25553, 25555], // golden prospector
			[9794, 12014, 12015, 12016], // mining hood, prospector
		],
		tools: [[1275, 624], [11920, 7139], [13243, 4482], [23680, 8347], [1271, 628]], // rune, dragon, infernal, crystal, adamant
	},
	fishing: {
		outfits: [
			[25592, 25594, 25596, 25598], // spirit angler
			[9800, 13259, 13260, 13261], // fishing hood, angler
			[11850, 11854, 11856, 11858, 11860], // graceful
		],
		tools: [[21028, 7401], [21031, 7402], [23762, 8336]], // dragon, infernal, crystal harpoon
	},
	cooking: {
		outfits: [
			[20205, 20208, 775], // golden chef's hat, golden apron, cooking gauntlets
			[1949, 20208],
			[9803, 775], // cooking hood
		],
	},
	smithing: {
		outfits: [
			[27023, 27025, 27027, 27029], // smiths' uniform, no helm
			[9797, 27023, 27025, 27027, 27029], // smithing hood
		],
		tools: [[25644, 8911], [0, 898]], // imcando hammer; a plain hammer (in the swing's hand, not worn)
	},
	firemaking: {
		outfits: [
			[20708, 20704, 20706, 20710, 20712], // pyromancer, warm gloves
			[20708, 20704, 20706, 20710, 20720], // pyromancer, bruma torch
			[9806, 20704, 20706, 20710, 20712], // firemaking hood
		],
	},
};
// The kit a skill is done in: the first showing's SKILL_KITS one, a later showing's (v) dealt from it and SKILL_ALTS
// (`own`: the user's player, whose outfit steps along each showing with `turn`, so a scene never repeats).
// -> { wear, tool, seq } (seq: the tool's own swing, or the skill's default when the tool keeps it).
const skillKit = (k, v, seq, own = false) => {
	const base = SKILL_KITS[k];
	const alt = SKILL_ALTS[k];
	if (!v || !alt) return { wear: base.wear, tool: base.tool, seq };
	const wear = own ? turn([base.wear, ...alt.outfits], v) : pick([base.wear, ...alt.outfits], v);
	const [tool, swing] = alt.tools ? pick(alt.tools, v) : [base.tool, seq];
	return { wear, tool, seq: swing };
};
const skillWear = (k, cape) => [
	...SKILL_KITS[k].wear,
	...(SKILL_KITS[k].tool ? [SKILL_KITS[k].tool] : []),
	...(cape ? [SKILL_KITS[k].cape] : []),
];
// Bystanders' gear: every members' loadout whole (head first), and graceful.
const CROWD = [
	...Object.values(LOADOUTS)
		.filter(l => l.tier !== 'f2p')
		.map(l => l.ids.filter(Boolean)),
	[11850, 11852, 11854, 11856, 11858, 11860], // graceful
];

// A small seeded generator (mulberry32): one page load draws the same looks on every re-render of a card.
export function seeded(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
export const shuffled = (list, rand) => {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
};
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
// The card's own draw: the page's seed and the slide id.
const randFor = (seed, id) => {
	let h = seed >>> 0;
	for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
	return seeded(h);
};
// An integer in lo..hi.
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
// A later showing's draw `v` in place of `r` that still takes one value of `r` per call, so whatever `r` draws after
// (looks, timing) comes out as on the first showing. Only for draws whose count does not depend on the values.
const mixOf = (r, v) => (v ? () => (r(), v()) : r);
// A later showing's pick from `list` that is never list[0] (the first showing's) and never the last showing's: it
// steps one along each showing from a per-load start (v.n the showing, v.k the start). Needs 3+ entries to hold.
const turn = (list, v) => list[1 + ((v.k + v.n - 1) % (list.length - 1))];
// A player's body (the sim's `look`, docs/embed.md): half are women, the skin colour from the game's palette (0..13,
// SKINS the natural tones), hair colour 0..29, a hair style and, for men, a beard or none.
const SKINS = [0, 1, 2, 3, 4, 5, 6, 7];
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
// Looks are dealt from shuffled decks, never drawn independently, so a crowd shows the whole spread: every natural skin
// 0..7 in both genders (16 cards, then a fresh shuffle), hair colours, styles and beards each from a deck of their own.
export const bodyDealer = r => {
	const decks = {};
	const draw = (key, make) => {
		const deck = decks[key] || (decks[key] = []);
		if (!deck.length) deck.push(...shuffled(make(), r));
		return deck.pop();
	};
	return () => {
		const [skin, female] = draw('body', () =>
			SKINS.flatMap(s => [
				[s, true],
				[s, false],
			]),
		);
		return {
			...(female ? { female: true } : {}),
			skin,
			hair: draw('hair', () => range(0, 29)),
			style: draw(female ? 'styleF' : 'styleM', () => range(0, female ? 10 : 9)),
			...(female ? {} : { beard: draw('beard', () => [-1, -1, ...range(0, 7)]) }),
		};
	};
};
export const bodyOf = r => bodyDealer(r)();
// A player actor's look field.
const lookOf = o => (o && o.look ? { look: o.look } : {});

// n outfits from CROWD, all different while n fits the pool (then dealt again, never the same twice in a row).
const crowdLooks = (n, rand) => {
	const out = [];
	while (out.length < n) {
		const deal = shuffled(CROWD, rand);
		if (out.length && deal[0] === out[out.length - 1]) deal.push(deal.shift());
		out.push(...deal);
	}
	// Half of them bareheaded, so hair and skin show.
	return out.slice(0, n).map(l => (l.length > 5 && rand() < 0.5 ? l.slice(1) : l));
};

// Per boss slot (the stage key from BOSS_MODELS): [pet npc, best unique item, beam tier], 0 = none. Ids from the
// cache. 'mega' marks the drops the game itself treats as the top of the table (the raids' purple megarares: Twisted
// bow, Scythe of vitur, Tumeken's shadow) and the Elysian spirit shield (the rarest boss unique outside a raid); left
// out = 'rare', every other unique. The most killed card floats the best one a size larger when it is 'mega'.
export const BOSS_EXTRAS = {
	duke: [12159, 26241], // Baron, Virtus mask
	vardorvis: [12158, 28285], // Butch, Ultor vestige
	leviathan: [12160, 28283], // Lil'viathan, Venator vestige
	whisperer: [12157, 28279], // Wisp, Bellator vestige
	jad: [5893, 6570], // TzRek-Jad, Fire cape
	zuk: [8011, 21295], // TzRek-Zuk, Infernal cape
	vorkath: [8029, 22111], // Vorki, Dragonbone necklace
	hydra: [8492, 22966], // Ikkle hydra, Hydra's claw
	cerberus: [3099, 13231], // Hellpuppy, Primordial crystal
	zulrah: [2130, 12932], // Pet snakeling, Magic fang
	graardor: [6632, 11832], // General Graardor Jr., Bandos chestplate
	'kree-arra': [6631, 11826], // Kree'arra Jr., Armadyl helmet
	'npc:2205': [6633, 11785], // Prince Zilyana Jr. (Commander Zilyana), Armadyl crossbow
	'npc:3129': [6634, 11791], // K'ril Tsutsaroth Jr., Staff of the dead
	olm: [7520, 20997, 'mega'], // Olmlet, Twisted bow
	verzik: [8337, 22325, 'mega'], // Lil' Zik, Scythe of vitur
	wardens: [11812, 27275, 'mega'], // Tumeken's guardian, Tumeken's shadow
	'npc:11278': [11277, 26235], // Nexling, Zaryte vambraces
	sol: [12857, 28922], // Smol Heredit, Tonalztics of ralos
	colosseum: [12857, 28922],
	hunllef: [8738, 4207], // Corrupted Youngllef, Crystal weapon seed
	'npc:9021': [8737, 4207], // Youngllef
	'npc:9425': [9399, 24417], // Little nightmare, Inquisitor's mace
	phosani: [9399, 24417],
	scurrius: [7616, 0], // Scurry
	'maggot-king': [15740, 33634], // Maggot marquess, Elder venator fang
	araxxor: [13683, 29792], // Nid, Noxious blade (the halberd is crafted from the three parts)
	hueycoatl: [14045, 30070], // Huberte, Dragon hunter wand
	amoxliatl: [14046, 29889], // Moxi, Glacial temotli
	yama: [14204, 30750], // Yami, Oathplate helm
	doom: [14785, 31115], // Dom, Eye of ayak (uncharged)
	'kalphite-queen': [6637, 3140], // Kalphite Princess, Dragon chainbody
	sarachnis: [2144, 23528], // Sraracha, Sarachnis cudgel
	'npc:239': [6636, 11286], // Prince black dragon, Draconic visage
	'npc:5779': [6635, 7418], // Baby mole, Mole skin
	'npc:319': [388, 12817, 'mega'], // Pet dark core, Elysian spirit shield
	'npc:5887': [5884, 13263], // Abyssal orphan, Abyssal bludgeon
	'npc:494': [6640, 12004], // Pet kraken, Kraken tentacle
	'npc:499': [6639, 12002], // Pet smoke devil, Occult necklace
	'npc:2265': [6628, 0], // Pet dagannoth supreme
	'npc:2266': [6629, 0], // Pet dagannoth prime
	'npc:2267': [6630, 0], // Pet dagannoth rex
	'npc:2054': [2055, 11920], // Pet chaos elemental, Dragon pickaxe
	callisto: [5558, 27681], // Callisto cub, Voidwaker hilt
	'npc:6611': [5559, 0], // Vet'ion Jr.
	'npc:6615': [5547, 0], // Scorpia's offspring
	'npc:7286': [7671, 6746], // Skotos, Darklight
	'npc:9049': [8739, 0], // Smolcano
	'npc:10572': [10637, 25574], // Tiny tempor, Tome of water
	'npc:7888': [7892, 0], // Noon
	'npc:12077': [12014, 27614], // Muphin, Venator shard
	'npc:12596': [12593, 0], // Bran
	'npc:15626': [15631, 33089], // Beef, Bottomless milk bucket
	'npc:15628': [15631, 33089],
	'npc:14860': [14931, 0], // Gull (Shellbane Gryphon pet)
	'npc:7371': [7368, 20714], // Tome of fire
};

// Skilling bosses (a boss stat that is skilled, not fought): [name part, scene kind]. The Skilling bosses card lists
// them and plays the first one's scene.
export const SKILL_BOSS_KINDS = [
	['wintertodt', 'wintertodt'],
	['tempoross', 'tempoross'],
	['zalcano', 'zalcano'],
	['hallowed sepulchre', 'sepulchre'],
];
export const skillBossKind = name => {
	const n = String(name || '').toLowerCase();
	return SKILL_BOSS_KINDS.find(([part]) => n.includes(part))?.[1] || null;
};
// The stage slots of the skilling bosses (BOSS_MODELS in statsCategories.js). Nobody fights them with a weapon
// (Tempoross and Wintertodt are skilled, Zalcano only takes thrown tephra, the Sepulchre's coffin is looted), so a
// card that would fight one plays its skilling scene on an empty stage instead (sceneFor), and none is ever offered
// as a fight.
const SKILL_BOSS_SLOTS = {
	'npc:10572': 'tempoross',
	'npc:7371': 'wintertodt',
	'npc:9049': 'zalcano',
	'npc:12111': 'sepulchre',
};
export const skillSlotKind = slot => SKILL_BOSS_SLOTS[slot] || null;

// More of a boss's uniques to float with its best one (BOSS_EXTRAS), item ids read from the cache by name (a dump of
// every obj name, case-insensitive: the cache spells "Jar of Swamp"). A boss listed in neither shows its pet alone.
const MORE_UNIQUES = {
	graardor: [11834, 11836, 11812], // Bandos tassets, boots, hilt
	'kree-arra': [11828, 11830, 11810], // Armadyl chestplate, chainskirt, hilt
	// GWD bosses all roll the three godsword shards (SIGNATURE).
	'npc:2205': [11838, 13256, 11814], // Saradomin sword, Saradomin's light, Saradomin hilt
	'npc:3129': [11824, 12796, 11816], // Zamorakian spear, Mystic steam staff, Zamorak hilt
	hydra: [22971, 22983, 22975, 23064], // Hydra's fang, Hydra leather, Brimstone ring, Jar of chemicals
	cerberus: [13229, 13227, 13233, 13245], // Pegasian, Eternal, Smouldering stone, Jar of souls
	zulrah: [12922, 12927, 12936], // Tanzanite fang, Serpentine visage, Jar of swamp
	vorkath: [22006, 11286, 22106], // Skeletal visage, Draconic visage, Jar of decay
	olm: [21043, 21003, 13652, 21021], // Kodai insignia, Elder maul, Dragon claws, Ancestral robe top
	verzik: [22324, 22323, 22326, 22477], // Ghrazi rapier, Sanguinesti staff, Justiciar faceguard, Avernic hilt
	wardens: [26219, 25975, 25985, 27226], // Osmumten's fang, Lightbearer, Elidinis' ward, Masori mask
	'npc:11278': [26372, 26384, 26370], // Nihil horn, Torva platebody, Ancient hilt
	sol: [28924, 28933, 28936], // Sunfire splinters, Sunfire fanatic helm, cuirass
	colosseum: [28924, 28933, 28936],
	araxxor: [29790, 29794, 29799, 29801], // Noxious point, pommel, Araxyte fang, Amulet of rancour
	duke: [28281, 26243, 26245], // Magus vestige, Virtus robe top, bottom
	vardorvis: [28307, 28319, 26243], // Ultor ring, Executioner's axe head, Virtus robe top
	leviathan: [28310, 28325, 26245], // Venator ring, Leviathan's lure, Virtus robe bottom
	whisperer: [28316, 28323, 26241], // Bellator ring, Siren's staff, Virtus mask
	hueycoatl: [30066, 30085], // Tome of earth (empty), Hueycoatl hide
	amoxliatl: [29895, 29893], // Frozen tear, Pendant of ates
	yama: [30759, 30753, 30756, 30765], // Soulflame horn, Oathplate chest, legs, shards
	doom: [31109, 31106, 31088], // Mokhaiotl cloth, Confliction gauntlets, Avernic treads
	'kalphite-queen': [7158, 11920, 12885], // Dragon 2h sword, Dragon pickaxe, Jar of sand
	sarachnis: [23520, 23525], // Giant egg sac, Jar of eyes
	'npc:239': [11920], // Dragon pickaxe
	'npc:5779': [7416], // Mole claw
	'npc:319': [12819, 12823, 12827, 12833], // Elysian, Spectral and Arcane sigils, Holy elixir
	'npc:5887': [13265, 13273, 13275, 4151], // Abyssal dagger, Unsired, Bludgeon claw, Abyssal whip
	'npc:494': [11908, 12007], // Trident of the seas, Jar of dirt
	'npc:499': [11998, 25524], // Smoke battlestaff, Jar of smoke
	'npc:2054': [7158], // Dragon 2h sword (best is the pickaxe in BOSS_EXTRAS)
	'npc:2265': [6733, 6724, 6739], // Archers ring, Seercull, Dragon axe
	'npc:2266': [6731, 6562, 6739], // Seers ring, Mud battlestaff, Dragon axe
	'npc:2267': [6737, 6735, 6739], // Berserker ring, Warrior ring, Dragon axe
	callisto: [27667, 12603, 11920], // Claws of callisto, Tyrannical ring, Dragon pickaxe
	'npc:6611': [27684, 27673, 12601, 11920], // Voidwaker blade, Skull of vet'ion, Ring of the gods, Dragon pickaxe
	venenatis: [27687, 27670, 12605, 11920], // Voidwaker gem, Fangs of venenatis, Treasonous ring, Dragon pickaxe
	'npc:6615': [11930, 11933], // Odium shard 3, Malediction shard 3
	'npc:6619': [11928, 11931, 4675], // Odium shard 1, Malediction shard 1, Ancient staff
	'npc:6618': [11990, 11929, 11932], // Fedora, Odium shard 2, Malediction shard 2
	'npc:7806': [30895], // Steel ring
	'npc:8583': [22994, 22885, 22883, 22881], // Bottomless compost bucket, Kronos, Iasor, Attas seed
	'npc:8633': [10350, 12426, 20014, 20011], // The Mimic: 3rd age full helmet, longsword, pickaxe, axe
	'npc:12111': [24736, 24738, 24731, 24733, 24729], // Sepulchre: Ring of endurance, lockpick, Hallowed ring, Dark acorn, Dark dye
	'npc:12077': [27627], // Ancient icon
	'npc:14860': [31245, 32921], // Belle's folly (tarnished), Jar of feathers
	'npc:15626': [33101, 33093], // Mooleta, Cow slippers
	'npc:15628': [33101, 33093],
	'maggot-king': [33631], // Crimson kisten
	'npc:11992': [27681, 27667, 11920], // Artio: Voidwaker hilt, Claws of callisto, Dragon pickaxe
	'npc:11993': [27684, 27673, 12601, 11920, 4675], // Calvar'ion: blade, Skull, Ring of the gods, pickaxe, Ancient staff
	'npc:11998': [27687, 27670, 12605, 11920], // Spindel: gem, Fangs, Treasonous ring, pickaxe
	hunllef: [23956, 25859, 23859], // Crystal armour seed, Enhanced crystal weapon seed, Gauntlet cape
	'npc:9021': [23956, 25859, 23859],
	'npc:9425': [24422, 24517, 24514, 24511], // Nightmare staff, Eldritch, Volatile, Harmonised orb
	phosani: [24422, 24517, 24514, 24511],
	scurrius: [28798], // Scurrius' spine
	'npc:7286': [21275, 19685, 19701], // Dark claw, Dark totem, Jar of darkness
	'npc:9049': [23908, 23953], // Zalcano shard, Crystal tool seed
	'npc:10572': [25580, 25559, 21028, 25582], // Tackle box, Big harpoonfish, Dragon harpoon, Fish barrel
	'npc:7371': [6739, 20720, 20704, 20708], // Dragon axe, Bruma torch, Pyromancer garb, hood
	'npc:7888': [21745, 21730, 21736, 21739], // Jar of stone, Black tourmaline core, Granite gloves, ring
	'npc:12596': [30631, 30628, 30634], // Fire and Ice element staff crowns, Twinflame staff
	'npc:13011': [29028, 29022, 28997, 29000, 28988], // Blood moon helm, chestplate, Dual macuahuitl, Eclipse atlatl, Blue moon spear
	'npc:8195': [22372, 22374], // Bryophyta's essence, Mossy key
	'npc:7416': [20756, 20754], // Hill giant club, Giant key
};
// Signature drops that are not uniques but belong to the boss, floated beside them (shown in the common beam).
const SIGNATURE = {
	jad: [6571], // Uncut onyx
	zuk: [6571], // Uncut onyx
	vorkath: [21907], // Vorkath's head
	hydra: [22969, 22988], // Hydra's heart, tail
	zulrah: [13200, 13201], // Tanzanite, Magma mutagen
	graardor: [11818, 11820, 11822], // Godsword shards 1-3
	'kree-arra': [11818, 11820, 11822],
	'npc:2205': [11818, 11820, 11822],
	'npc:3129': [11818, 11820, 11822],
	'npc:239': [7980], // KBD heads
	'kalphite-queen': [7981], // Kq head
	'npc:8633': [30926], // Mimic scroll case
	'npc:7286': [19677, 6571], // Ancient shard, Uncut onyx
	'npc:9049': [6571],
	olm: [21079], // Arcane prayer scroll
	verzik: [22386], // Metamorphic dust
	'npc:11278': [26231], // Nihil shard
	sol: [28942], // Echo crystal
	colosseum: [28942],
	araxxor: [29788], // Araxyte head
	duke: [28276], // Chromium ingot
	vardorvis: [28276],
	leviathan: [28276],
	whisperer: [28276, 28334], // Chromium ingot, Awakener's orb
};
// A boss's pet as the item the game drops, by the same stage key as BOSS_EXTRAS (beam 'pet'); the ring draws its follower npc (PET_NPCS).
const PET_ITEMS = {
	duke: 28250,
	vardorvis: 28248,
	leviathan: 28252,
	whisperer: 28246,
	jad: 13225,
	zuk: 22319,
	vorkath: 21992,
	hydra: 22746,
	cerberus: 13247,
	zulrah: 12921,
	olm: 20851,
	verzik: 22473,
	wardens: 27352,
	'npc:11278': 26348,
	'npc:9425': 24491,
	phosani: 24491,
	scurrius: 28801,
	araxxor: 29836,
	hueycoatl: 30152,
	amoxliatl: 30154,
	yama: 30888,
	doom: 31130,
	sol: 28960,
	colosseum: 28960,
	hunllef: 23759,
	'npc:9021': 23757,
	'kalphite-queen': 12647,
	sarachnis: 23495,
	'npc:239': 12653,
	'npc:5779': 12646,
	'npc:319': 12816,
	'npc:5887': 13262,
	'npc:494': 12655,
	'npc:499': 12648,
	'npc:2265': 12643,
	'npc:2266': 12644,
	'npc:2267': 12645,
	'npc:2054': 11995,
	callisto: 13178,
	'npc:6611': 13179,
	'npc:6615': 13181,
	'npc:9049': 23760,
	'npc:10572': 25602,
	'npc:7286': 21273,
	'npc:12077': 27590,
	'npc:7888': 21748,
	'npc:14860': 31285,
	graardor: 12650,
	'kree-arra': 12649,
	'npc:2205': 12651,
	'npc:3129': 12652,
	venenatis: 13177,
	'npc:11992': 13178, // Artio, Calvar'ion and Spindel give Callisto's, Vet'ion's and Venenatis' pets
	'npc:11993': 13179,
	'npc:11998': 13177,
	'npc:6619': 11995, // Chaos Fanatic drops Pet chaos elemental
	'npc:12596': 30622, // Bran
	'npc:15626': 33124, // Beef
	'npc:15628': 33124,
	'maggot-king': 33642,
	'npc:7371': 20693, // Phoenix
};
// Pet item id -> [follower npc id, extent]: the creature that follows you in game (checked by name against the cache
// npc defs; the item model is only the inventory picture). The ring draws this npc's model as the pet's item: it
// orbits, spins, tumbles and glows like every other item. The extent is its widest posed size in model units (the
// larger of its height and twice its radius on the stand seq, def resize included: sim standingExtent over the
// cache); lootRing scales the model so that extent is PET_FIT units, the width of the old pet item models.
const PET_FIT = 52; // units across once drawn (after floatItems' ITEM_SHRINK)
const PET_NPCS = {
	11995: [2055, 307], // Pet chaos elemental
	12643: [6628, 146], // Pet Dagannoth Supreme
	12644: [6629, 146], // Pet Dagannoth Prime
	12645: [6630, 134], // Pet Dagannoth Rex
	12646: [6635, 102], // Baby Mole
	12647: [6637, 262], // Kalphite Princess
	12648: [6639, 116], // Pet Smoke Devil
	12649: [6631, 280], // Pet Kree'arra
	12650: [6632, 125], // Pet General Graardor
	12651: [6633, 128], // Pet Zilyana
	12652: [6634, 144], // Pet K'ril Tsutsaroth
	12653: [6636, 204], // Prince Black Dragon
	12655: [6640, 94], // Pet Kraken
	12816: [388, 87], // Pet dark core
	12921: [2130, 216], // Pet Snakeling
	13177: [5557, 188], // Venenatis spiderling
	13178: [5558, 172], // Callisto cub
	13179: [5559, 119], // Vet'ion jr.
	13181: [5547, 298], // Scorpia's offspring
	13225: [5893, 104], // TzRek-Jad
	13247: [3099, 120], // Hellpuppy
	13262: [5884, 154], // Abyssal orphan
	20693: [7368, 130], // Phoenix
	20851: [7520, 159], // Olmlet
	21273: [7671, 144], // Skotos
	21748: [7892, 225], // Noon
	21992: [8029, 182], // Vorki
	22319: [8011, 138], // TzRek-Zuk
	22473: [8337, 144], // Lil' Zik
	22746: [8492, 186], // Ikkle Hydra
	23495: [2144, 156], // Sraracha
	23757: [8737, 152], // Youngllef
	23759: [8738, 152], // Corrupted Youngllef
	23760: [8739, 135], // Smolcano
	24491: [9399, 170], // Little Nightmare
	25602: [10637, 184], // Tiny tempor
	26348: [11277, 118], // Nexling
	27352: [11812, 168], // Tumeken's guardian
	27590: [12014, 152], // Muphin
	28246: [12157, 132], // Wisp
	28248: [12158, 132], // Butch
	28250: [12159, 152], // Baron
	28252: [12160, 140], // Lil'viathan
	28801: [7616, 132], // Scurry
	28960: [12857, 144], // Smol Heredit
	29836: [13683, 196], // Nid
	30152: [14045, 138], // Huberte
	30154: [14046, 188], // Moxi
	30622: [12593, 129], // Bran
	30888: [14204, 178], // Yami
	31130: [14785, 152], // Dom
	31285: [14931, 74], // Gull
	33124: [15631, 124], // Beef
	33642: [15740, 150], // Maggot marquess
};
// The uniques a boss floats with on the most killed card: its best one first, at most five.
export const uniquesOf = slot => [BOSS_EXTRAS[slot]?.[1], ...(MORE_UNIQUES[slot] || [])].filter(Boolean).slice(0, 5);
// Everything a drop tracker shows for the boss: uniques, signature drops, then its pet.
// The ring holds at most RING_DROPS: the pet and the uniques keep their place, signature drops fill what is left.
const RING_DROPS = 8;
export const dropsOf = (slot, withPet = true) => {
	const uniq = uniquesOf(slot);
	const pet = withPet && PET_ITEMS[slot] ? [PET_ITEMS[slot]] : [];
	const sig = (SIGNATURE[slot] || []).slice(0, Math.max(0, RING_DROPS - uniq.length - pet.length));
	return [...new Set([...uniq, ...sig, ...pet])];
};
// Loot beam colours by tier (rgb): purple for a megarare, as a raid's purple chest, gold for the other uniques, pale
// blue for a signature drop, pink for the pet.
export const BEAMS = { mega: [176, 96, 255], rare: [255, 186, 72], common: [120, 200, 255], pet: [255, 130, 200] };
// A drop's tier ('mega', 'rare', 'common', 'pet'), null for anything that is not one of the boss's drops.
export function beamTierOf(item) {
	if (!item) return null;
	for (const e of Object.values(BOSS_EXTRAS)) if (e[1] === item) return e[2] || 'rare';
	for (const l of Object.values(MORE_UNIQUES)) if (l.includes(item)) return 'rare';
	for (const l of Object.values(SIGNATURE)) if (l.includes(item)) return 'common';
	if (Object.values(PET_ITEMS).includes(item)) return 'pet';
	return null;
}

const me = (o, extra = {}) => ({ id: 'me', player: wear(o), at: [0, 0], ...lookOf(o), ...extra });

// ---- Combat. Every fight is the player's real weapon against the boss on stage: the attack seq, speed, shot and
// impact of the weapon the outfit wears (the sim's weapon data, src/engine/items/table.ts weaponExtra / shotFor, and
// its COMBAT_SPELLS), hits in the range that gear can deal, and the boss's own attack back (`strike`). ----

// What each style and tier of OUTFITS fights with. `seq` the attack seq, `speed` ticks between attacks (every one a
// divisor of FIGHT_LOOP so the loop repeats seamlessly), `hit` the splat range, `land` ticks from the attack to the
// splat (melee 1; a shot or spell flies, about 4 tiles). `shot`: the launch spotanim (`launch`, at `launchH`), the
// projectile (`id`, its `delay` in client cycles before it sets off, start / end heights and slope) and the impact
// spotanim on the target.
const FIGHT_LOOP = 20;
export const PROFILE = {
	melee: {
		low: { weapon: 1333, seq: SLASH, speed: 4, hit: [1, 24], land: 1 }, // rune scimitar
		mid: { weapon: 4151, seq: 1658, speed: 4, hit: [1, 34], land: 1 }, // abyssal whip
		high: { weapon: 22325, seq: 8056, speed: 5, hit: [1, 58], land: 1, sweep: true }, // scythe of vitur
	},
	ranged: {
		// magic shortbow, rune arrows
		low: {
			weapon: 861,
			seq: BOW,
			speed: 4,
			hit: [1, 20],
			land: 3,
			shot: { id: 15, launch: 24, delay: 41, sh: 163, eh: 146, slope: 15 },
		},
		// armadyl crossbow, bolts (no launch spotanim)
		mid: {
			weapon: 11785,
			seq: 7552,
			speed: 5,
			hit: [1, 46],
			land: 3,
			shot: { id: 27, delay: 41, sh: 155, eh: 146, slope: 5 },
		},
		// twisted bow, dragon arrows
		high: {
			weapon: 20997,
			seq: BOW,
			speed: 5,
			hit: [1, 72],
			land: 3,
			shot: { id: 1120, launch: 1116, delay: 41, sh: 163, eh: 146, slope: 15 },
		},
	},
	magic: {
		// ancient staff casting Fire Blast
		low: {
			weapon: ITEM.staff,
			seq: 711,
			speed: 5,
			hit: [1, 16],
			land: 3,
			shot: { id: 130, launch: 129, launchH: 92, delay: 51, sh: 172, eh: 124, slope: 16, impact: 131 },
		},
		// trident of the swamp
		mid: {
			weapon: 12899,
			seq: 1167,
			speed: 4,
			hit: [1, 30],
			land: 3,
			shot: { id: 1040, launch: 665, launchH: 92, delay: 51, sh: 92, eh: 60, slope: 16, impact: 1042, impactH: 92 },
		},
		// tumeken's shadow
		high: {
			weapon: 27275,
			seq: 9493,
			speed: 5,
			hit: [1, 52],
			land: 3,
			shot: { id: 2126, launch: 2125, launchH: 92, delay: 56, sh: 250, eh: 124, slope: 32, impact: 2127 },
		},
	},
};
// Free-to-play (Obor, Bryophyta): the rune scimitar, a maple shortbow on the same arrows, Fire Blast off a staff of fire.
PROFILE.melee.f2p = PROFILE.melee.low;
PROFILE.ranged.f2p = { ...PROFILE.ranged.low, weapon: 853, hit: [1, 16] };
PROFILE.magic.f2p = { ...PROFILE.magic.low, weapon: 1387 };
// The player's own hitpoints: no hit in a fight is bigger than this cap and no loop takes more than a few of them, so
// the total stays well under 99.
const HP = 99;
const HIT_CAP = 22;
// One attack of the profile `p` by `who` on `foe` at tick `t`, its splat `land` ticks on (wrapped into the loop). A
// miss (1 in 5) is the blue 0. `amount` sets the hit (a killing blow, a hit turned aside): still this attack's one splat.
const attack = (steps, r, p, t, loop, { who = 'me', foe = 'boss', amount } = {}) => {
	steps.push({
		at: t,
		actor: who,
		seq: p.seq,
		...(p.shot?.launch ? { spot: { id: p.shot.launch, height: p.shot.launchH ?? 96 } } : {}),
	});
	if (p.shot) {
		const s = p.shot;
		steps.push({
			at: t,
			actor: who,
			projectile: {
				id: s.id,
				to: foe,
				ticks: p.land,
				delay: s.delay,
				startHeight: s.sh,
				endHeight: s.eh,
				slope: s.slope,
			},
		});
	}
	const land = (t + p.land) % loop;
	if (p.shot?.impact) steps.push({ at: land, actor: foe, by: who, spot: { id: p.shot.impact, height: p.shot.impactH ?? 124 } });
	const dmg = amount ?? (r() < 0.2 ? 0 : int(r, p.hit[0], p.hit[1]));
	steps.push({ at: land, actor: foe, by: who, hit: { amount: dmg } });
	if (p.sweep && dmg) {
		steps.push({ at: land, actor: foe, by: who, hit: { amount: Math.floor(dmg / 2) } });
		steps.push({ at: land, actor: foe, by: who, hit: { amount: Math.floor(dmg / 4) } });
	}
	return dmg;
};
// The player's attacks on `foe` from a random tick, every `speed` ticks, up to tick `until` (exclusive): the tick
// list, so a scene can stack other beats on them.
// `start`: the first attack's tick (drawn when absent).
const attackRun = (steps, r, p, loop, { until = loop, from = 0, spread = 1, start = from + int(r, 0, spread), ...who } = {}) => {
	const ticks = [];
	for (let t = start; t < until; t += p.speed) {
		attack(steps, r, p, t, loop, who);
		ticks.push(t);
	}
	return ticks;
};
// The boss swings `times` times, its own attack speed apart from `first`, each hitting the player `land` ticks on.
// `flick`: the player actor who answers each swing with the boss's protect prayer, up the tick before the hit lands
// and down the tick after it (8 in 10 in time: a blocked 0; else the hit lands and the prayer comes up late). At a
// boss whose attack is not what players pray there (BOSS_KILLS `pray`) the prayer stays up and the hits land.
const bossSwings = (
	steps,
	r,
	slot,
	loop,
	{
		first = 2,
		every = speedOf(slot),
		times = Math.floor((loop - first) / every),
		base = [0, 0],
		mechLimit = loop,
		flick = null,
	} = {},
) => {
	// Per fight: the style the boss leans on (half its style swings), and which swings may be ground beats.
	const styles = MECH_STYLE[slot] ? Object.keys(MECH_STYLE[slot]).filter(s => s !== 'pray') : [];
	const pos = { at: base, lean: styles.length ? pick(styles, r) : null, parity: int(r, 0, 1) };
	const k = BOSS_KILLS[slot] || DEFAULT_KILL;
	const style = protectOf(slot);
	// A camped prayer (MECH_STYLE's `pray`, else the row's own) blocks this plain attack when it is that style.
	const campOn = MECH_STYLE[slot]?.pray || k.pray;
	const camped = !!campOn && (campOn !== k.style || !!MECH_STYLE[slot]?.pray);
	// A slow shot (Doom's orb lands 7 ticks on) is only fired when it lands before the loop restarts.
	const reach = Math.max(k.land || 0, ...Object.entries(MECH_STYLE[slot] || {}).flatMap(([n, v]) => (n === 'pray' ? [] : [].concat(v).map(m => m.land || 0))));
	for (let i = 0; i < times; i++) {
		const at = first + i * every;
		if (reach > 4 && at + reach >= loop) continue;
		if ((MECH_STYLE[slot] || MECH_GROUND[slot]) && mechBeat(steps, r, slot, at, mechLimit, pos, i)) continue;
		const roll = r() < 0.33 ? 0 : int(r, 2, HIT_CAP);
		// A boss swinging every 2 ticks (smoke devil, fanatic, Zilyana) is not flicked at: the prayer would flip each swing.
		if (!flick || camped || every < 3) {
			strike(steps, at, slot, 'me', campOn === (k.style || 'melee') ? 0 : roll, loop);
			continue;
		}
		const land = at + k.land;
		const inTime = r() < 0.8;
		steps.push({ at: Math.max(0, land - (inTime ? 1 : 0)) % loop, actor: flick, overhead: style });
		if (land + 1 < mechLimit) steps.push({ at: land + 1, actor: flick, overhead: null });
		strike(steps, at, slot, 'me', inTime ? 0 : roll || int(r, 2, HIT_CAP), loop);
	}
};
// A boss card's setup (_mech/_gear.js) carries its weapon's own profile.
const profileOf = o => o.profile || PROFILE[o.style]?.[o.tier] || PROFILE.melee.low;
// The player in a fight: dressed for the style, in melee at the foe's side or a few tiles out with a bow or spell.
// A ground-mechanic boss (MECH_GROUND) is fought from a fixed tile instead, so its marked tiles line up with him.
// every fighter stands on a real tile (never `beside`, whose tile a scene cannot walk from or
// mark), so he can step about and a gravestone can lie where he fell.
const fighter = (o, foe, { at, id = 'me' } = {}) => ({
	id,
	player: wear(o),
	...lookOf(o),
	at: at || baseTile(o),
	face: foe,
});
// A fighter's tile steps (a fight is never a statue, and he never steps on an attack tick): between his
// attacks he walks to a tile near where he is, over a pool round his base tile (ranged and mage out on the boss's
// left, up to 2 tiles a walk; melee along the boss's front, a tile at a time, and when he steps out of reach he is
// back next to it the tick before his next swing). `avoid`: his attack ticks; every tile of a walk is stepped on a tick
// that is neither one of them nor the tick after one (the swing plays out standing), so each shot leaves from where
// he stands. `to`: walks are over before this tick. `back`: he is on his base tile again before `until` (the loop
// repeats with him there). Returns the tile he ends on.
const chebyshev = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
// How far along the boss's front row a melee fighter still stands next to it (scene tiles each side of the middle).
const meleeHalf = slot => {
	const f = footOf(slot);
	return Math.max(0, Math.floor((f.size / 2 - 0.5) / f.scale));
};
const stroll = (
	steps,
	r,
	id,
	o,
	{ from = 1, until = FIGHT_LOOP, avoid = new Set(), back = true, to = until, slot = null, base = baseTile(o), melee = o.style === 'melee', keep = false, blocked = null } = {},
) => {
	// `keep`: never out of the boss's reach (a boss that walks after a player out of its reach would follow him).
	// `blocked`: tiles he never steps onto (the bodyguards standing about the boss).
	const [bx, by] = base;
	const half = meleeHalf(slot);
	// Melee reach: the row in front of the boss (y 0), within its footprint's columns about its middle (x 0).
	const inReach = ([x, y]) => !melee || (y === 0 && Math.abs(x) <= half);
	const pool = (
		melee
			? range(-half - 1, half + 1).flatMap(x => [0, 1].map(y => [x, y]))
			: [-3, -2, -1, 0, 1, 2, 3].flatMap(dx => [-1, 0, 1, 2].map(dy => [bx + dx, by + dy]))
	).filter(tile => !blocked?.(tile));
	// The loop's first attacks come round again at `until`.
	const attacks = [...avoid].flatMap(t => [t, t + until]);
	const busy = t => attacks.some(a => t === a || t === a + 1);
	const free = (t, n) => range(t, t + n - 1).every(k => !busy(k));
	const nextAttack = t => Math.min(Infinity, ...attacks.filter(a => a > t));
	const moves = [];
	let at = base;
	let t = from + int(r, 0, 2);
	while (t < to) {
		const tick = t;
		const here = at;
		const options = pool.filter(tile => {
			const d = chebyshev(tile, here);
			if (!d || d > (melee ? 1 : 3) || tick + d > to || !free(tick, d)) return false;
			if (inReach(tile)) return true;
			if (keep) return false;
			// Out of reach: only when the tick before his next swing is free to step back in on.
			const swing = nextAttack(tick);
			return swing === Infinity || (swing - 1 > tick && swing - 1 < to && !busy(swing - 1));
		});
		if (!options.length) {
			t++;
			continue;
		}
		const tile = pick(options, r);
		moves.push({ at: tick, to: tile, was: here });
		at = tile;
		t = tick + chebyshev(tile, here) + int(r, 1, 4);
		const swing = nextAttack(tick);
		if (!inReach(tile) && swing !== Infinity) {
			const reach = [Math.max(-half, Math.min(half, tile[0])), 0];
			moves.push({ at: swing - 1, to: reach, was: tile });
			at = reach;
			t = Math.max(t, swing + 2);
		}
	}
	// Home again before the loop ends, on free ticks (running when a walk would not fit); a walk that leaves no way
	// home is dropped.
	while (back && moves.length && chebyshev(at, base)) {
		const d = chebyshev(at, base);
		const lastEnd = moves[moves.length - 1].at + chebyshev(moves[moves.length - 1].to, moves[moves.length - 1].was);
		const fit = n =>
			range(lastEnd, until - n)
				.reverse()
				.find(k => free(k, n));
		const walk = fit(d);
		const run = walk === undefined ? fit(Math.ceil(d / 2)) : undefined;
		if (walk !== undefined || run !== undefined) {
			moves.push({ at: walk ?? run, to: base, was: at, run: walk === undefined });
			at = base;
			break;
		}
		at = moves.pop().was;
	}
	for (const m of moves)
		steps.push({ at: m.at, actor: id, move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	return at;
};
// The protect prayer players keep up at the boss on stage.
const protectOf = slot => BOSS_KILLS[slot]?.pray || BOSS_KILLS[slot]?.style || BOSS_PRAY[slot] || 'melee';

// Whether a boss's swing seq (a step's `seq` on 'boss') is a melee attack, from the same rows the scenes swing with.
const isBossMelee = (slot, seq) => {
	for (const [style, v] of Object.entries(MECH_STYLE[slot] || {})) {
		if (style === 'pray') continue;
		for (const m of [].concat(v)) if ((m.seq ?? 'attack') === seq) return style === 'melee';
	}
	const k = BOSS_KILLS[slot];
	if (k) return (k.seq === seq || (seq === 'attack' && !k.seq)) && (k.style || 'melee') === 'melee';
	// No row: only a boss the sim has walk up to its player swings in melee here (the others' style is not known).
	return seq === 'attack' && !!MOVERS[slot];
};
// What tools/test-recap-fights.mjs needs about a boss slot: footprint, scale, whether it follows the player, and which
// of its swings are melee.
export const fightFacts = slot => {
	const f = footOf(slot);
	return {
		size: f.size,
		scale: f.scale,
		half: meleeHalf(slot),
		depth: Math.max(1, f.size),
		mover: !!MOVERS[slot],
		bossMelee: seq => isBossMelee(slot, seq),
		// A fight that dodges over its own room (the Hunllefs): the tiles the player may use.
		...(HUNLLEF[slot] ? { area: HUNLLEF_AREA(slot) } : {}),
		// A fighter standing off on his own tile (BOSS_STAND): his strolls about it.
		...(BOSS_STAND[slot] ? { area: standArea(BOSS_STAND[slot].at) } : {}),
	};
};

// A gear switch is one quick burst of inventory clicks, as players do it (recordings: CoX solo / CM, ToA, the Maggot
// King; 245 switches of 2+ pieces): the weapon first (222 of 245), 3-4 pieces on the first tick and 2-3 a tick after,
// so a whole setup of 5-7 pieces is on in 2-3 ticks, and the first attack with the new weapon comes 1-4 ticks after
// the first click (as the last pieces go on, or a tick or two after). The wear steps from tick `at` turning slots
// `from` into slots `to` (SLOTS keys, 0 = empty), `order` the click order (the weapon first; a two-handed weapon takes
// the shield off with it). { steps, on: the tick the weapon is in hand, end: the tick after the last piece }.
const SWAP_ORDER = ['weapon', 'head', 'cape', 'neck', 'body', 'legs', 'shield', 'hands', 'feet'];
// Most ticks from a switch's first click to the first attack with its weapon (the recordings' 90th percentile).
const SWITCH_TO_ATTACK = 7;
const swapSteps = (at, actor, from, to, r, order = SWAP_ORDER) => {
	const cur = { ...from };
	const steps = [];
	const changed = order.filter(k => cur[k] !== to[k]);
	let t = at;
	let on = at;
	let i = 0;
	// Two pieces (a crossbow and its buckler) go a tick apart; more, 3-4 on the first tick, then 2-3 a tick, all within
	// 3 ticks (a whole set of 9 pieces 4 + 3 + 2).
	const next = () => Math.max(int(r, 2, 3), Math.ceil((changed.length - i) / Math.max(1, 3 - (t - at))));
	for (let n = changed.length <= 2 ? 1 : int(r, 3, 4); i < changed.length; n = next()) {
		for (const k of changed.slice(i, i + n)) {
			if (cur[k] === to[k]) continue;
			cur[k] = to[k];
			if (k === 'weapon') {
				on = t;
				if (!to.shield) cur.shield = 0;
			}
		}
		i += n;
		if (i >= changed.length) Object.assign(cur, to);
		const ids = Object.values(cur).filter(Boolean);
		// A shield the two-handed weapon already took off is no click of its own.
		if (steps.length && ids.join() === steps[steps.length - 1].wear.join()) continue;
		steps.push({ at: t++, actor, wear: ids });
	}
	return { steps, on, end: t };
};

// A stage boss's own attack (its slot key), from the sim's fight data (sim/src/content/<id>/data.ts, read there from
// recordings): `seq` its attack seq (every one checked to be on that npc's own skeleton; none = one of its showcase
// seqs), `proj` the projectile it fires at the player `launch` ticks into the swing, flying `flight` ticks (`delay`
// client cycles before it sets off, `sh` / `eh` its heights), `impact` the spotanim on the player, `land` ticks from
// the swing to the hit, `style` what the attack is, `pray` the protect prayer players keep up there when it is not
// that style, `speed` its attack speed in ticks. A boss with no row swings every 5 ticks and hits 2 ticks in.
// What each boss's real projectile does (sim content data.ts / fight.ts, read from recordings): `delay` the cycles
// after the swing it sets off, `sh` / `eh` start / end height, `slope`, `progress`. It leaves from the boss's centre.
const SHOT = {
	jad: { delay: 2, sh: 512, eh: 124, slope: 16, progress: 32 }, // jad/data.ts PROJ, MAGIC_PROJECTILES (448 first)
	zuk: { delay: 50, sh: 390, eh: 124, slope: 0, progress: 128 }, // zuk/data.ts ZUK_PROJ
	cerberusRanged: { delay: 30, sh: 256, eh: 124, slope: 16, progress: 32 }, // cerberus/data.ts SHOT, fight.ts:96
	cerberusMagic: { delay: 60, sh: 256, eh: 124, slope: 16, progress: 32 },
	kree: { delay: 51, sh: 172, eh: 124, slope: 15, progress: 64 }, // kree-arra/data.ts KREE_FLIGHT
	vorkath: { delay: 30, sh: 142, eh: 124, slope: 14, progress: 128 }, // vorkath/data.ts SHOT
	hydra: { delay: 30, sh: 120, eh: 64, slope: 0, progress: 64 }, // hydra/data.ts FLIGHT (first head)
	duke: { delay: 50, sh: 350, eh: 100, slope: 5, progress: 32 }, // duke/data.ts MAGIC, lands 120 cycles on
	olm: { delay: 32, sh: 340, eh: 160, slope: 5, progress: 0 }, // olm/data.ts AUTO_PROJ, START_HEIGHT front
	whisperer: { delay: 30, sh: 350, eh: 100, slope: 254, progress: 128 }, // whisperer/data.ts SHOT_FLIGHT
	nightmare: { sh: 344, eh: 124, slope: 14, progress: 96 }, // nightmare/data.ts SHOT (leaves 90 cycles in)
};
export const BOSS_KILLS = {
	jad: { seq: 2656, proj: 448, launch: 3, flight: 2, ...SHOT.jad, impact: 157, impactH: 0, land: 5, style: 'magic', speed: 8 },
	zuk: { seq: 7566, proj: 1375, launch: 0, flight: 4, ...SHOT.zuk, land: 4, style: 'missiles', speed: 10 },
	// A volley of three ranged shots on consecutive ticks, one volley every 10 ticks (whisperer/data.ts SHOTS, volleyGap).
	whisperer: { seq: 10237, proj: 2444, launch: 0, flight: 3, cycles: 90, ...SHOT.whisperer, land: 3, style: 'missiles', speed: 10, volley: 3 },
	// The green form's spit: thrown 40 cycles in, on the player at 90.
	zulrah: {
		seq: 5069,
		proj: 1044,
		launch: 0,
		flight: 3,
		delay: 40,
		sh: 370,
		eh: 50,
		progress: 0,
		land: 3,
		style: 'missiles',
		speed: 3,
	},
	cerberus: { proj: 1245, launch: 0, flight: 3, ...SHOT.cerberusRanged, impact: 1244, impactH: 5, land: 3, style: 'missiles', pray: 'magic', speed: 6 },
	'kree-arra': { seq: 6980, proj: 1199, launch: 0, flight: 3, ...SHOT.kree, land: 3, style: 'missiles', speed: 3 },
	// Her ranged spike through Protect from Magic.
	vorkath: {
		seq: 7952,
		proj: 1477,
		launch: 0,
		flight: 2,
		...SHOT.vorkath,
		impact: 1478,
		impactH: 124,
		land: 2,
		style: 'missiles',
		pray: 'magic',
		speed: 5,
	},
	hydra: { seq: 8235, proj: 1663, launch: 0, flight: 3, ...SHOT.hydra, land: 3, style: 'missiles', speed: 6 },
	graardor: { seq: 7018, land: 1, style: 'melee', speed: 6 },
	'npc:3129': { seq: 6948, land: 1, style: 'melee', speed: 6 }, // K'ril
	'npc:239': { seq: 80, land: 1, style: 'melee', pray: 'magic', speed: 4 }, // King Black Dragon: his bite
	'kalphite-queen': { seq: 6241, land: 0, style: 'melee', pray: 'magic', speed: 4 }, // her jaws
	'npc:9425': { seq: 8594, land: 1, style: 'melee', speed: 6 },
	phosani: { seq: 8594, land: 1, style: 'melee', speed: 6 },
	'npc:15626': { seq: 13783, land: 1, style: 'melee', speed: 5 },
	'npc:15628': { seq: 13783, land: 1, style: 'melee', speed: 5 },
	duke: { proj: 2434, launch: 0, flight: 4, ...SHOT.duke, impact: 2435, impactH: 0, land: 4, style: 'magic', speed: 5 },
	vardorvis: { land: 1, style: 'melee', speed: 5 },
	olm: { proj: 1340, launch: 0, flight: 3, ...SHOT.olm, land: 3, style: 'missiles', speed: 4 },
	// The rows below are read from sim content/<id>/data.ts (+ fight.ts). Flights that depend on distance are taken at
	// 5 tiles (`cycles` = the end cycle there, `land` the tick the hit comes); `delay` is the start cycle.
	// Doom, delve 1 (doom/data.ts SEQ.orb 12406, SPOT.orb, ORB_END 205, fight.ts throwOrb: 55 -> 205, 387 -> 100).
	doom: { seq: 12406, proj: 3380, launch: 0, flight: 7, delay: 55, cycles: 205, sh: 387, eh: 100, slope: 30, progress: 147, impact: 2490, impactH: 100, land: 7, style: 'missiles', speed: 6 },
	// Corrupted / Crystalline Hunllef (hunllef/data.ts SEQ.attack 8419, FLIGHT: 19 -> 39 + 5 a tile).
	hunllef: { seq: 8419, proj: 1712, launch: 0, flight: 3, delay: 19, cycles: 64, sh: 214, eh: 124, slope: 18, progress: 0, land: 2, style: 'missiles', speed: 5 },
	'npc:9021': { seq: 8419, proj: 1711, launch: 0, flight: 3, delay: 19, cycles: 64, sh: 214, eh: 124, slope: 18, progress: 0, land: 2, style: 'missiles', speed: 5 },
	// Leviathan's first volley, an orb every 3 ticks (leviathan/data.ts VOLLEYS, ORB_FLIGHT, orbDelay).
	leviathan: { seq: 10278, proj: 2487, launch: 0, flight: 5, delay: 30, cycles: 150, sh: 550, eh: 100, slope: 30, progress: 124, land: 5, style: 'missiles', speed: 3 },
	// Venenatis / Spindel (venenatis/data.ts SEQ 9989-9991, FLIGHT 25 -> 25 + 2 a tile, HIT_DELAY 1, impact only on a damaging hit).
	// The slots are the reworked bosses (encounters venenatis / callisto, npcs 6610 / 6609): the cache's old 6504 / 6503
	// models stand on another skeleton than these seqs, the reworked ones on the same (checked).
	venenatis: { seq: 9989, proj: 2356, launch: 0, flight: 2, delay: 25, cycles: 35, sh: 150, eh: 90, slope: 14, progress: 48, impact: 2357, impactH: 30, land: 1, style: 'missiles', speed: 4 },
	'npc:11998': { seq: 9989, proj: 2356, launch: 0, flight: 2, delay: 25, cycles: 35, sh: 150, eh: 90, slope: 14, progress: 48, impact: 2357, impactH: 30, land: 1, style: 'missiles', speed: 4 },
	// Callisto / Artio: melee 10012 mostly, ranged 10013 (callisto/data.ts RANGED_FLIGHT, ATTACK_GAP).
	callisto: { seq: 10012, land: 0, style: 'melee', speed: 6 },
	'npc:11992': { seq: 10012, land: 0, style: 'melee', speed: 6 },
	// Bryophyta (bryophyta/data.ts BRYO_SEQ 4658 / 7173, SPOT.blast 139, FLIGHT 51 -> 46 + 10 a tile).
	'npc:8195': { seq: 4658, land: 0, style: 'melee', speed: 6 },
	// Chaos Elemental (chaos-elemental/data.ts: cast 3149, DISCORD gfx, FLIGHT 40 -> 30 + 10 a tile, landTicks floor(end / 30)).
	'npc:2054': { seq: 3149, proj: 557, launch: 0, flight: 3, delay: 40, cycles: 80, sh: 320, eh: 128, slope: 16, progress: 64, impact: 558, impactH: 128, land: 2, style: 'magic', speed: 4 },
	// Chaos Fanatic (chaos-fanatic/data.ts BOLT 55 -> 84 + 5 a tile, speed 2) and the two archaeologists (BOOK 41 -> 46 + 5 a tile).
	'npc:6619': { seq: 811, proj: 554, launch: 0, flight: 4, delay: 55, cycles: 109, sh: 168, eh: 120, slope: 11, progress: 32, impact: 305, impactH: 0, land: 3, style: 'magic', speed: 2 },
	'npc:6618': { seq: 3353, proj: 1259, launch: 0, flight: 3, delay: 41, cycles: 71, sh: 163, eh: 146, slope: 15, progress: 11, impact: 305, impactH: 0, land: 2, style: 'missiles', speed: 3 },
	'npc:7806': { seq: 3353, proj: 1259, launch: 0, flight: 3, delay: 41, cycles: 71, sh: 163, eh: 146, slope: 15, progress: 11, impact: 305, impactH: 0, land: 2, style: 'missiles', speed: 3 },
	// Corporeal Beast's high / drain spells (corporeal-beast/data.ts SEQ.high 1680, MAGIC_FLIGHT 21 -> 21 + 10 a tile).
	'npc:319': { seq: 1680, proj: 316, launch: 0, flight: 3, delay: 21, cycles: 71, sh: 190, eh: 124, slope: 10, progress: 127, land: 2, style: 'magic', speed: 4 },
	// Dagannoth Prime (magic), Supreme (ranged), Rex (melee) (dagannoth-kings/data.ts SEQ, FLIGHT 10 -> 46 + 5 a tile).
	'npc:2266': { seq: 2854, proj: 162, launch: 0, flight: 3, delay: 10, cycles: 71, sh: 220, eh: 100, slope: 20, progress: 50, impact: 477, impactH: 0, land: 2, style: 'magic', speed: 4 },
	'npc:2265': { seq: 2855, proj: 475, launch: 0, flight: 3, delay: 10, cycles: 71, sh: 210, eh: 100, slope: 40, progress: 50, land: 2, style: 'missiles', speed: 4 },
	'npc:2267': { seq: 2853, land: 0, style: 'melee', speed: 4 },
	// Kraken (kraken/data.ts cast 3992, FLIGHT 41 -> 46 + 5 a tile; the hit rolls on the cast tick, prayers do nothing).
	'npc:494': { seq: 3992, proj: 156, launch: 0, flight: 3, delay: 41, cycles: 71, sh: 163, eh: 146, slope: 15, progress: 11, land: 0, style: 'magic', speed: 4 },
	// Thermonuclear smoke devil (smoke-devil/data.ts SEQ.attack 3847, SMOKE_FLIGHT 32 -> 46 + 10 a tile, speed 2).
	'npc:499': { seq: 3847, proj: 644, launch: 0, flight: 4, delay: 32, cycles: 96, sh: 246, eh: 160, slope: 5, progress: 0, impact: 643, impactH: 92, land: 3, style: 'magic', speed: 2 },
	// Skotizo's magic (skotizo/data.ts SEQ.magic 69, FLIGHT 30 -> 30 + 10 a tile).
	'npc:7286': { seq: 69, proj: 1242, launch: 0, flight: 3, delay: 30, cycles: 80, sh: 300, eh: 124, slope: 16, progress: 226, impact: 1243, impactH: 0, land: 2, style: 'magic', speed: 6 },
	// Sarachnis's barbs (sarachnis/data.ts SEQ.ranged 4410, FLIGHT 39 -> 46 + 10 a tile, PROJ.barb).
	sarachnis: { seq: 4410, proj: 1686, launch: 0, flight: 4, delay: 39, cycles: 96, sh: 32, eh: 64, slope: 16, progress: 48, land: 3, style: 'missiles', speed: 4 },
	// Scurrius, melee 10693 (scurrius/data.ts, a hit on the cast tick), Gryphon 12552, Muspah 9920, Zilyana 6967.
	scurrius: { seq: 10693, land: 0, style: 'melee', speed: 4 },
	'npc:14860': { seq: 12552, land: 0, style: 'melee', speed: 5 },
	'npc:12077': { seq: 9920, land: 1, style: 'melee', speed: 5 },
	'npc:2205': { seq: 6967, land: 0, style: 'melee', speed: 2 },
	// Hespori (hespori/data.ts SEQ.ranged 8224: two bolts, RANGED_FLIGHTS, RANGED_LAND 2).
	'npc:8583': { seq: 8224, proj: 1639, launch: 0, flight: 2, delay: 30, cycles: 60, sh: 98, eh: 58, slope: 8, progress: 64, land: 2, style: 'missiles', speed: 6 },
	// Nex's smoke phase (nex/data.ts SEQ.cast 9189, NEX_FLIGHT 46 -> 36 + 10 a tile at 6 tiles, hitTicks).
	'npc:11278': { seq: 9189, proj: 1997, launch: 0, flight: 4, delay: 46, cycles: 96, sh: 100, eh: 96, slope: 5, progress: 84, impact: 1998, impactH: 0, land: 3, style: 'magic', speed: 4 },
	// Second pass (same sources, distance flights at 5 tiles). Verzik P3 (verzik/data.ts SEQ 8124 / 8125, PROJ.p3Magic 1594 53 + 15 a
	// tile, p3Ranged 1593 62 + 15 a tile, heights 400 -> 100, slope 20; speed P3.speed 7, hit on landing).
	verzik: { seq: 8124, proj: 1594, launch: 0, flight: 5, delay: 53, cycles: 128, sh: 400, eh: 100, slope: 20, progress: 0, land: 4, style: 'magic', speed: 7 },
	// Yama's autos have no projectile: seq 12144 (spot on the player now, hit 3 ticks on: yama/fight.ts auto), speed 8.
	yama: { seq: 12144, land: 3, style: 'magic', speed: 8 },
	// Araxxor's distant attacks (araxxor/data.ts PROJ, 30 -> 120 cycles): magic 11479 + 1622, ranged 11493 + 2360 (recorded: 13
	// swings in community_bosses_OSRS-Araxxor-4060 / -1186 transcripts, projanim 2360 30 -> 120, heights 296 -> 50, hit +4), speed 6.
	araxxor: { seq: 11479, proj: 1622, launch: 0, flight: 4, delay: 30, cycles: 120, sh: 69, eh: 50, slope: 35, progress: 62, impact: 1625, impactH: 50, land: 4, style: 'magic', speed: 6 },
	// Hueycoatl rain: the head casts 11671 and a feather falls on the player 4 ticks on (hueycoatl/data.ts RAIN), speed 18.
	hueycoatl: { seq: 11671, land: 9, style: 'magic', speed: 18 },
	// Fortis Colosseum's Minotaur (the slot's npc, colosseum/data.ts MONSTERS.minotaur): crush 10843, the hit a tick on, speed 5.
	colosseum: { seq: 10843, land: 1, style: 'melee', speed: 5 },
};
const DEFAULT_KILL = { land: 2 };
// What players pray at the bosses with no row above (the wiki's strategy pages); any other boss: melee.
const BOSS_PRAY = {
	'npc:11278': 'magic', // Nex
	'npc:319': 'magic', // Corporeal Beast
	'kalphite-queen': 'magic',
	'npc:239': 'magic', // King Black Dragon: his breath
	whisperer: 'missiles',
	leviathan: 'missiles',
	verzik: 'magic',
	'npc:2266': 'magic', // Dagannoth Prime
	'npc:2265': 'missiles', // Dagannoth Supreme
	'npc:494': 'magic', // Kraken
	'npc:499': 'magic', // Thermonuclear smoke devil
	hunllef: 'missiles',
	'npc:9021': 'missiles',
};
// Attack speeds of the bosses with no row above, from their sim encounters (data.ts ATTACK_SPEED / combat attackSpeed).
const BOSS_SPEED = {
	amoxliatl: 8,
	sol: 7, // a spear's cooldown before 75% (sol/data.ts COOLDOWN)
	'npc:5887': 7, // Abyssal Sire
	'npc:5779': 4, // Giant Mole
	'npc:7416': 6, // Obor
	'npc:6615': 4, // Scorpia
	'npc:6611': 6, // Vet'ion
	'npc:11993': 6, // Calvar'ion
	'npc:13011': 6, // the Moons
	'npc:12596': 7, // Royal Titans
	'npc:7888': 6, // Grotesque Guardians
	'npc:8633': 3, // The Mimic
};
const speedOf = slot => BOSS_KILLS[slot]?.speed || BOSS_SPEED[slot] || 5;
// The tick of a boss's i-th hit from `first`: a boss firing volleys (the Whisperer) fires `volley` shots on
// consecutive ticks, one volley every `speed` ticks.
const hitTick = (slot, first, i) => {
	const v = BOSS_KILLS[slot]?.volley || 1;
	return first + Math.floor(i / v) * speedOf(slot) + (i % v);
};
// A boss projectile at `who` (a boss row or a MECH_STYLE entry).
const bossShot = (k, who) => ({
	id: k.proj,
	to: who,
	ticks: k.flight ?? 2,
	...(k.delay ? { delay: k.delay } : {}),
	...(k.sh !== undefined ? { startHeight: k.sh, endHeight: k.eh, slope: k.slope ?? 0 } : {}),
	...(k.progress !== undefined ? { progress: k.progress } : {}),
	...(k.cycles ? { cycles: k.cycles } : {}),
});
// One boss attack on `who` from tick `at`: the swing, its projectile and impact, and the hit on `who` (null = none),
// all wrapped into a loop of `loop` ticks. Returns the tick the hit lands (unwrapped).
const strike = (steps, at, slot, who, amount, loop = Infinity) => {
	const k = BOSS_KILLS[slot] || DEFAULT_KILL;
	const wrap = t => t % loop;
	steps.push({ at: wrap(at), actor: 'boss', seq: k.seq || 'attack' });
	if (k.proj) steps.push({ at: wrap(at + (k.launch ?? 1)), actor: 'boss', projectile: bossShot(k, who) });
	const land = at + k.land;
	if (k.impact) steps.push({ at: wrap(land), actor: who, spot: { id: k.impact, height: k.impactH ?? 92 } });
	if (amount !== null) steps.push({ at: wrap(land), actor: who, hit: { amount } });
	return land;
};

// Boss mechanics (a boss with mechanics shows them while the player fights it). The boss's own
// `seq: 'attack'` / its own numeric seqs, projectiles and mapanims from the sim's encounter data (sim/src/content/<id>/
// data.ts), never another skeleton's. No boss travels on a boss card: Brutus charges on the spot.
// Style bosses attack in more than one style, each with its own seq where the boss has one (the seq is the tell):
// the player's protect prayer follows a tick after the swing starts, right 7 times in 10 (a hit when not). `pray`: a
// boss players keep one prayer up at instead (Vorkath: Protect from Magic, her ranged spike lands through it).
// Per style (or a list of variants, one picked per swing): `seq`, `cast` a spotanim on the boss (`castH` high),
// `proj` (`launch` ticks in, `delay` cycles, `flight` ticks, `sh` / `eh` heights), `tile` a mapanim on the player's
// tile `tileAt` ticks in, `impact` on the player, `land` ticks from the swing to the hit. Ids and ticks from the
// sim's fight data.
const MECH_STYLE = {
	// Jad rears up for magic and slams down for ranged; both are read 3 ticks in and land on the 5th.
	jad: {
		magic: { seq: 2656, proj: 448, launch: 3, flight: 2, ...SHOT.jad, cast: 447, castH: 512, castAt: 3, also: [{ proj: 449, delay: 6 }, { proj: 450, delay: 10 }], impact: 157, impactH: 0, land: 5 },
		missiles: { seq: 2652, tile: 451, tileAt: 3, impact: 157, impactH: 0, land: 5 },
	},
	'kree-arra': {
		missiles: { seq: 6980, proj: 1199, launch: 0, flight: 3, ...SHOT.kree },
		magic: { seq: 6980, proj: 1200, launch: 0, flight: 3, ...SHOT.kree },
	},
	cerberus: {
		missiles: { proj: 1245, launch: 0, flight: 3, ...SHOT.cerberusRanged, impact: 1244, impactH: 5 },
		magic: { proj: 1242, launch: 0, flight: 3, ...SHOT.cerberusMagic, impact: 1243, impactH: 0 },
	},
	hydra: {
		missiles: { seq: 8235, proj: 1663, launch: 0, flight: 3, ...SHOT.hydra },
		magic: { seq: 8236, proj: 1662, launch: 0, flight: 3, ...SHOT.hydra },
	},
	whisperer: {
		missiles: { seq: 10237, proj: 2444, launch: 0, flight: 3, ...SHOT.whisperer },
		magic: { seq: 10243, proj: 2445, launch: 0, flight: 3, ...SHOT.whisperer, impact: 2446, impactH: 100 },
	},
	// The Nightmare: a claw swipe, or a shot that leaves 3 ticks after her animation.
	'npc:9425': {
		melee: { seq: 8594, land: 2 },
		magic: { seq: 8595, proj: 1764, launch: 3, flight: 1, ...SHOT.nightmare, impact: 1765, impactH: 124, land: 4 },
		missiles: { seq: 8596, proj: 1766, launch: 3, flight: 1, ...SHOT.nightmare, land: 4 },
	},
	phosani: {
		melee: { seq: 8594, land: 2 },
		magic: { seq: 8595, proj: 1764, launch: 3, flight: 1, ...SHOT.nightmare, impact: 1765, impactH: 124, land: 4 },
		missiles: { seq: 8596, proj: 1766, launch: 3, flight: 1, ...SHOT.nightmare, land: 4 },
	},
	vorkath: {
		pray: 'magic',
		missiles: { seq: 7952, proj: 1477, launch: 0, flight: 2, ...SHOT.vorkath, impact: 1478, impactH: 124, land: 2 },
		magic: { seq: 7952, proj: 1479, launch: 0, flight: 2, ...SHOT.vorkath, impact: 1480, impactH: 124, land: 2 },
	},
	duke: { magic: { proj: 2434, launch: 0, flight: 4, ...SHOT.duke, impact: 2435, impactH: 0, land: 4 } },
	olm: {
		missiles: { proj: 1340, launch: 0, flight: 3, ...SHOT.olm },
		magic: { proj: 1339, launch: 0, flight: 3, ...SHOT.olm },
	},
	// Graardor (sim graardor/data.ts): his punch, or the slam (1203 on him) whose shockwave 1202 leaves 31 cycles in
	// and lands on the 2nd tick; players camp Protect from Melee and take the slams.
	graardor: {
		pray: 'melee',
		melee: { seq: 7018, land: 1 },
		missiles: { seq: 7021, cast: 1203, castH: 30, proj: 1202, launch: 1, delay: 1, flight: 1, sh: 0, eh: 0, slope: 16, progress: 200, land: 2 },
	},
	// K'ril (sim kril/data.ts): melee, or a cast (1224 on him) whose ball 1225 leaves 50 cycles in, landing 2 ticks on.
	'npc:3129': {
		pray: 'melee',
		melee: { seq: 6948, land: 1 },
		magic: { seq: 6950, cast: 1224, castH: 30, proj: 1225, launch: 1, delay: 20, flight: 1, sh: 0, eh: 0, slope: 16, progress: 155, land: 2 },
	},
	// King Black Dragon (sim kbd/data.ts): a bite or a headbutt, or one of his four breaths (51 cycles in, 172 -> 124
	// high); plain fire splats on the breath tick, the other three a tick later.
	'npc:239': {
		pray: 'magic',
		melee: [
			{ seq: 80, land: 1 },
			{ seq: 91, land: 1 },
		],
		magic: [
			{ seq: 81, proj: 393, launch: 0, delay: 51, flight: 2, sh: 172, eh: 124, slope: 15, progress: 127, land: 0 },
			{ seq: 82, proj: 395, launch: 0, delay: 51, flight: 2, sh: 172, eh: 124, slope: 15, progress: 127, land: 1 },
			{ seq: 83, proj: 394, launch: 0, delay: 51, flight: 2, sh: 172, eh: 124, slope: 15, progress: 127, land: 1 },
			{ seq: 84, proj: 396, launch: 0, delay: 51, flight: 2, sh: 172, eh: 124, slope: 15, progress: 127, land: 1 },
		],
	},
	// Kalphite Queen, grounded (sim kalphite-queen/data.ts): jaws or claws landing on the swing, spines 288 (30 cycles
	// in, a tick), or the orb (278 on her, 280 leaving 45 cycles in, 281 on the player, 3 ticks at 2 tiles).
	'kalphite-queen': {
		pray: 'magic',
		melee: [
			{ seq: 6241, land: 0 },
			{ seq: 1185, land: 0 },
		],
		missiles: { seq: 6240, proj: 288, launch: 0, delay: 30, flight: 2, sh: 30, eh: 31, slope: 20, progress: 255, land: 1 },
		magic: { seq: 1172, cast: 278, castH: 0, proj: 280, launch: 1, delay: 15, flight: 1, sh: 65, eh: 43, slope: 10, progress: 144, impact: 281, impactH: 0, land: 3 },
	},
	// Everything below is from sim content/<id>/data.ts + fight.ts; distance flights are taken at 5 tiles.
	// Doom, delve 1: one orb seq (12406), the colour is the spot (SPOT.orb ranged 3380 / magic 3379), 55 -> 205 cycles,
	// the burst (SPOT.orbImpact 2490 / 2492, height 100) only when it lands unprayed (fight.ts orbImpact).
	doom: {
		missiles: { seq: 12406, proj: 3380, launch: 0, flight: 7, delay: 55, cycles: 205, sh: 387, eh: 100, slope: 30, progress: 147, impact: 2490, impactH: 100, unprayed: true, land: 7 },
		magic: { seq: 12406, proj: 3379, launch: 0, flight: 7, delay: 55, cycles: 205, sh: 387, eh: 100, slope: 30, progress: 147, impact: 2492, impactH: 100, unprayed: true, land: 7 },
	},
	// Corrupted Hunllef (crystalline below): one attack seq 8419 for both, the style is the projectile; magic bursts 1710.
	hunllef: {
		missiles: { seq: 8419, proj: 1712, launch: 0, flight: 3, delay: 19, cycles: 64, sh: 214, eh: 124, slope: 18, progress: 0, land: 2 },
		magic: { seq: 8419, proj: 1708, launch: 0, flight: 3, delay: 19, cycles: 64, sh: 214, eh: 124, slope: 18, progress: 0, impact: 1710, impactH: 124, land: 2 },
	},
	'npc:9021': {
		missiles: { seq: 8419, proj: 1711, launch: 0, flight: 3, delay: 19, cycles: 64, sh: 214, eh: 124, slope: 18, progress: 0, land: 2 },
		magic: { seq: 8419, proj: 1707, launch: 0, flight: 3, delay: 19, cycles: 64, sh: 214, eh: 124, slope: 18, progress: 0, impact: 1709, impactH: 124, land: 2 },
	},
	// Leviathan (leviathan/data.ts ORB): the first volley is magic / ranged orbs, 30 -> 150 cycles, the launch spot on
	// him (2486 / 2484) with the start seq 10278, the hit 5 ticks on.
	leviathan: {
		missiles: { seq: 10278, cast: 2484, castH: 0, proj: 2487, launch: 0, flight: 5, delay: 30, cycles: 150, sh: 550, eh: 100, slope: 30, progress: 124, land: 5 },
		magic: { seq: 10278, cast: 2486, castH: 0, proj: 2489, launch: 0, flight: 5, delay: 30, cycles: 150, sh: 550, eh: 100, slope: 30, progress: 124, land: 5 },
	},
	// Venenatis and Spindel: ranged 9989 / magic 9990, the burst (2357 height 30 / 2359 height 90) only on a damaging hit.
	venenatis: {
		missiles: { seq: 9989, proj: 2356, launch: 0, flight: 2, delay: 25, cycles: 35, sh: 150, eh: 90, slope: 14, progress: 48, impact: 2357, impactH: 30, unprayed: true, land: 1 },
		magic: { seq: 9990, proj: 2358, launch: 0, flight: 2, delay: 25, cycles: 35, sh: 150, eh: 124, slope: 14, progress: 48, impact: 2359, impactH: 90, unprayed: true, land: 1 },
	},
	'npc:11998': {
		missiles: { seq: 9989, proj: 2356, launch: 0, flight: 2, delay: 25, cycles: 35, sh: 150, eh: 90, slope: 14, progress: 48, impact: 2357, impactH: 30, unprayed: true, land: 1 },
		magic: { seq: 9990, proj: 2358, launch: 0, flight: 2, delay: 25, cycles: 35, sh: 150, eh: 124, slope: 14, progress: 48, impact: 2359, impactH: 90, unprayed: true, land: 1 },
	},
	// Callisto / Artio: melee 10012, ranged 10013 (stomp spot 2349 on him, shot 2350, burst 2351; callisto/data.ts).
	callisto: {
		melee: { seq: 10012, land: 0 },
		missiles: { seq: 10013, cast: 2349, castH: 0, proj: 2350, launch: 0, flight: 2, delay: 30, cycles: 60, sh: 0, eh: 40, slope: 10, progress: 50, impact: 2351, impactH: 0, land: 2 },
	},
	'npc:11992': {
		melee: { seq: 10012, land: 0 },
		missiles: { seq: 10013, cast: 2349, castH: 0, proj: 2350, launch: 0, flight: 2, delay: 30, cycles: 60, sh: 0, eh: 40, slope: 10, progress: 50, impact: 2351, impactH: 0, land: 2 },
	},
	// Bryophyta: melee 4658 or the earth blast 7173 (139, burst 140 at 124; 51 -> 46 + 10 a tile, floor(end / 30) ticks).
	'npc:8195': {
		melee: { seq: 4658, land: 0 },
		magic: { seq: 7173, proj: 139, launch: 0, flight: 4, delay: 51, cycles: 96, sh: 172, eh: 124, slope: 16, progress: 64, impact: 140, impactH: 124, land: 3 },
	},
	// Chaos Elemental: cast 3149 with the spell's own cast / travel / impact (Discord 556-558, Madness 550-552).
	'npc:2054': {
		magic: [
			{ seq: 3149, cast: 556, castH: 320, proj: 557, launch: 0, flight: 3, delay: 40, cycles: 80, sh: 320, eh: 128, slope: 16, progress: 64, impact: 558, impactH: 128, land: 2 },
			{ seq: 3149, cast: 550, castH: 320, proj: 551, launch: 0, flight: 3, delay: 40, cycles: 80, sh: 320, eh: 128, slope: 16, progress: 64, impact: 552, impactH: 128, land: 2 },
		],
	},
	// Corporeal Beast's two aimed spells: 1680 -> 316 and 1681 -> 314; players camp Protect from Magic.
	'npc:319': {
		pray: 'magic',
		magic: [
			{ seq: 1680, proj: 316, launch: 0, flight: 3, delay: 21, cycles: 71, sh: 190, eh: 124, slope: 10, progress: 127, land: 2 },
			{ seq: 1681, proj: 314, launch: 0, flight: 3, delay: 21, cycles: 71, sh: 190, eh: 124, slope: 10, progress: 127, land: 2 },
		],
	},
	// Scurrius: melee 10693, fur ball 10694 (2642, burst 2643) and bolt 10696 (2640, burst 2641, 2638 on him), 30 -> 120 cycles, hit 4 ticks on.
	scurrius: {
		melee: { seq: 10693, land: 0 },
		missiles: { seq: 10694, proj: 2642, launch: 0, flight: 4, delay: 30, cycles: 120, sh: 200, eh: 100, slope: 40, progress: 0, impact: 2643, impactH: 100, land: 4 },
		magic: { seq: 10696, cast: 2638, castH: 0, proj: 2640, launch: 0, flight: 4, delay: 30, cycles: 120, sh: 200, eh: 100, slope: 40, progress: 0, impact: 2641, impactH: 100, land: 4 },
	},
	// Shellbane Gryphon: melee 12552, ranged 12554 (3459, burst 3460 at 124; 34 -> 60 cycles, hit 2 ticks on).
	'npc:14860': {
		melee: { seq: 12552, land: 0 },
		missiles: { seq: 12554, proj: 3459, launch: 0, flight: 2, delay: 34, cycles: 60, sh: 390, eh: 124, slope: 10, progress: 128, impact: 3460, impactH: 124, land: 2 },
	},
	// Phantom Muspah: melee 9920; ranged 9922 (2329, burst 2293, 26 -> 60 cycles); magic 9918 (charge 2319 on it, the ball 2327
	// leaves 2 ticks on, 24 -> 54 cycles, burst 2328 at 124, the hit 4 ticks on).
	'npc:12077': {
		melee: { seq: 9920, land: 1 },
		missiles: { seq: 9922, proj: 2329, launch: 0, flight: 2, delay: 26, cycles: 60, sh: 130, eh: 100, slope: 5, progress: 244, impact: 2293, impactH: 0, land: 2 },
		magic: { seq: 9918, cast: 2319, castH: 0, proj: 2327, launch: 2, flight: 2, delay: 24, cycles: 54, sh: 400, eh: 96, slope: 5, progress: 0, impact: 2328, impactH: 124, land: 4 },
	},
	// Hespori: two bolts 8224 (1639, 30 -> 60 and 55 -> 85 cycles) or the magic ball 8223 (1640, 90 -> 120, burst 1641 at 124, 4 ticks).
	'npc:8583': {
		missiles: { seq: 8224, proj: 1639, launch: 0, flight: 2, delay: 30, cycles: 60, sh: 98, eh: 58, slope: 8, progress: 64, also: [{ proj: 1639, delay: 55, cycles: 85, flight: 3 }], land: 2 },
		magic: { seq: 8223, proj: 1640, launch: 0, flight: 4, delay: 90, cycles: 120, sh: 340, eh: 158, slope: 8, progress: 64, impact: 1641, impactH: 124, land: 4 },
	},
	// Nex, one cast seq a phase (nex/data.ts NEX_FLIGHT, 6 tiles out): smoke 1997 (burst 1998), blood 2000 (2001) and ice 2004
	// (2005) with the second cast seq 9188, shadow's ranged 1999 (no burst).
	'npc:11278': {
		magic: [
			{ seq: 9189, proj: 1997, launch: 0, flight: 4, delay: 46, cycles: 96, sh: 100, eh: 96, slope: 5, progress: 84, impact: 1998, impactH: 0, land: 3 },
			{ seq: 9188, proj: 2000, launch: 0, flight: 4, delay: 46, cycles: 96, sh: 50, eh: 40, slope: 5, progress: 84, impact: 2001, impactH: 0, land: 3 },
			{ seq: 9188, proj: 2004, launch: 0, flight: 4, delay: 46, cycles: 96, sh: 60, eh: 50, slope: 5, progress: 84, impact: 2005, impactH: 0, land: 3 },
		],
		missiles: { seq: 9189, proj: 1999, launch: 0, flight: 4, delay: 46, cycles: 96, sh: 140, eh: 130, slope: 5, progress: 84, land: 3 },
	},
	// Verzik P3 (verzik/fight.ts auto: 75% the same style as the last, 50 / 50 otherwise): magic 8124 + 1594, ranged 8125 + 1593.
	verzik: {
		magic: { seq: 8124, proj: 1594, launch: 0, flight: 5, delay: 53, cycles: 128, sh: 400, eh: 100, slope: 20, progress: 0, land: 4 },
		missiles: { seq: 8125, proj: 1593, launch: 0, flight: 5, delay: 62, cycles: 137, sh: 400, eh: 100, slope: 20, progress: 0, land: 5 },
	},
	// Yama (yama/fight.ts auto): magic (fire) and ranged (shadow) are one seq 12144, the cast spot on him 30 cycles in
	// (3246 / 3243), the strike spot on the player at once (3247 / 3244), the hit 3 ticks on. No projectile.
	yama: {
		magic: { seq: 12144, cast: 3246, castH: 0, castAt: 1, impact: 3247, impactH: 0, impactAt: 0, land: 3 },
		missiles: { seq: 12144, cast: 3243, castH: 0, castAt: 1, impact: 3244, impactH: 0, impactAt: 0, land: 3 },
	},
	// Araxxor's distant attacks, hit 4 ticks on: magic 11479 (1622, burst 1625 at 50) or ranged 11493 (the web 2360, no burst).
	araxxor: {
		magic: { seq: 11479, proj: 1622, launch: 0, flight: 4, delay: 30, cycles: 120, sh: 69, eh: 50, slope: 35, progress: 62, impact: 1625, impactH: 50, land: 4 },
		missiles: { seq: 11493, proj: 2360, launch: 0, flight: 4, delay: 30, cycles: 120, sh: 296, eh: 50, slope: 35, progress: 0, land: 4 },
	},
	// Hueycoatl rain on the summit (hueycoatl/fight.ts rain): the head's 11671 / 11670 with its cast spot (2974 / 2971), then 4
	// ticks on a feather (2975 / 2972) falls on the player from beside him, 150 cycles from 900 to 200, the splash (2976 / 2973)
	// on the landing prayed or not. Its melee feather (11669) is left out: it would make the scene a melee one.
	hueycoatl: {
		magic: { seq: 11671, cast: 2974, castH: 0, proj: 2975, launch: 4, flight: 5, cycles: 150, sh: 900, eh: 200, slope: 80, progress: 0, fall: [-1, 1], impact: 2976, impactH: 0, land: 9 },
		missiles: { seq: 11670, cast: 2971, castH: 0, proj: 2972, launch: 4, flight: 5, cycles: 150, sh: 900, eh: 200, slope: 80, progress: 0, fall: [-1, 1], impact: 2973, impactH: 0, land: 9 },
	},
	// Zilyana: melee 6967 or magic 6970 (zilyana/fight.ts, an even pick, both from melee range; the strike spot 1196 on the
	// player 30 cycles after the cast, the hit 2 ticks on). She hits every 2 ticks, so the prayer stays on melee.
	'npc:2205': {
		pray: 'melee',
		melee: { seq: 6967, land: 0 },
		magic: { seq: 6970, impact: 1196, impactH: 0, impactAt: 1, land: 2 },
	},
};
// Ground bosses mark tiles under the player, then the hit lands; he steps off most of the time.
const MECH_GROUND = {
	// The fireball: she rears up (7960), it leaves a tick later and lands on his tile 4 ticks after that.
	vorkath: { seq: 7960, proj: 1481, fireball: true },
	// The Leviathan's roar and its debris (sim leviathan/data.ts SEQ.roar, SPOT, BREAK_DELAYS, ROCK_HIT, ROAR_CHIP):
	// a rock falls on his tile (a "stay" rock, 2477-2480, 50 cycles in, landing 7 ticks on, 20-25 if he is still
	// there), break rocks (2475 / 2476) fall about the floor 20 / 50 / 80 cycles in, and the roar chips 4-7 a tick on.
	leviathan: { seq: 10282, debris: { stay: [2477, 2478, 2479, 2480], breaks: [2475, 2476], delays: [20, 50, 80] } },
	// Only a mechanic the boss has in the game goes here. Vardorvis and Duke Sucellus had a marked row of "spikes"
	// under the player that neither fight has ("incorrect danger tiles"); they swing plainly.
};
// Brutus (sim brutus/data.ts, docs/bosses/brutus.md; Demonic Brutus shares his skeleton and seqs here).
const BRUTUS_SLOTS = new Set(['npc:15626', 'npc:15628']);
const BRUTUS = { attack: 13783, charge: 13778, stomp: 13785, dust: 3588, body: 3589 };
// The tile a fighter stands on when the boss marks tiles (not `beside`, which the scene cannot place a mark by).
const baseTile = o => (o.style === 'melee' ? [0, 0] : [-3, 2]);
// A boss the sim has step after the player (MOVERS in _travel.js) walks only while he is out of its reach
// ("they just follow the player"), so its fighter stands in its reach all fight and the boss stays home.
const followsPlayer = slot => !!MOVERS[slot] && !BRUTUS_SLOTS.has(slot) && slot !== 'wardens' && footOf(slot).scale === 1;
const hasMeleeSwing = slot => BOSS_KILLS[slot]?.style === 'melee' || 'melee' in (MECH_STYLE[slot] || {});
// A boss that swings in melee and never walks (King Black Dragon, Kalphite Queen): the player stands next to it.
const standsBeside = slot => !!slot && !MOVERS[slot] && !BRUTUS_SLOTS.has(slot) && slot !== 'wardens' && hasMeleeSwing(slot);
const tileAt = (steps, t, tilesList, erupt, hit) => {
	steps.push({ at: t, marks: { tiles: tilesList, ticks: 3 } });
	for (const tl of tilesList) steps.push({ at: t + 3, mapAnim: { id: erupt, at: tl, height: 0 } });
	if (hit !== null) steps.push({ at: t + 3, actor: 'me', hit: { amount: hit } });
};
// One mechanic beat at tick `at` (true) or nothing (false: the caller swings plainly). `pos.at` is where the player
// stands (he is walked back by bossSwings before the loop ends).
const mechBeat = (steps, r, slot, at, loop, pos, i) => {
	const st = MECH_STYLE[slot];
	if (st && at + 6 < loop && !(MECH_GROUND[slot] && (i + pos.parity) % 2 === 1)) {
		const style =
			pos.lean && r() < 0.5
				? pos.lean
				: pick(
						Object.keys(st).filter(k => k !== 'pray'),
						r,
					);
		const m = Array.isArray(st[style]) ? pick(st[style], r) : st[style];
		const land = m.land ?? 3;
		// One fixed prayer (a hit whenever the attack is another style), or the switch a tick into the swing.
		const right = st.pray ? style === st.pray : r() < 0.7;
		const wrong = ['magic', 'missiles', 'melee'].filter(k => k !== style);
		steps.push({ at, actor: 'boss', seq: m.seq || 'attack' });
		if (m.cast) steps.push({ at: at + (m.castAt ?? 0), actor: 'boss', spot: { id: m.cast, height: m.castH ?? 0 } });
		if (!st.pray) steps.push({ at: at + (land > 1 ? 1 : 0), actor: 'me', overhead: right ? style : pick(wrong, r) });
		// `fall`: the shot is not thrown by the boss but falls on the player from a tile beside him (the Hueycoatl's feather).
		if (m.proj && m.fall) steps.push({ at: at + (m.launch ?? 1), projectile: { ...bossShot(m, 'me'), from: [pos.at[0] + m.fall[0], pos.at[1] + m.fall[1]] } });
		else if (m.proj) steps.push({ at: at + (m.launch ?? 1), actor: 'boss', projectile: bossShot(m, 'me') });
		// Jad's magic is three projectiles (448, 449, 450) set off 2, 6 and 10 cycles in, one flight.
		for (const o of m.also || [])
			steps.push({ at: at + (m.launch ?? 1), actor: 'boss', projectile: bossShot({ ...m, proj: o.proj, delay: o.delay, cycles: o.cycles ?? m.cycles, flight: o.flight ?? m.flight }, 'me') });
		if (m.tile) steps.push({ at: at + m.tileAt, mapAnim: { id: m.tile, at: pos.at, height: 0 } });
		// `unprayed`: the game sends the burst only when the attack lands past the prayer (Doom's orbs, Venenatis).
		// `impactAt`: the tick the burst is sent when it is not the landing (Yama's and Zilyana's strikes ride the cast).
		if (m.impact && !(m.unprayed && right)) steps.push({ at: at + (m.impactAt ?? land), actor: 'me', spot: { id: m.impact, height: m.impactH ?? 92 } });
		steps.push({ at: at + land, actor: 'me', hit: { amount: right ? 0 : int(r, 6, HIT_CAP) } });
		return true;
	}
	const g = MECH_GROUND[slot];
	// A debris fall lands 7 ticks on and he walks back two after it.
	const span = g?.debris ? 10 : 8;
	if (!g || at + span >= loop || at < (pos.busy || 0) || (i % 2 === 0 && r() < 0.5)) return false;
	pos.busy = at + span;
	const [bx, by] = pos.at;
	const side = bx > 0 ? -3 : bx < 0 ? 3 : r() < 0.5 ? -3 : 3;
	const away = [bx + side, by];
	const dodge = r() < 0.65;
	const hit = dodge ? null : int(r, 8, HIT_CAP);
	const row = [bx - 1, bx, bx + 1].map(x => [x, by]);
	steps.push({ at, actor: 'boss', seq: g.seq });
	if (g.debris) {
		const d = g.debris;
		steps.push({ at, mapAnim: { id: pick(d.stay, r), at: pos.at, height: 0, delay: 50 } });
		steps.push({ at: at + 1, actor: 'me', hit: { amount: int(r, 4, 7) } });
		if (!dodge) steps.push({ at: at + 7, actor: 'me', hit: { amount: int(r, 20, 25) } });
		// Break rocks on the floor in view (the game's 11-30 cover the whole room), off his tiles and the boss.
		const f = fightFacts(slot);
		const his = new Set([pos.at, away, ...range(Math.min(bx, bx + side), Math.max(bx, bx + side)).map(x => [x, by])].map(tileKey));
		const floor = range(-7, 7)
			.flatMap(x => range(-3, 5).map(y => [x, y]))
			.filter(tl => !his.has(tileKey(tl)) && !inside(tl, [0, 0], f.half, f.depth));
		for (const tl of shuffled(floor, r).slice(0, int(r, 8, 14))) {
			steps.push({ at, mapAnim: { id: pick(d.breaks, r), at: tl, height: 0, delay: pick(d.delays, r) } });
		}
		if (dodge) steps.push({ at: at + 2, actor: 'me', move: { to: away, run: true } });
		if (dodge) steps.push({ at: at + 9, actor: 'me', move: { to: pos.at, run: true } });
		return true;
	}
	if (g.fireball) {
		// One ball onto the tile he stands on (heights and slope from the sim's flight), marked until it lands.
		steps.push({
			at: at + 1,
			actor: 'boss',
			projectile: { id: g.proj, to: pos.at, ticks: 4, startHeight: 340, endHeight: 38, slope: 46, progress: 128 },
		});
		steps.push({ at: at + 1, marks: { tiles: [pos.at], ticks: 4 } });
		if (hit !== null) steps.push({ at: at + 5, actor: 'me', hit: { amount: hit } });
	} else tileAt(steps, at + 1, row, g.erupt, hit);
	if (dodge) steps.push({ at: at + 2, actor: 'me', move: { to: away, run: true } });
	if (dodge) steps.push({ at: at + 7, actor: 'me', move: { to: pos.at, run: true } });
	return true;
};

// Brutus's fight as the game plays it (sim brutus/data.ts, from R / RS recordings), with the player on the tile in
// front of him whatever his style (a bow or staff works from there too). Basics (13783) every 5 ticks, landing on the
// swing (max 3); after 2 basics the charge, played on the spot (a boss that travels and walks home looks
// silly): growl (13778), the strip toward the player marked, 4 ticks later it lands (3589 on him, 3588 over the
// strip), a 17-19 to a player still in it. Next slot 8 ticks after it lands; 4 basics, then a set of three
// stomps (13785) 8 ticks apart, each landing 4 ticks on (3589 on him, 3588 on the 3 tiles of the player's side, 17-19
// to a player still on one); next slot 8 ticks after the last. The loop ends there, so it repeats in step.
// Returns the loop length.
const brutusFight = (steps, r, o, slot) => {
	const p = profileOf(o);
	const special = () => int(r, 17, 19);
	const dodged = () => r() < 0.65;
	const busy = new Set(); // ticks he may not swing on (stepping, or the boss out of reach)
	const hold = (a, b) => range(a, b).forEach(t => busy.add(t));
	const basic = t => {
		steps.push({ at: t, actor: 'boss', seq: BRUTUS.attack });
		steps.push({ at: t, actor: 'me', hit: { amount: r() < 0.6 ? 0 : int(r, 1, 3) } });
	};
	[1, 6].forEach(basic);
	// The charge on his own tile: the strip toward the player (who stands in front) is marked, then dust over it.
	const c = 11;
	const lane = range(0, 3).flatMap(y => [-1, 0, 1].map(x => [x, y]));
	steps.push({ at: c, actor: 'boss', seq: BRUTUS.charge });
	steps.push({ at: c + 1, marks: { tiles: lane, ticks: 3 } });
	steps.push({ at: c + 4, actor: 'boss', spot: { id: BRUTUS.body, height: 60 } });
	for (const tl of lane) steps.push({ at: c + 4, mapAnim: { id: BRUTUS.dust, at: tl, height: 0 } });
	// Busy ticks round each of his steps: no swing on the tick before, on or after one.
	if (dodged()) {
		const side = r() < 0.5 ? -2 : 2;
		steps.push({ at: c + 2, actor: 'me', move: { to: [side, 0], run: true, click: false } });
		steps.push({ at: c + 5, actor: 'me', move: { to: [0, 0], run: true, click: false } });
		hold(c + 1, c + 6);
	} else steps.push({ at: c + 4, actor: 'me', hit: { amount: special() } });
	const after = c + 4 + 8;
	[0, 1, 2, 3].forEach(i => basic(after + i * 5));
	// The stomp set: the 3 tiles along his front (the player's side).
	const stomp0 = after + 4 * 5;
	const front = [-1, 0, 1].map(x => [x, 0]);
	for (let i = 0; i < 3; i++) {
		const s = stomp0 + i * 8;
		steps.push({ at: s, actor: 'boss', seq: BRUTUS.stomp });
		steps.push({ at: s + 1, marks: { tiles: front, ticks: 3 } });
		steps.push({ at: s + 4, actor: 'boss', spot: { id: BRUTUS.body, height: 60 } });
		for (const tl of front) steps.push({ at: s + 4, mapAnim: { id: BRUTUS.dust, at: tl, height: 0 } });
		if (dodged()) {
			// One tile back off the row, back in front the tick after it lands.
			steps.push({ at: s + 2, actor: 'me', move: { to: [0, 1], click: false } });
			steps.push({ at: s + 5, actor: 'me', move: { to: [0, 0], click: false } });
			hold(s + 1, s + 3);
			hold(s + 4, s + 6);
		} else steps.push({ at: s + 4, actor: 'me', hit: { amount: special() } });
	}
	const loop = stomp0 + 2 * 8 + 4 + 8 - 1; // the next slot (8 after the last stomp lands) is the loop's first basic
	// His own swings every weapon speed, never on a busy tick (the next one free instead).
	const first = int(r, 0, 1);
	for (let t = first; ; t += p.speed) {
		while (busy.has(t)) t++;
		// The last one leaves a whole weapon cycle before the next loop's first.
		if (t + p.speed > loop + first) break;
		attack(steps, r, p, t, loop);
	}
	return loop;
};

// Bosses whose card plays the fight's own clock (the attacks on the real ticks, the arena's npcs and
// objects, a random stage of the fight each showing). Each takes (steps, r, o, slot) and returns { loop, start, and
// any overhead, actors, locs, decor of its own }. Ids, ticks and tiles from the sim's fight data (sim/src/content/<id>/
// data.ts, fight.ts) and its boss docs, read there from recordings.
const prot = style => (style === 'ranged' ? 'missiles' : style);
const inBox = ([x, y], x0, x1, y0, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// The Whisperer (whisperer/data.ts SHOTS, SHOT_FLIGHT, volleyGap, volleyPattern, TENTACLE; fight.ts volley): a volley
// is three shots on consecutive ticks, each its own seq (two per style, in turn), landing 3 ticks on, a magic one with
// its burst on the player; a volley starts every 10 ticks, 8 below half her hitpoints, its styles by her hitpoints
// (AAA from 80%, AAB below, ABA below 30%; A drawn per volley). Two ticks after the last shot her tentacles rise 4
// tiles out from the player's tile on the diagonals (or the straight lines, below 55% half the time), lash the next
// tick, splash along their lines to his tile the tick after and hit the tile he ended that tick on: he steps off it.
// A player beside her gets her melee instead: two hits on the swing tick and the next, the next attack 5 ticks on.
// Scene tiles: her 3 x 3 is x -1..1, y -3..-1.
const WHISPERER = {
	ranged: { seqs: [10237, 10238], proj: 2444 },
	magic: { seqs: [10243, 10244], proj: 2445, impact: 2446, impactH: 100 },
	melee: 10234,
	shot: { flight: 3, cycles: 90, ...SHOT.whisperer },
	land: 3,
	tentacle: { npc: 12208, spawn: 10263, attack: 10266, rise: 2452, lash: 2454, splash: [2450, 2449, 2448, 2447], reach: 4, damage: 20 },
	// [volley pattern, ticks between volleys, share of tentacle waves that are a +]: above 80%, 55-80%, 30-50%, below 30%.
	stages: [
		['AAA', 10, 0],
		['AAB', 10, 0],
		['AAB', 8, 0.5],
		['ABA', 8, 0.5],
	],
	x: [
		[-1, -1],
		[-1, 1],
		[1, -1],
		[1, 1],
	],
	plus: [
		[-1, 0],
		[1, 0],
		[0, -1],
		[0, 1],
	],
};
const whispererFight = (steps, r, o) => {
	const W = WHISPERER;
	const p = profileOf(o);
	if (o.style === 'melee') {
		const loop = 40;
		for (let t = 1; t < loop - 1; t += 5) {
			steps.push({ at: t, actor: 'boss', seq: W.melee });
			const amount = int(r, 0, 25); // under Protect from Melee (data.ts MELEE prayed)
			steps.push({ at: t, actor: 'me', hit: { amount } });
			steps.push({ at: t + 1, actor: 'me', hit: { amount } });
		}
		attackRun(steps, r, p, loop, { start: int(r, 0, p.speed - 1) });
		return { loop, start: [0, 0], overhead: 'melee' };
	}
	const [pattern, gap, plusShare] = pick(W.stages, r);
	const volleys = 4;
	const loop = volleys * gap;
	const home = baseTile(o);
	const actors = [];
	const tentacleOf = new Map();
	const skip = new Set();
	let last = null;
	for (let v = 0; v < volleys; v++) {
		const at0 = v * gap;
		const a = r() < 0.5 ? 'ranged' : 'magic';
		[...pattern].forEach((c, k) => {
			const style = c === 'A' ? a : a === 'ranged' ? 'magic' : 'ranged';
			const s = W[style];
			const t = at0 + k;
			const land = t + W.land;
			steps.push({ at: t, actor: 'boss', seq: s.seqs[k % 2] });
			steps.push({ at: t, actor: 'boss', projectile: bossShot({ proj: s.proj, ...W.shot }, 'me') });
			// His prayer follows each shot, up the tick before it lands; now and then a switch comes a tick late.
			const late = last !== null && style !== last && r() < 0.15;
			if (style !== last) steps.push({ at: land - (late ? 0 : 1), actor: 'me', overhead: prot(style) });
			if (s.impact) steps.push({ at: land, actor: 'me', spot: { id: s.impact, height: s.impactH } });
			steps.push({ at: land, actor: 'me', hit: { amount: late ? int(r, 6, HIT_CAP) : 0 } });
			last = style;
		});
		// The tentacles, round the tile he stands on; one whose 3 x 3 would lie on her does not rise.
		const T = at0 + pattern.length - 1 + 2;
		const plus = r() < plusShare;
		const lines = [];
		const up = [];
		for (const d of plus ? W.plus : W.x) {
			const c = [home[0] + d[0] * W.tentacle.reach, home[1] + d[1] * W.tentacle.reach];
			if (Math.abs(c[0]) <= 2 && c[1] >= -4 && c[1] <= 0) continue;
			const id = `tentacle${d[0]}${d[1]}`.replace(/-/g, 'm');
			if (!tentacleOf.has(id)) {
				tentacleOf.set(id, true);
				actors.push({ id, npc: W.tentacle.npc, at: c, hidden: true, face: 'me', fit: false });
			}
			up.push(id);
			for (let k = 0; k < W.tentacle.reach; k++) lines.push({ k, at: [home[0] + d[0] * k, home[1] + d[1] * k] });
		}
		if (!up.length) continue;
		steps.push({ at: T, show: up });
		for (const id of up) {
			steps.push({ at: T, actor: id, seq: W.tentacle.spawn, spot: { id: W.tentacle.rise, height: 0 } });
			steps.push({ at: T + 1, actor: id, seq: W.tentacle.attack, spot: { id: W.tentacle.lash, height: 0 } });
		}
		for (const l of lines) {
			steps.push({ at: T + 2, mapAnim: { id: W.tentacle.splash[W.tentacle.reach - 1 - l.k], at: l.at, height: 0, delay: 5 * (W.tentacle.reach - l.k) } });
		}
		if (T + 4 < loop) steps.push({ at: T + 4, hide: up });
		// He steps off his tile as they lash (off the lines: straight off a diagonal X, diagonally off a +) and back
		// once they have hit; now and then he is caught.
		if (r() < 0.85) {
			const side = plus ? [home[0] - 1, home[1] + 1] : [home[0] - 1, home[1]];
			const back = gap === 8 ? T + 3 : T + 4;
			steps.push({ at: T + 1, actor: 'me', move: { to: side, click: false } });
			steps.push({ at: back, actor: 'me', move: { to: home, click: false } });
			for (const m of [T + 1, back]) [m - 1, m].forEach(x => skip.add(x));
		} else steps.push({ at: T + 3, actor: 'me', hit: { amount: W.tentacle.damage } });
	}
	attackRun(steps, r, p, loop, { start: int(r, 0, p.speed - 1), skip });
	return { loop, start: home, overhead: prot(last), actors };
};

// Sol Heredit (sol/data.ts, patterns.ts, fight.ts, docs/bosses/sol.md): spear 10883 or shield 10885, every tile of the
// attack's pattern erupting 3 ticks on (2669-2671, 2 cycles a ring out from his centre), decided by the tile the player
// stands on at the end of the tick before; a spear after a spear takes the other pattern, likewise a shield; spear 7 /
// shield 6 ticks to the next action, a tick less below 75%. Specials from 90%: the triple (short 10887 + 2668, hits 3,
// 6, 9 ticks on for 15, 25, 35; long below 50%: 10886 + 2667, 3, 6, 10 for 15, 30, 45), blocked by Protect from Melee
// clicked on the hit tick and off the next; the grapple below 75% (10884, parried 4 ticks on with 4177). Each stage
// adds a light-beam crystal on an edge (up to 4; 12824) that crawls a tile every 2 ticks along it, and all charge
// together (10801, 2689-2692 over its row or column) and fire 4 ticks later (10802, 2693-2696, 2697 on the far wall):
// every 30-48 ticks, 11-19 in the enrage; molten sand (50746) where the stages' beams fell. Totemic (12825, below 50%):
// the totem beside him sends 2687 at him every 6 ticks. The 48 shields round the floor stand from the start (the
// row toward the viewer left out: the arena cuts away what stands between the camera and him).
// Scene tiles = map (x - 1825, 3107 - y): the floor x -7..6, y -6..7 less its corners; his 5 x 5 is x -2..2, y -5..-1;
// his centre (0, -3). The player fights on his front row and dodges back.
const SOL = {
	spear: 10883,
	shield: 10885,
	grapple: 10884,
	aoe: [2669, 2670, 2671],
	triple: {
		short: { seq: 10887, spot: 2668, offsets: [3, 6, 9], damage: [15, 25, 35] },
		long: { seq: 10886, spot: 2667, offsets: [3, 6, 10], damage: [15, 30, 45] },
	},
	cooldown: { spear: [7, 6], shield: [6, 5], grapple: [7, 7], short: [12, 11], long: [12, 12] },
	parry: 4177,
	crystal: { npc: 12824, charge: 10801, fire: 10802, chargeSpot: 2689, fireSpot: 2693, impact: 2697, height: 128 },
	totem: { npc: 12825, seq: 10828, proj: 2687, every: 6 },
	sand: 50746,
	shields: [50753, 50754, 50755, 50756, 50757, 50758],
	centre: [0, -3],
};
const solFloor = ([x, y]) => x >= -7 && x <= 6 && y >= -6 && y <= 7 && !((x === -7 || x === 6) && (y === -6 || y === 7));
const solUnder = ([x, y]) => Math.abs(x) <= 2 && y >= -5 && y <= -1;
// The hit tiles of a spear / shield with the player on his front side (patterns.ts patternTiles, direction S).
const solPattern = (style, variant) => {
	const out = [];
	const c = SOL.centre;
	for (let y = -6; y <= 7; y++)
		for (let x = -7; x <= 6; x++) {
			const t = [x, y];
			if (!solFloor(t)) continue;
			const d = chebyshev(t, c);
			if (style === 'shield') {
				if (d !== 3 + variant) out.push(t);
			} else if (solUnder(t) || (y === 0 && Math.abs(x) <= 2) || (y >= 1 && (variant === 1 ? [-1, 1] : [-2, 0, 2]).includes(x))) out.push(t);
		}
	return out;
};
// Where each edge's crystal spawns and the span it crawls ([fixed axis value, along from, along to]); `beam` = its
// beam spotanims' offset from 2689 / 2693 (recorded: one per edge, the seq pointing the model the beam's way; map axes,
// as this arena is seen from the south).
const SOL_EDGES = {
	north: { axis: 'y', at: -6, spawn: [-6, -4], span: [-6, 5], beam: 0 },
	south: { axis: 'y', at: 7, spawn: [-6, -4], span: [-6, 5], beam: 2 },
	west: { axis: 'x', at: -7, spawn: [4, 6], span: [-5, 6], beam: 3 },
	east: { axis: 'x', at: 6, spawn: [4, 6], span: [-5, 6], beam: 1 },
};
const solFight = (steps, r, o) => {
	const S = SOL;
	const p = profileOf(o);
	const stage = int(r, 0, 5);
	const low = stage >= 2 ? 1 : 0;
	// His actions, back to back from tick 0; the loop ends when the next would be due.
	const actions = [];
	const specialAt = stage ? int(r, 2, 4) : -1;
	let t = 0;
	let prev = null;
	for (let i = 0; t < 38; i++) {
		if (i === specialAt) {
			const kind = stage >= 2 && r() < 0.5 ? 'grapple' : stage >= 3 ? 'long' : 'short';
			actions.push({ at: t, kind });
			t += S.cooldown[kind][low];
			prev = null;
			continue;
		}
		const style = r() < 0.55 ? 'spear' : 'shield';
		const variant = prev && prev.style === style ? 3 - prev.variant : 1;
		prev = { style, variant };
		actions.push({ at: t, kind: style, variant, tiles: solPattern(style, variant) });
		t += S.cooldown[style][low];
	}
	const loop = t;
	// Crystals: one per stage up to 4, each somewhere along its edge, crawling out and back over the loop.
	const actors = [];
	const crystals = shuffled(Object.keys(SOL_EDGES), r)
		.slice(0, Math.min(stage, 4))
		.map((edge, k) => {
			const e = SOL_EDGES[edge];
			const along = int(r, e.span[0], e.span[1]);
			const at = e.axis === 'y' ? [along, e.at] : [e.at, along];
			const id = `crystal${k}`;
			actors.push({ id, npc: S.crystal.npc, at, fit: false });
			return { id, k, e, along, dir: r() < 0.5 ? -1 : 1 };
		});
	// Charges: phases 1-4 every 30-48 ticks, the enrage every 11-19.
	const charges = [];
	if (crystals.length)
		for (let c = stage === 5 ? int(r, 2, 8) : int(r, 4, Math.max(4, loop - 10)); c + 5 < loop; c += stage === 5 ? int(r, 11, 19) : int(r, 30, 48)) charges.push(c);
	const charging = new Set(charges.flatMap(c => range(c, c + 4)));
	const crawlTicks = range(1, loop - 1).filter(x => x % 2 === 1 && !charging.has(x));
	const posAt = new Map();
	for (const cr of crystals) {
		// Out for half the crawl steps (turning back at the edge's ends), then the same tiles back home.
		const half = Math.floor(crawlTicks.length / 2);
		const trail = [cr.along];
		let a = cr.along;
		let dir = cr.dir;
		for (let i = 0; i < half; i++) {
			if (a + dir < cr.e.span[0] || a + dir > cr.e.span[1]) dir = -dir;
			a += dir;
			trail.push(a);
		}
		const seq = [...trail.slice(1), ...trail.slice(0, -1).reverse()];
		const tile = v => (cr.e.axis === 'y' ? [v, cr.e.at] : [cr.e.at, v]);
		const pos = new Array(loop).fill(null);
		let cur = cr.along;
		let n = 0;
		for (let x = 0; x < loop; x++) {
			if (crawlTicks.includes(x) && n < seq.length) {
				cur = seq[n++];
				steps.push({ at: x, actor: cr.id, move: { to: tile(cur), click: false } });
			}
			pos[x] = cur;
		}
		posAt.set(cr.id, { pos, tile });
	}
	// A crystal's beam: its row or column across the floor, from the tile beside it to the far wall.
	const beamOf = (cr, at) => {
		const { pos, tile } = posAt.get(cr.id);
		const from = tile(pos[at]);
		const line = range(-7, 7)
			.map(v => (cr.e.axis === 'y' ? [from[0], v] : [v, from[1]]))
			.filter(b => solFloor(b) && !(b[0] === from[0] && b[1] === from[1]))
			.sort((a, b) => chebyshev(a, from) - chebyshev(b, from));
		return { from, line };
	};
	const beams = new Map(); // fire tick -> beam tiles
	for (const c of charges) {
		const hit = [];
		for (const cr of crystals) {
			const { from, line } = beamOf(cr, c);
			steps.push({ at: c, actor: cr.id, seq: S.crystal.charge });
			steps.push({ at: c + 4, actor: cr.id, seq: S.crystal.fire });
			for (const b of line) {
				const delay = 3 * chebyshev(b, from);
				steps.push({ at: c, mapAnim: { id: S.crystal.chargeSpot + cr.e.beam, at: b, height: S.crystal.height, delay } });
				steps.push({ at: c + 4, mapAnim: { id: S.crystal.fireSpot + cr.e.beam, at: b, height: S.crystal.height, delay } });
			}
			// The impact on the wall tile past the last beam tile, with that tile's delay.
			const far = line[line.length - 1];
			const wall = [far[0] + Math.sign(far[0] - from[0]), far[1] + Math.sign(far[1] - from[1])];
			steps.push({ at: c + 4, mapAnim: { id: S.crystal.impact, at: wall, height: S.crystal.height, delay: 3 * chebyshev(far, from) } });
			hit.push(...line);
		}
		beams.set(c + 4, hit);
	}
	// Molten sand where the earlier stages' beams fell, clear of where he fights.
	const decor = [];
	const sand = new Set();
	const spots = shuffled(
		range(-7, 6).flatMap(x => range(-6, 7).map(y => [x, y])).filter(u => solFloor(u) && !solUnder(u) && !inBox(u, -3, 3, 0, 2)),
		r,
	);
	for (const u of spots.slice(0, Math.min(30, stage * int(r, 4, 6)))) {
		sand.add(tileKey(u));
		decor.push({ loc: S.sand, at: u, rotation: int(r, 0, 3) });
	}
	// The shield ring (sol data.ts shieldRing): west and east columns, the north row.
	let si = 0;
	for (let y = -5; y <= 6; y++) {
		decor.push({ loc: S.shields[si++ % 6], at: [-8, y], rotation: 2 });
		decor.push({ loc: S.shields[si++ % 6], at: [7, y], rotation: 0 });
	}
	for (let x = -6; x <= 5; x++) decor.push({ loc: S.shields[si++ % 6], at: [x, -7], rotation: 3 });
	// His attacks; the player's tiles dodge them (decided by the tile he stands on at the end of the tick before).
	const erupt = new Map(); // tick -> hit tiles
	const busy = new Set(); // ticks the player does not attack (a parry)
	for (const a of actions) {
		if (a.kind === 'spear' || a.kind === 'shield') {
			steps.push({ at: a.at, actor: 'boss', seq: S[a.kind] });
			for (const u of a.tiles) steps.push({ at: a.at + 3, mapAnim: { id: pick(S.aoe, r), at: u, height: 0, delay: 2 * chebyshev(u, S.centre) } });
			erupt.set(a.at + 3, new Set(a.tiles.map(tileKey)));
		} else if (a.kind === 'grapple') {
			steps.push({ at: a.at, actor: 'boss', seq: S.grapple });
			if (r() < 0.8) steps.push({ at: a.at + 4, actor: 'me', seq: S.parry });
			else steps.push({ at: a.at + 4, actor: 'me', hit: { amount: int(r, 4, 43) } });
			[a.at + 3, a.at + 4].forEach(x => busy.add(x));
		} else {
			const tr = S.triple[a.kind];
			steps.push({ at: a.at, actor: 'boss', seq: tr.seq, spot: { id: tr.spot, height: 0 } });
			tr.offsets.forEach((d, i) => {
				const right = r() < 0.9;
				if (right) steps.push({ at: a.at + d, actor: 'me', overhead: 'melee' });
				if (right && a.at + d + 1 < loop) steps.push({ at: a.at + d + 1, actor: 'me', overhead: null });
				steps.push({ at: a.at + d, actor: 'me', hit: { amount: right ? 0 : tr.damage[i] } });
			});
		}
	}
	const beamKeys = new Map([...beams].map(([f, list]) => [f, new Set(list.map(tileKey))]));
	const hx = int(r, -2, 2);
	const home = [hx, 0];
	const tiles = range(-2, 2)
		.flatMap(x => range(0, 3).map(y => [x, y]))
		.filter(u => !sand.has(tileKey(u)));
	const danger = (tick, u) => !!(erupt.get(tick)?.has(tileKey(u)) || beamKeys.get(tick)?.has(tileKey(u)));
	const plan = dodgePath({ loop, home, tiles, danger, idle: (tick, u) => (u[1] === 0 ? 0 : 0.6) + 0.1 * Math.abs(u[0] - hx) });
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: beamKeys.has(h) ? int(r, 65, 75) : int(r, 1, 44) } });
	for (const a of attackTicks({ path: plan.path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can: (x, u) => o.style !== 'melee' || u[1] === 0, skip: busy })) attack(steps, r, p, a, loop);
	// Totemic, below 50% now and then: the totem beside his south-west corner heals him every 6 ticks.
	if (stage >= 3 && r() < 0.5) {
		actors.push({ id: 'totem', npc: S.totem.npc, at: [-3, 0], fit: false });
		for (let x = int(r, 0, 5); x + 6 < loop; x += S.totem.every) {
			steps.push({ at: x, actor: 'totem', seq: S.totem.seq });
			steps.push({ at: x, actor: 'totem', projectile: { id: S.totem.proj, to: 'boss', ticks: 6 } });
			steps.push({ at: x + 6, actor: 'boss', hit: { amount: 75, kind: 'heal' } });
		}
	}
	return { loop, start: home, actors, decor };
};

// The Hunllefs (hunllef/ and crystalline-hunllef/ data.ts + fight.ts): an attack every 5 ticks (8419), four of one
// style then the other (the switch seq 8754 / 8755 two ticks after the last), each landing 2 ticks on; now and then
// the summon (8418, not the last of a run) and 3 ticks later its tornadoes, one per quarter of the room near its
// corner, each walking a tile a tick at the player's tile for 20 ticks and hitting him the tick after it reaches him;
// the floor: one of its stage's patterns turns its tiles crimson (the warning locs), then orange for the stage's
// length (the hit locs), then the next pattern starts; an orange tile hurts from its second tick on the tile he
// stands on. Each showing a random stage (the hp third: tornado count, pattern pool, the floor's pace) with the floor
// and the tornadoes each drawn in or not. Room coordinates (0, 0 = the south-west floor tile) to scene tiles:
// [room[0] + x, room[1] - y]; his 5 x 5 is x -2..2, y -5..-1.
const HUNLLEF_RECT = {
	sq: [
		[4, 4, 6, 6],
		[0, 6, 6, 6],
		[4, 2, 6, 6],
		[2, 4, 6, 6],
		[6, 0, 6, 6],
		[2, 2, 6, 6],
		[6, 6, 6, 6],
		[0, 0, 6, 6],
	],
	strips: [
		[
			[0, 0, 12, 3],
			[0, 9, 12, 3],
		],
		[[8, 0, 4, 12]],
		[[0, 8, 12, 4]],
		[
			[0, 0, 3, 12],
			[9, 0, 3, 12],
		],
		[[0, 0, 4, 12]],
		[[0, 0, 12, 4]],
	],
	late: [
		[
			[0, 0, 4, 4],
			[8, 0, 4, 4],
			[0, 8, 4, 4],
			[8, 8, 4, 4],
		],
		[
			[1, 1, 4, 4],
			[7, 1, 4, 4],
			[1, 7, 4, 4],
			[7, 7, 4, 4],
		],
		[
			[0, 0, 12, 2],
			[0, 10, 12, 2],
			[0, 2, 2, 8],
			[10, 2, 2, 8],
		],
		[[3, 3, 6, 6]],
		[
			[0, 0, 3, 3],
			[9, 0, 3, 3],
			[0, 9, 3, 3],
			[9, 9, 3, 3],
			[4, 4, 4, 4],
		],
	],
};
const rectTiles = rects => rects.flatMap(([x, y, w, h]) => range(0, w * h - 1).map(i => [x + (i % w), y + Math.floor(i / w)]));
// A stage-0 square list and the squares stage 1 adds to the strips (indices into HUNLLEF_RECT.sq).
const hunllefPatterns = (squares, more) => [
	squares.map(q => rectTiles([HUNLLEF_RECT.sq[q]])),
	[...HUNLLEF_RECT.strips, ...more.map(q => [HUNLLEF_RECT.sq[q]])].map(rectTiles),
	HUNLLEF_RECT.late.map(rectTiles),
];
const HUNLLEF = {
	hunllef: {
		room: [-4, 1],
		patterns: hunllefPatterns([0, 1, 2, 3, 4, 5, 6, 7], [0, 2, 3]),
		warn: [7, 5, 3],
		orange: [14, 10, 6],
		floor: [36047, 36048],
		tornado: 9039,
		tornadoHit: 1718,
		tornadoes: [2, 3, 4],
		damage: [10, 20],
		home: [-3, 1],
		shots: { ranged: 1712, magic: 1708, impact: 1710 },
	},
	// Crystalline: its own square list (crystalline data.ts SQUARES), orange for twice the warning.
	'npc:9021': {
		room: [-6, 3],
		patterns: hunllefPatterns([7, 2, 3, 5, 1, 4, 0], [0, 3]),
		warn: [8, 6, 4],
		orange: [16, 12, 8],
		floor: [36150, 36151],
		tornado: 9025,
		tornadoHit: 1717,
		tornadoes: [1, 2, 3],
		damage: [7, 13],
		home: [-3, 2],
		shots: { ranged: 1711, magic: 1707, impact: 1709 },
	},
};
// The room's tiles he may use: up to the boss's back row (behind him he would be out of sight).
const HUNLLEF_AREA = slot => {
	const [x0, y1] = HUNLLEF[slot].room;
	return { x0, x1: x0 + 11, y0: -5, y1 };
};
const HUNLLEF_SHOT = { flight: 3, delay: 19, cycles: 64, sh: 214, eh: 124, slope: 18, progress: 0 };
const hunllefFight = (steps, r, o, slot) => {
	const H = HUNLLEF[slot];
	const p = profileOf(o);
	const loop = 40;
	const stage = int(r, 0, 2);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -2, 2), 0] : H.home;
	const scene = ([x, y]) => [H.room[0] + x, H.room[1] - y];
	const room = range(0, 143).map(i => scene([i % 12, Math.floor(i / 12)]));
	// He keeps to the room beside and in front of him (HUNLLEF_AREA), off his footprint.
	const area = HUNLLEF_AREA(slot);
	const tiles = room.filter(u => !(Math.abs(u[0]) <= 2 && u[1] >= -5 && u[1] <= -1) && inBox(u, area.x0, area.x1, area.y0, area.y1));
	let withFloor = r() < 0.75;
	const withTornadoes = r() < 0.75 || !withFloor;
	// His attacks: every 5 ticks from `first`, runs of 4 per style, `k0` into a run at the loop's start.
	const first = int(r, 0, 4);
	const k0 = int(r, 0, 3);
	const style0 = r() < 0.5 ? 'ranged' : 'magic';
	const styleOf = i => ((Math.floor((i + k0) / 4) & 1) === 0 ? style0 : style0 === 'ranged' ? 'magic' : 'ranged');
	const specialAt = withTornadoes ? [0, 1, 2].filter(i => (i + k0) % 4 !== 3 && first + i * 5 + 3 + 21 < loop)[0] ?? -1 : -1;
	for (let i = 0; i < loop / 5; i++) {
		const at = first + i * 5;
		const style = styleOf(i);
		if (i === specialAt) steps.push({ at, actor: 'boss', seq: 8418 });
		else {
			steps.push({ at, actor: 'boss', seq: 8419 });
			steps.push({ at, actor: 'boss', projectile: bossShot({ proj: H.shots[style], ...HUNLLEF_SHOT }, 'me') });
			if (style === 'magic') steps.push({ at: (at + 2) % loop, actor: 'me', spot: { id: H.shots.impact, height: 124 } });
			steps.push({ at: (at + 2) % loop, actor: 'me', hit: { amount: r() < 0.4 ? 0 : int(r, 1, 8) } });
		}
		// The last of a run: he switches 2 ticks on, the player's prayer follows a tick later.
		if ((i + k0) % 4 === 3) {
			const next = styleOf(i + 1);
			steps.push({ at: (at + 2) % loop, actor: 'boss', seq: next === 'magic' ? 8754 : 8755 });
			steps.push({ at: (at + 3) % loop, actor: 'me', overhead: prot(next) });
		}
	}
	// The floor: patterns back to back from a random tick, none still up at the loop's end.
	const orange = []; // [from, to, keys]: hurts from `from` to `to` on the tile he stood on the tick before
	const locs = [];
	const made = new Set();
	const floorLoc = (kind, u) => {
		const id = `${kind}${u[0]}_${u[1]}`.replace(/-/g, 'm');
		if (!made.has(id)) {
			made.add(id);
			locs.push({ id, loc: H.floor[kind === 'w' ? 0 : 1], at: u, shape: 22, fit: false, hidden: true });
		}
		return id;
	};
	if (withFloor) {
		const pool = H.patterns[stage];
		let last = -1;
		for (let s = int(r, 0, 3); s + H.warn[stage] + H.orange[stage] <= loop - 2; s += H.warn[stage] + H.orange[stage]) {
			let n = int(r, 0, pool.length - 1);
			if (n === last) n = (n + 1) % pool.length;
			last = n;
			const set = pool[n].map(scene);
			const hitAt = s + H.warn[stage];
			const clearAt = hitAt + H.orange[stage];
			const warns = set.map(u => floorLoc('w', u));
			const hits = set.map(u => floorLoc('h', u));
			steps.push({ at: s, show: warns });
			steps.push({ at: hitAt, hide: warns, show: hits });
			steps.push({ at: clearAt, hide: hits });
			orange.push([hitAt + 1, clearAt - 1, new Set(set.map(tileKey))]);
		}
		withFloor = orange.length > 0;
	}
	const floorDanger = (t, u) => orange.some(([a, b, keys]) => t >= a && t <= b && keys.has(tileKey(u)));
	// The tornadoes, each from its own quarter's corner box.
	const spawn = specialAt >= 0 ? first + specialAt * 5 + 3 : -1;
	const starts =
		spawn >= 0
			? shuffled([0, 1, 2, 3], r)
					.slice(0, H.tornadoes[stage])
					.map(q => scene([q & 1 ? 11 - int(r, 0, 3) : int(r, 0, 3), q & 2 ? 11 - int(r, 0, 3) : int(r, 0, 3)]))
			: [];
	// He keeps off the orange, and kites the tornadoes when they are up.
	const idle = (t, u) => 0.15 * chebyshev(u, home) + (melee && !(u[1] === 0 && Math.abs(u[0]) <= 2) ? 0.5 : 0);
	const plan = starts.length
		? kitePath({ loop, home, tiles, danger: floorDanger, chasers: starts.map(at => ({ at, from: spawn, until: spawn + 20 })), idle })
		: { ...dodgePath({ loop, home, tiles, danger: floorDanger, idle }), contacts: [], chased: [] };
	const sim = { pos: plan.chased, contacts: plan.contacts };
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 10, 20) } });
	const actors = starts.map((s, j) => ({ id: `tornado${j}`, npc: H.tornado, at: s, hidden: true, fit: false }));
	if (starts.length) {
		steps.push({ at: spawn, show: actors.map(a => a.id) });
		if (spawn + 21 < loop) steps.push({ at: spawn + 21, hide: actors.map(a => a.id) });
		sim.pos.forEach((ps, j) => {
			for (const [t, c] of ps) if (t > spawn && t < loop) steps.push({ at: t, actor: `tornado${j}`, move: { to: c, click: false } });
		});
		for (const t of sim.contacts) {
			steps.push({ at: t, actor: 'me', spot: { id: H.tornadoHit, height: 0 } });
			if (t + 1 < loop) steps.push({ at: t + 1, actor: 'me', hit: { amount: int(r, H.damage[0], H.damage[1]) } });
		}
	}
	const can = (t, u) => !melee || (u[1] === 0 && Math.abs(u[0]) <= 2);
	for (const a of attackTicks({ path: plan.path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) attack(steps, r, p, a, loop);
	return { loop, start: home, overhead: prot(styleOf(0)), actors, locs };
};
// What the per-boss fight modules in _mech/ take from here.
const MECH_KIT = {
	profileOf,
	attack,
	shuffled,
	HIT_CAP,
	meleeHalf,
	stroll,
	// Declared further down (the God Wars bodyguards).
	placeGuards: (...a) => placeGuards(...a),
	guardFight: (...a) => guardFight(...a),
	// The month card's Maggot King fight, which his boss card plays too.
	maggotFight: (...a) => maggotFight(...a),
};
const OWN_FIGHTS = {
	whisperer: whispererFight,
	sol: solFight,
	hunllef: hunllefFight,
	'npc:9021': hunllefFight,
	cerberus: (steps, r, o, slot) => cerberusFight(steps, r, o, slot, MECH_KIT),
	vorkath: (steps, r, o, slot) => vorkathFight(steps, r, o, slot, MECH_KIT),
	scurrius: (steps, r, o, slot) => scurriusFight(steps, r, o, slot, MECH_KIT),
	'npc:14860': (steps, r, o, slot) => gryphonFight(steps, r, o, slot, MECH_KIT),
	colosseum: (steps, r, o, slot) => colosseumFight(steps, r, o, slot, MECH_KIT),
	ocellus: (steps, r, o, slot) => ocellusFight(steps, r, o, slot, MECH_KIT),
	sarachnis: (steps, r, o, slot) => sarachnisFight(steps, r, o, slot, MECH_KIT),
	'npc:494': (steps, r, o, slot) => krakenFight(steps, r, o, slot, MECH_KIT),
	'npc:499': (steps, r, o, slot) => smokeDevilFight(steps, r, o, slot, MECH_KIT),
	'npc:7286': (steps, r, o, slot) => skotizoFight(steps, r, o, slot, MECH_KIT),
	'npc:8583': (steps, r, o, slot) => hesporiFight(steps, r, o, slot, MECH_KIT),
	araxxor: (steps, r, o, slot) => araxxorFight(steps, r, o, slot, MECH_KIT),
	yama: (steps, r, o, slot) => yamaFight(steps, r, o, slot, MECH_KIT),
	'npc:7888': (steps, r, o, slot) => grotesqueGuardiansFight(steps, r, o, slot, MECH_KIT),
	doom: (steps, r, o, slot) => doomFight(steps, r, o, slot, MECH_KIT),
	'kalphite-queen': (steps, r, o, slot) => kalphiteQueenFight(steps, r, o, slot, MECH_KIT),
	hydra: (steps, r, o, slot) => hydraFight(steps, r, o, slot, MECH_KIT),
	'npc:5779': (steps, r, o, slot) => giantMoleFight(steps, r, o, slot, MECH_KIT),
	'npc:12077': (steps, r, o, slot) => phantomMuspahFight(steps, r, o, slot, MECH_KIT),
	graardor: (steps, r, o, slot) => graardorFight(steps, r, o, slot, MECH_KIT),
	'npc:3129': (steps, r, o, slot) => krilFight(steps, r, o, slot, MECH_KIT),
	'npc:2205': (steps, r, o, slot) => zilyanaFight(steps, r, o, slot, MECH_KIT),
	'kree-arra': (steps, r, o, slot) => kreeArraFight(steps, r, o, slot, MECH_KIT),
	jad: (steps, r, o, slot) => jadFight(steps, r, o, slot, MECH_KIT),
	'npc:2265': (steps, r, o, slot) => dagannothKingsFight(steps, r, o, slot, MECH_KIT),
	'npc:2266': (steps, r, o, slot) => dagannothKingsFight(steps, r, o, slot, MECH_KIT),
	'npc:2267': (steps, r, o, slot) => dagannothKingsFight(steps, r, o, slot, MECH_KIT),
	callisto: (steps, r, o, slot) => callistoFight(steps, r, o, slot, MECH_KIT),
	'npc:11992': (steps, r, o, slot) => callistoFight(steps, r, o, slot, MECH_KIT),
	venenatis: (steps, r, o, slot) => venenatisFight(steps, r, o, slot, MECH_KIT),
	'npc:11998': (steps, r, o, slot) => venenatisFight(steps, r, o, slot, MECH_KIT),
	'npc:6611': (steps, r, o, slot) => vetionFight(steps, r, o, slot, MECH_KIT),
	'npc:11993': (steps, r, o, slot) => vetionFight(steps, r, o, slot, MECH_KIT),
	'npc:239': (steps, r, o, slot) => kbdFight(steps, r, o, slot, MECH_KIT),
	'npc:2054': (steps, r, o, slot) => chaosElementalFight(steps, r, o, slot, MECH_KIT),
	'npc:6619': (steps, r, o, slot) => chaosFanaticFight(steps, r, o, slot, MECH_KIT),
	'npc:6618': (steps, r, o, slot) => archaeologistFight(steps, r, o, slot, MECH_KIT),
	'npc:7806': (steps, r, o, slot) => archaeologistFight(steps, r, o, slot, MECH_KIT),
	'npc:7416': (steps, r, o, slot) => oborFight(steps, r, o, slot, MECH_KIT),
	'npc:8195': (steps, r, o, slot) => bryophytaFight(steps, r, o, slot, MECH_KIT),
	'npc:6615': (steps, r, o, slot) => scorpiaFight(steps, r, o, slot, MECH_KIT),
	'npc:8633': (steps, r, o, slot) => mimicFight(steps, r, o, slot, MECH_KIT),
	'npc:319': (steps, r, o, slot) => corpFight(steps, r, o, slot, MECH_KIT),
	'npc:11278': (steps, r, o, slot) => nexFight(steps, r, o, slot, MECH_KIT),
	'npc:9425': (steps, r, o, slot) => nightmareFight(steps, r, o, slot, MECH_KIT),
	phosani: (steps, r, o, slot) => nightmareFight(steps, r, o, slot, MECH_KIT),
	duke: (steps, r, o, slot) => dukeFight(steps, r, o, slot, MECH_KIT),
	vardorvis: (steps, r, o, slot) => vardorvisFight(steps, r, o, slot, MECH_KIT),
	amoxliatl: (steps, r, o, slot) => amoxliatlFight(steps, r, o, slot, MECH_KIT),
	'npc:12596': (steps, r, o, slot) => royalTitansFight(steps, r, o, slot, MECH_KIT),
	olm: (steps, r, o, slot) => olmFight(steps, r, o, slot, MECH_KIT),
	zulrah: (steps, r, o, slot) => zulrahFight(steps, r, o, slot, MECH_KIT),
	verzik: (steps, r, o, slot) => verzikFight(steps, r, o, slot, MECH_KIT),
	zuk: (steps, r, o, slot) => zukFight(steps, r, o, slot, MECH_KIT),
	'npc:13011': (steps, r, o, slot) => moonsFight(steps, r, o, slot, MECH_KIT),
	wardens: (steps, r, o, slot) => wardensFight(steps, r, o, slot, MECH_KIT),
	leviathan: (steps, r, o, slot) => leviathanFight(steps, r, o, slot, MECH_KIT),
	hueycoatl: (steps, r, o, slot) => hueycoatlFight(steps, r, o, slot, MECH_KIT),
	'npc:5887': (steps, r, o, slot) => sireFight(steps, r, o, slot, MECH_KIT),
	'maggot-king': (steps, r, o, slot) => maggotKingFight(steps, r, o, slot, MECH_KIT),
	'npc:13528': (steps, r, o, slot) => balanceFight(steps, r, o, slot, MECH_KIT),
	'npc:8917': (steps, r, o, slot) => serenFight(steps, r, o, slot, MECH_KIT),
	'npc:8095': (steps, r, o, slot) => galvekFight(steps, r, o, slot, MECH_KIT),
	barrows: (steps, r, o, slot) => barrowsFight(steps, r, o, slot, MECH_KIT),
};

// The most killed boss: the player fights it the whole loop and never kills it (his weapon, the boss
// hitting back with its own attacks and mechanics), while its loot ring orbits it from the first tick. 40 ticks: a
// whole number of 4, 5, 8 and 10 tick attack cycles, so the loop repeats in step.
const LOOT_LOOP = 40;
// a boss's loot is ONE ring round it: its relevant drops and its pet (as its item), equally
// spaced round the whole circle at one radius and one height, turning together; nothing outside the ring (no item on
// the floor, no pet walking about).
// Each stage slot's footprint size (tiles), posed height and posed radius (units; the bounding cylinder of its stand
// seq about the footprint centre), measured from the cache with the sim's standingExtent for EVERY slot the page can
// show (BOSS_MODELS and the guests). A slot not listed is 3 tiles, 400 units, no radius.
const BOSS_FOOT = {
	'npc:5887': [6, 773, 440], // Abyssal Sire
	hydra: [6, 544, 372],
	amoxliatl: [3, 589, 160],
	araxxor: [7, 375, 499],
	'npc:11992': [3, 162, 203], // Artio
	'npc:11278': [3, 314, 154], // Nex
	'npc:13528': [3, 436, 131], // Balance Elemental
	barrows: [1, 254, 62], // Dharok, the slot's lobby npc
	'npc:15626': [3, 271, 220], // Brutus
	'npc:8195': [3, 380, 235], // Bryophyta
	callisto: [5, 273, 342], // Callisto (reworked npc 6609; sim lobbyExtents.fixture)
	'npc:11993': [3, 418, 204], // Calvar'ion
	cerberus: [5, 464, 327],
	olm: [5, 705, 0], // head loc: its ring is LOOT_TUNE's
	'npc:2054': [3, 443, 235], // Chaos Elemental
	'npc:6619': [1, 217, 118], // Chaos Fanatic
	'npc:2205': [2, 260, 137], // Commander Zilyana
	'npc:319': [5, 537, 364], // Corporeal Beast
	hunllef: [5, 339, 441],
	'npc:6618': [1, 222, 62], // Crazy archaeologist
	'npc:9021': [5, 339, 441], // Crystalline Hunllef
	'npc:2266': [3, 437, 194], // Dagannoth Prime
	'npc:2267': [3, 384, 244], // Dagannoth Rex
	'npc:2265': [3, 401, 185], // Dagannoth Supreme
	'npc:15628': [3, 271, 220], // Demonic Brutus
	'npc:7806': [1, 222, 59], // Deranged archaeologist
	doom: [5, 293, 285],
	duke: [7, 928, 634],
	colosseum: [3, 496, 187],
	'npc:8917': [3, 387, 96], // Fragment of Seren
	'npc:8095': [7, 567, 347], // Galvek
	graardor: [4, 458, 215],
	'npc:5779': [3, 150, 216], // Giant Mole
	'npc:7888': [6, 649, 376], // Dusk
	'npc:8583': [3, 757, 197], // Hespori
	hueycoatl: [7, 836, 771],
	'npc:3129': [5, 593, 396], // K'ril Tsutsaroth
	'kalphite-queen': [5, 303, 294],
	'npc:239': [5, 264, 327], // King Black Dragon
	'npc:494': [4, 488, 473], // Kraken
	'kree-arra': [5, 1041, 599],
	leviathan: [7, 531, 451],
	'maggot-king': [5, 425, 385],
	'npc:8633': [5, 526, 372], // The Mimic
	'npc:13011': [5, 595, 218], // Blood Moon
	'npc:9425': [5, 725, 333], // The Nightmare
	'npc:7416': [2, 474, 158], // Obor
	'npc:12077': [5, 395, 339], // Phantom Muspah
	phosani: [5, 725, 333],
	'npc:12596': [3, 595, 223], // Branda the Fire Queen
	sarachnis: [5, 358, 310],
	'npc:6615': [5, 341, 348], // Scorpia
	scurrius: [3, 331, 244],
	'npc:14860': [4, 328, 228], // Shellbane gryphon
	'npc:7286': [5, 727, 389], // Skotizo
	sol: [5, 786, 433],
	'npc:11998': [4, 557, 307], // Spindel
	'npc:10572': [9, 575, 492], // Tempoross
	verzik: [7, 556, 459],
	'npc:499': [4, 423, 190], // Thermonuclear smoke devil
	wardens: [5, 523, 237],
	jad: [5, 530, 330],
	zuk: [7, 595, 451],
	vardorvis: [2, 236, 141],
	venenatis: [4, 557, 307], // Venenatis (reworked npc 6610; sim lobbyExtents.fixture)
	'npc:6611': [3, 418, 204], // Vet'ion
	vorkath: [7, 439, 591],
	whisperer: [3, 495, 221],
	'npc:7371': [1, 231, 39], // Pyromancer
	yama: [5, 719, 475],
	'npc:9049': [5, 683, 302], // Zalcano
	zulrah: [5, 513, 388],
};
const footOf = slot => {
	const [size, top, radius = 0] = BOSS_FOOT[slot] || [3, 400];
	// Boss cards are drawn at real size (the player and minions read too big beside Duke and
	// Kree'arra at the stage's old 2x): one world tile a scene tile for every slot (sceneFor sends scale 1).
	return { size, top, radius, scale: 1 };
};
// The loot ring hugs the MODEL, the same way round every boss (the King Black Dragon's ring stood
// far off it, a 5 tile footprint under a low body): RING_BODY of its posed radius plus RING_GAP tiles, and never
// further out than RING_FOOT tile past its footprint. World tiles over the scene scale; its height is about the chest.
// a bit tighter (about 17% in from 0.85 / 0.3 / 0.75).
const RING_BODY = 0.72;
const RING_GAP = 0.2;
const RING_FOOT = 0.5;
const ringAround = slot => {
	const f = footOf(slot);
	const foot = f.size / 2 + RING_FOOT;
	const hug = f.radius ? Math.min(foot, (f.radius * RING_BODY) / 128 + RING_GAP) : foot;
	return {
		radius: Math.round((hug / f.scale) * 100) / 100,
		height: Math.round(Math.max(100, Math.min(260, f.top * 0.3)) / f.scale),
		grow: Math.max(1, Math.min(1.5, f.size / 4)), // bigger bosses get bigger items, so they read from the camera
	};
};
// Items circling a PLAYER stay under a tile from him: 0.65 world tiles, over the scene's scale.
const playerRing = slot => Math.round((0.65 / footOf(slot).scale) * 100) / 100;
// The Olm's camera sits far back (framed with its claws): a bigger ring higher up round the head, bigger items.
const LOOT_TUNE = { olm: { radius: 3.4, height: 260, scale: 1.8 } };
// A ring turns a whole number of times in the loop, one turn per 15-44 ticks.
const turnTicks = loop => {
	const n = Math.max(1, Math.round(loop / 30));
	return loop % n === 0 ? loop / n : loop;
};
const lootRing = (picks, r, { loop, around = 'boss', slot = null }) => {
	// like planets round a sun - every ring turns the same way at the same steady pace, items evenly spaced
	// from the same start, no bobbing; nothing about it is random.
	const dir = 1;
	const phase0 = 0;
	const tune = LOOT_TUNE[slot] || {};
	const near = ringAround(slot);
	return picks.map((item, i) => {
		const orbit = {
			around,
			radius: tune.radius ?? near.radius,
			periodTicks: dir * turnTicks(loop),
			phase: (phase0 + i / picks.length) % 1,
		};
		// A pet is drawn exactly like the other ring items (same orbit, height, glow, spin and tumble),
		// only with its follower npc's model in place of the item's inventory picture (sim item `npc`).
		if (PET_NPCS[item]) {
			const [npc, ext] = PET_NPCS[item];
			return {
				id: `loot${i}`,
				item,
				npc,
				at: [0, 0],
				height: tune.height ?? near.height,
				scale: Math.round(((128 * PET_FIT) / ITEM_SHRINK / ext) * near.grow * (tune.scale ?? 1)),
				beam: BEAMS.pet,
				orbit,
			};
		}
		return {
			id: `loot${i}`,
			item,
			at: [0, 0],
			height: tune.height ?? near.height,
			scale: Math.round(180 * (tune.scale ?? 1) * near.grow),
			beam: BEAMS[beamTierOf(item) || 'rare'],
			// A few tier-coloured motes drift off each item (sim `glints`, default 4); a mega drop a little richer.
			...(beamTierOf(item) === 'mega' ? { glints: 6 } : {}),
			orbit,
		};
	});
};
// The npcs a boss's fight always has beside it ("GWD bosses need to show their minions"), from the
// sim's encounter data (sim/src/content/<id>/data.ts): `c` the boss's footprint centre and each npc's `at` its
// footprint centre in map tiles (SW spawn tile + size / 2), `view` the room side the stage looks from (the sim's
// arena: graardor / kree-arra from their fight's start, the rest stageNpcArenas.ts). A `melee` one walks with the
// player and swings at him from the tile beside him; the others attack from where they stand: `seq`, `cast` [spot,
// height] on themselves, `shot` the projectile (start / end cycles = base + perTile x tiles, heights, slope,
// progress), the hit on the tick its end cycle falls in, or on the attack tick with `now` (Skree, Balfrug). `style`
// is what the player's protect prayer blocks (a prayed hit is a 0), `max` the max hit; `impact` [spot, height] goes
// on the player with the shot's end cycle as delay when it lands, the splash 85 (height 124) when a magic one does
// not. A melee one hits on its attack tick. `idle` ones only stand there (Nex's mages until their phase; Eldric,
// whose attacks the scene does not play). On the deaths card every guard hit is a 0.
const flight = (start, base, perTile, sh, eh, slope, progress) => ({ start, base, perTile, sh, eh, slope, progress });
const BOSS_GUARDS = {
	// graardor/data.ts SPAWN tiles, MINION_SEQ, SPOT, MAX_HIT, STEELWILL_FLIGHT / GRIMSPIKE_FLIGHT; viewed from the west door.
	graardor: {
		c: [2874, 5360],
		view: 1,
		guards: [
			{ npc: 2216, size: 1, at: [2866.5, 5358.5], melee: true, seq: 6154, style: 'melee', max: 15 }, // Sergeant Strongstack
			{ npc: 2217, size: 1, at: [2872.5, 5352.5], seq: 7071, cast: [1216, 30], proj: 1217, shot: flight(30, 46, 10, 90, 124, 16, 64), style: 'magic', max: 15, impact: [166, 124] }, // Steelwill
			{ npc: 2218, size: 1, at: [2868.5, 5362.5], seq: 7073, cast: [1219, 0], proj: 1220, shot: flight(30, 46, 5, 120, 146, 15, 11), style: 'ranged', max: 21 }, // Grimspike
		],
	},
	// kree-arra/data.ts SPAWN, GUARD_SEQ, SPOT, MAX_HIT, SKREE_FLIGHT / GEERIN_FLIGHT; viewed from the door (south).
	'kree-arra': {
		c: [2834.5, 5304.5],
		view: 0,
		guards: [
			{ npc: 3165, size: 2, at: [2834, 5298], melee: true, seq: 6957, style: 'melee', max: 15 }, // Flight Kilisa
			{ npc: 3163, size: 2, at: [2841, 5304], seq: 6955, cast: [1194, 0], proj: 1201, shot: flight(31, 46, 10, 400, 124, 16, 64), style: 'magic', max: 16, impact: [1195, 0], now: true }, // Wingman Skree
			{ npc: 3164, size: 2, at: [2829, 5300], seq: 6956, proj: 1192, shot: flight(41, 46, 5, 250, 146, 15, 11), style: 'ranged', max: 25 }, // Flockleader Geerin
		],
	},
	// zilyana/data.ts SPAWN, *_SEQ, SPOT, MAX_HIT, GROWLER_FLIGHT / BREE_FLIGHT; stageNpcArenas view 3 (east).
	'npc:2205': {
		c: [2898, 5270],
		view: 3,
		guards: [
			{ npc: 2206, size: 2, at: [2904, 5262], melee: true, seq: 6376, style: 'melee', max: 15 }, // Starlight
			{ npc: 2207, size: 3, at: [2897.5, 5265.5], seq: 7037, cast: [1182, 30], proj: 1183, shot: flight(35, 46, 10, 50, 70, 5, 100), style: 'magic', max: 16, impact: [1184, 0] }, // Growler
			{ npc: 2208, size: 2, at: [2903, 5275], seq: 7026, cast: [1185, 0], proj: 1190, shot: flight(30, 46, 5, 240, 146, 15, 150), style: 'ranged', max: 16 }, // Bree
		],
	},
	// kril/data.ts SPAWN, SIZE, GUARD_SEQ, SPOT, MAX_HIT, FLIGHT; stageNpcArenas view 2 (north).
	'npc:3129': {
		c: [2927.5, 5324.5],
		view: 2,
		guards: [
			{ npc: 3130, size: 3, at: [2933.5, 5329.5], melee: true, seq: 64, style: 'melee', max: 15 }, // Tstanon Karlak
			{ npc: 3131, size: 2, at: [2920, 5328], seq: 7077, cast: [1222, 0], proj: 1223, shot: flight(30, 51, 5, 120, 146, 15, 11), style: 'ranged', max: 21 }, // Zakl'n Gritch
			{ npc: 3132, size: 3, at: [2922.5, 5320.5], seq: 4630, cast: [1226, 30], proj: 1227, shot: flight(30, 46, 10, 90, 124, 16, 64), style: 'magic', max: 16, impact: [157, 124], now: true }, // Balfrug Kreeyath
		],
	},
	// nex/data.ts CENTRE_SW, MAGE_TILES (they stand in the corners, immune until their phase); view 1 (west).
	'npc:11278': {
		c: [2925.5, 5203.5],
		view: 1,
		guards: [
			{ npc: 11283, size: 1, at: [2913.5, 5215.5], idle: true, face: 'boss' }, // Fumus
			{ npc: 11284, size: 1, at: [2937.5, 5215.5], idle: true, face: 'boss' }, // Umbra
			{ npc: 11285, size: 1, at: [2937.5, 5191.5], idle: true, face: 'boss' }, // Cruor
			{ npc: 11286, size: 1, at: [2913.5, 5191.5], idle: true, face: 'boss' }, // Glacies
		],
	},
	// royal-titans/data.ts BRANDA_SPAWN / ELDRIC_SPAWN (3 x 3 each); stageNpcArenas view 2.
	'npc:12596': { c: [2907.5, 9567.5], view: 2, guards: [{ npc: 14147, size: 3, at: [2915.5, 9567.5], idle: true }] },
};
// The Dagannoth Kings fight as three: whichever is on stage, the other two stand in their lair (stageNpcArenas tiles,
// each king's own view), Rex in melee beside the player, Prime and Supreme with their BOSS_KILLS rows.
const DK = {
	'npc:2267': { at: [2914.5, 4446.5], view: 1 },
	'npc:2266': { at: [2912.5, 4452.5], view: 0 },
	'npc:2265': { at: [2907.5, 4449.5], view: 3 },
};
const guardsOf = slot => {
	if (BOSS_GUARDS[slot]) return BOSS_GUARDS[slot];
	if (!DK[slot]) return null;
	const guards = Object.entries(DK)
		.filter(([s]) => s !== slot)
		.map(([s, k]) => {
			const row = BOSS_KILLS[s];
			return { npc: Number(s.slice(4)), size: 3, at: k.at, melee: row.style === 'melee', seq: row.seq, row };
		});
	return { c: DK[slot].at, view: DK[slot].view, guards };
};
// A map offset (east, north) as scene tiles (x to the viewer's right, y toward the viewer) seen from room side `view`.
const VIEW_AXES = [
	([dx, dy]) => [dx, -dy], // from the south
	([dx, dy]) => [-dy, -dx], // from the west
	([dx, dy]) => [-dx, dy], // from the north
	([dx, dy]) => [dy, dx], // from the east
];
// How far out a standing guard may be (scene tiles): `x` past the boss's columns, `near` the nearest row.
const GUARD_BOX = { x: 3, near: 1 };
// Scene tiles a guard covers about its centre tile (a scaled scene draws a world tile as 1 / scale of one).
const guardReach = (g, scale) => Math.floor(Math.ceil(g.size / scale) / 2);
// Places the slot's guards on the scene: each npc's centre tile, the melee one's offset from the player, and a
// `blocked` test for the player's walks (a guard's footprint, and the melee one's at his offset from that tile).
const placeGuards = (slot, base) => {
	const set = guardsOf(slot);
	if (!set) return null;
	const f = footOf(slot);
	const k = f.scale;
	const half = meleeHalf(slot);
	const depth = Math.ceil(f.size / k);
	// Their own side of the boss, drawn in to the stage's frame (GUARD_BOX): the rooms' spawns are 6-12 tiles out,
	// off the sides and under the cards' text at the boss cards' zoom.
	const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
	const placed = set.guards.map((g, i) => {
		const [sx, sy] = VIEW_AXES[set.view]([g.at[0] - set.c[0], g.at[1] - set.c[1]]);
		const at = [Math.round(sx / k), Math.round((sy - f.size / 2 - k / 2) / k)];
		return { ...g, id: `guard${i}`, at: [clamp(at[0], -half - GUARD_BOX.x, half + GUARD_BOX.x), clamp(at[1], -depth, GUARD_BOX.near)], n: guardReach(g, k) };
	});
	const melee = placed.find(g => g.melee);
	// The melee one stands beside him on his outer side (away from the stage's middle), its footprint's near corner
	// touching his tile and its rows from his own toward the viewer (never into the boss's).
	const side = base[0] > 0 ? 1 : -1;
	const offset = melee ? [side * (melee.n + 1), melee.n] : null;
	if (melee) melee.at = [base[0] + offset[0], base[1] + offset[1]];
	const still = placed.filter(g => !g.melee);
	// One that would stand on or beside the player's home tile, on the melee one or on another is moved out across.
	const clash = (g, at) =>
		chebyshev(at, base) <= g.n + 1 ||
		(!!melee && chebyshev(at, melee.at) <= g.n + melee.n + 1) ||
		(at[1] - g.n <= -1 && at[1] + g.n >= -depth && Math.abs(at[0]) - g.n <= half) ||
		still.some(h => h !== g && h.placed && chebyshev(at, h.at) <= g.n + h.n);
	// The nearest free tile inside the box (out past it only when the box is full).
	const box = range(-half - GUARD_BOX.x - 4, half + GUARD_BOX.x + 4).flatMap(x => range(-depth - 2, GUARD_BOX.near).map(y => [x, y]));
	const outside = ([x, y]) => Math.max(0, Math.abs(x) - half - GUARD_BOX.x) + Math.max(0, -depth - y);
	for (const g of still) {
		if (clash(g, g.at)) {
			const want = g.at;
			const free = box.filter(at => !clash(g, at)).sort((a, b) => outside(a) - outside(b) || chebyshev(a, want) - chebyshev(b, want));
			if (free.length) g.at = free[0];
		}
		g.placed = true;
	}
	const blocked = tile =>
		still.some(g => chebyshev(g.at, tile) <= g.n + 1) ||
		(!!melee && still.some(g => chebyshev(g.at, [tile[0] + offset[0], tile[1] + offset[1]]) <= g.n + melee.n + 1));
	return { slot, base, guards: placed, melee, offset, blocked };
};
// The guards as actors and steps once the player's walks are in `steps`: the melee one copies each of his moves
// (beside him the whole time), the others turn to him; each swings every 5 ticks (GWD bodyguards' speed) while it
// can, its hits landing before `until`. `zero`: every hit a 0 (the deaths card's health bar is the boss's to empty).
// `pray`: the player's protect prayer ('melee' / 'missiles' / 'magic'), which turns that style's hits to 0s.
const GUARD_SPEED = 5;
const GUARD_MISS = 0.4;
const guardFight = (steps, r, set, { loop, until = loop, zero = false, me = 'me', pray = null }) => {
	const actors = [];
	for (const gd of set.guards) actors.push({ id: gd.id, npc: gd.npc, at: gd.at, face: gd.face || me, fit: false });
	if (set.melee) {
		for (const s of steps.filter(s => s.actor === me && s.move))
			steps.push({ at: s.at, actor: set.melee.id, move: { to: [s.move.to[0] + set.offset[0], s.move.to[1] + set.offset[1]], ...(s.move.run ? { run: true } : {}) } });
	}
	const moving = new Set(steps.filter(s => s.actor === me && s.move).flatMap(s => [s.at, s.at + 1, s.at + 2]));
	// One splat a tick on him (a second source shares the tick's splat, as elsewhere in these scenes).
	const splat = new Set(steps.filter(s => s.actor === me && s.hit).map(s => s.at));
	for (const gd of set.guards) {
		if (gd.idle) continue;
		const prayed = !!pray && (gd.style === 'ranged' ? 'missiles' : gd.style) === pray;
		for (let t = int(r, 1, GUARD_SPEED); t < loop; t += GUARD_SPEED) {
			const landed = !zero && !prayed && r() >= GUARD_MISS;
			const amount = landed ? int(r, 1, gd.max || 12) : 0;
			if (gd.melee) {
				// Its swing lands on the tick it is swung, from the tile beside him (never mid-step).
				if (moving.has(t) || t >= until || splat.has(t)) continue;
				splat.add(t);
				steps.push({ at: t, actor: gd.id, seq: gd.seq });
				steps.push({ at: t, actor: me, hit: { amount }, by: gd.id });
				continue;
			}
			// The shot: a fixed row (the Dagannoth Kings), or its flight over the tiles to the player's home tile.
			const row = gd.row;
			const tiles = Math.max(1, chebyshev(gd.at, set.base) - gd.n) * footOf(set.slot).scale;
			const cycles = row ? row.cycles : gd.shot.base + gd.shot.perTile * tiles;
			const land = t + (row ? row.land : gd.now ? 0 : Math.max(1, Math.floor(cycles / 30)));
			if (land >= until || splat.has(land)) continue;
			splat.add(land);
			steps.push({ at: t, actor: gd.id, seq: gd.seq });
			if (gd.cast) steps.push({ at: t, actor: gd.id, spot: { id: gd.cast[0], height: gd.cast[1] } });
			if (row) steps.push({ at: t, actor: gd.id, projectile: bossShot(row, me) });
			else
				steps.push({
					at: t,
					actor: gd.id,
					projectile: { id: gd.proj, to: me, ticks: Math.ceil(cycles / 30), delay: gd.shot.start, cycles, startHeight: gd.shot.sh, endHeight: gd.shot.eh, slope: gd.shot.slope, progress: gd.shot.progress },
				});
			// Its impact (or a magic splash) is sent with the shot, timed to the flight's end.
			if (gd.impact && landed) steps.push({ at: t, actor: me, spot: { id: gd.impact[0], height: gd.impact[1], delay: cycles }, by: gd.id });
			else if (gd.impact) steps.push({ at: t, actor: me, spot: { id: 85, height: 124, delay: cycles }, by: gd.id });
			steps.push({ at: land, actor: me, hit: { amount }, by: gd.id });
		}
	}
	return actors;
};
const mostKilled = (o, r = seeded(1), { slot = null } = {}) => {
	const p = profileOf(o);
	const steps = [];
	// on a boss card nothing circles the player; the pet is in the boss's ring with the drops.
	if (BRUTUS_SLOTS.has(slot)) {
		const loop = brutusFight(steps, r, o, slot);
		const items = lootRing(dropsOf(slot), r, { loop, slot });
		return { loop, actors: [fighter(o, 'boss', { at: [0, 0] })], items, steps };
	}
	if (OWN_FIGHTS[slot]) {
		const f = OWN_FIGHTS[slot](steps, r, o, slot);
		const items = lootRing(dropsOf(slot), r, { loop: f.loop, slot });
		// (A fight dressing its player itself, the Maggot King's setups, hands over its own.)
		const me = f.me || { ...fighter(o, 'boss', { at: f.start }), ...(f.overhead ? { overhead: f.overhead } : {}) };
		return {
			loop: f.loop,
			// A fight may open a few ticks in, just before its special (the card shows only its first seconds).
			...(f.sceneStart ? { start: f.sceneStart } : {}),
			// A fight whose mechanics come from behind the boss looks down on the room (Cerberus' souls).
			...(f.pitch ? { pitch: f.pitch, frame: f.frame } : {}),
			// The camera tracking actors as the game's follows the player (sim scene `follow`).
			...(f.follow ? { follow: f.follow } : {}),
			actors: [me, ...(f.actors || [])],
			...(f.locs?.length ? { locs: f.locs } : {}),
			...(f.decor?.length ? { decor: f.decor } : {}),
			...(f.ground ? { ground: f.ground } : {}),
			// The arena's own animated objects on the fight's clock (the Hydra's vents).
			...(f.arenaLocs?.length ? { arenaLocs: f.arenaLocs } : {}),
			items,
			steps,
		};
	}
	const loop = LOOT_LOOP;
	// Drawn per fight: a melee fighter's tile along the boss's front (any in reach), when his swings and the boss's
	// start within their attack speeds.
	const half = meleeHalf(slot);
	// Beside the boss when he swings in melee himself, when the boss swings in melee and never walks (the King Black
	// Dragon's bite, the Kalphite Queen's jaws are played only at a player next to them), or when it walks up to him.
	const stand = BOSS_STAND[slot];
	const beside = !stand && (o.style === 'melee' || standsBeside(slot) || followsPlayer(slot));
	const base = stand ? stand.at : beside ? [int(r, -half, half), 0] : baseTile(o);
	const every = speedOf(slot);
	const first = int(r, 1, Math.min(4, every));
	const start = int(r, 0, p.speed - 1);
	const times = Math.floor(loop / every);
	// He swings all loop; the boss answers with its own attacks and mechanics, every one of its attack speed.
	const swings = attackRun(steps, r, p, loop, { start });
	bossSwings(steps, r, slot, loop, { first, times, base, flick: 'me' });
	const guards = placeGuards(slot, base);
	// He steps about between his swings (no emote, no fireworks: a fight); a ground mechanic moves him itself.
	if (!MECH_GROUND[slot]) {
		const bossTicks = standsBeside(slot) || followsPlayer(slot) ? range(0, times - 1).map(i => first + i * every) : [];
		stroll(steps, r, 'me', o, {
			avoid: new Set([...swings, ...bossTicks]),
			until: loop,
			to: loop,
			slot,
			base,
			melee: beside,
			keep: followsPlayer(slot),
			blocked: guards?.blocked,
		});
	}
	// The bodyguards fight beside the boss (drawn after his walks, which the melee one copies).
	const crew = guards ? guardFight(steps, r, guards, { loop }) : [];
	// At a boss players camp one prayer at, it is up all fight.
	const camp = MECH_STYLE[slot]?.pray || (BOSS_KILLS[slot]?.pray !== BOSS_KILLS[slot]?.style && BOSS_KILLS[slot]?.pray);
	const items = lootRing(dropsOf(slot), r, { loop, slot });
	return {
		loop,
		...standCamera(stand),
		actors: [{ ...fighter(o, 'boss', { at: base }), ...(camp ? { overhead: camp } : {}) }, ...crew],
		items,
		steps,
	};
};

// Deaths: the player fights the stage boss and dies to it once. He swings his weapon (hits on the boss); the
// boss answers at its own speed with its own attack (`seq: 'attack'`, its own seq: another skeleton's tears the model)
// and BOSS_KILLS' projectile and impact, three or four hits of 14-45 that add up to his 99 hitpoints, the last one
// killing; he plays the whole death seq, the body fades out as a gravestone fades in on his tile. A `once` scene: it
// ends DEATH_HOLD ticks after the death (the card moves on then, sceneMs) and holds the grave if the card is held.
const DEATH_HOLD = 9; // 5.4 s: the first whole tick 5 s after the death
const DEATH_HIT = [14, 45];
// n hits of DEATH_HIT that sum to exactly HP (the last one is the killing blow).
const killingHits = (n, r) => {
	for (;;) {
		const out = Array.from({ length: n }, () => int(r, DEATH_HIT[0], DEATH_HIT[1]));
		const rest = HP - out.slice(0, n - 1).reduce((a, b) => a + b, 0);
		if (rest >= DEATH_HIT[0] && rest <= DEATH_HIT[1]) return [...out.slice(0, n - 1), rest];
	}
};
// The bosses a single player can walk up to and fight (not the Kraken in its pool, Tempoross, Zalcano,
// Wintertodt or Hespori, which are skilling bosses, nor a fight in water). Stage slot keys.
const SOLO_BOSSES = new Set([
	'jad',
	'zuk',
	'vorkath',
	'hydra',
	'cerberus',
	'graardor',
	'kree-arra',
	'npc:2205',
	'npc:3129',
	'olm',
	'verzik',
	'wardens',
	'duke',
	'vardorvis',
	'leviathan',
	'whisperer',
	'araxxor',
	'hueycoatl',
	'yama',
	'doom',
	'sarachnis',
	'kalphite-queen',
	'scurrius',
	'sol',
	'colosseum',
	'amoxliatl',
	'npc:239',
	'npc:5779',
	'npc:319',
	'npc:2054',
	'callisto',
	'npc:6611',
	'npc:6615',
	'npc:2265',
	'npc:2266',
	'npc:2267',
	'npc:11278',
	'npc:9425',
	'npc:5887',
	'npc:499',
	'npc:12596',
	'npc:12077',
]);
export const soloBoss = slot => !!slot && SOLO_BOSSES.has(slot);
const deaths = (o, r = seeded(1), slot = null) => {
	const p = profileOf(o);
	const grave = shuffled(GRAVES, r)[0];
	// The game's health bar over his head falls with every hit, to 0 at the death; he steps about while he fights and
	// the gravestone stands on the tile he fell on.
	const stand = BOSS_STAND[slot];
	const beside = !stand && (o.style === 'melee' || standsBeside(slot) || followsPlayer(slot));
	const base = stand ? stand.at : beside ? [0, 0] : baseTile(o);
	const actors = [{ ...fighter(o, 'boss', { at: base }), hp: HP }];
	const locs = [];
	const steps = [];
	// The boss hits at its own attack speed, 3 or 4 times (a slow boss, Jad every 8 ticks or Zuk every 10, 3), the
	// last one killing.
	const speed = speedOf(slot);
	const hits = killingHits(Math.min(speed >= 8 ? 3 : 4, 3 + int(r, 0, 1)), r);
	const first = 2 + int(r, 0, 1);
	let d = first;
	hits.forEach((amount, i) => {
		d = strike(steps, hitTick(slot, first, i), slot, 'me', amount);
	});
	const loop = d + DEATH_HOLD;
	const bossTicks = hits.map((_, i) => hitTick(slot, first, i));
	// His own attacks on the boss while he lives (none after the killing swing lands).
	const start = 1 + int(r, 0, 1);
	const swings = attackRun(steps, r, p, loop, { start, until: d - 1 });
	const avoid = new Set([...swings, ...(standsBeside(slot) || followsPlayer(slot) ? bossTicks : [])]);
	const guards = placeGuards(slot, base);
	const tile = stroll(steps, r, 'me', o, { from: 1, until: d, to: d - 1, back: false, avoid, slot, base, melee: beside, keep: followsPlayer(slot), blocked: guards?.blocked });
	if (guards) actors.push(...guardFight(steps, r, guards, { loop, until: d, zero: true }));
	if (grave.npc) actors.push({ id: 'grave', npc: grave.npc, at: tile, hidden: true, face: 'viewer' });
	else locs.push({ id: 'grave', loc: grave.loc, at: tile, rotation: grave.rot, hidden: true });
	steps.push({ at: d, actor: 'me', seq: DEATH });
	steps.push({ at: d + 3, actor: 'me', fade: { to: 255, ticks: 2 } });
	// The grave a tick after the body starts to fade (on the same tick it came a tick too early).
	steps.push({ at: d + 4, show: ['grave'] });
	if (grave.npc) steps.push({ at: d + 4, actor: 'grave', fade: { from: 255, to: 0, ticks: 2 } });
	steps.push({ at: d + 5, hide: ['me'] });
	return { once: true, loop, ...standCamera(stand), actors, locs, steps };
};

const setOf = ids => Object.fromEntries(SLOTS.map((k, i) => [k, ids[i] || 0]));
const tileKey = ([x, y]) => `${x},${y}`;
// A shuffled deck dealt one at a time, reshuffled when it runs out.
const deckOf = (list, r) => {
	let deck = [];
	return () => {
		if (!deck.length) deck = shuffled(list, r);
		return deck.pop();
	};
};

// Skilling: the player at a real place in the game, its map built round him from the cache (the sim's `ground.place`:
// floor, walls, trees and rocks as they stand), on the tile next to the map's own prop there, facing it (`beside`),
// tool in hand (the sim draws no seq hand items, so the tool is worn in the weapon slot; only wieldable tools show:
// the tinderbox does not). Nothing lies on a prop (no bar on the anvil, no fish on the range); what the skill
// makes floats round him (SKILL_FLOAT). Firemaking: the logs on the ground, one light, then the fire where they lay
// (fireLine, not here). Every seq is a human_* player seq from the cache; each skill's outfit and tool are SKILL_KITS.
export const SKILLS = {
	woodcutting: { seq: CHOP, loc: WILLOW },
	fishing: { seq: HARPOON, npc: FISH_SPOT },
	// Three iron rocks round one tile, no walking (mineRound).
	mining: { seq: MINE, rocks: true },
	cooking: { seq: COOK, loc: RANGE },
	smithing: { seq: SMITH, loc: ANVIL },
};
// Where each skill is done, map tiles (x, y; plane 0), read from the cache: `me` the player's tile, `at` the prop's SW
// tile (the map's own loc there, `rot` its map rotation; the fishing spot is an npc on the sea), `drop` where the
// catch lands, `view` the side the viewer looks from (0 south, 1 west, 2 north, 3 east), `open` an indoor place cut
// away toward the viewer.
export const SKILL_PLACES = {
	woodcutting: { me: [3090, 3227], at: [3088, 3227], rot: 2 }, // Draynor Village willows by the river
	fishing: { me: [2845, 3430], at: [2845, 3429] }, // Catherby beach
	mining: { me: [3295, 3310], view: 3 }, // Al Kharid mine, the three-rock iron spot (MINE_ROCKS), seen from the open east
	cooking: { me: [3211, 3215], at: [3212, 3215], rot: 2, open: true }, // Lumbridge Castle kitchen range
	smithing: { me: [3187, 3424], at: [3188, 3424], rot: 1, open: true }, // Varrock west smithy anvil
	// The street outside Varrock west bank: row y 3430 is open from x 3170 to 3199 (collision read from the cache), seen from
	// the north so west runs to the viewer's right.
	firemaking: { me: [3188, 3430], view: 2, open: true },
};
// Open floor next to the player where a pet may stand (map tiles; cache collision, not his tile, the prop's or water).
// Mining has one: the three rocks and the cliff close every other side but the one in front of him.
const SKILL_PET_TILES = {
	woodcutting: [[3090, 3228], [3091, 3227], [3091, 3228], [3089, 3226], [3091, 3226]],
	fishing: [[2844, 3430], [2846, 3430], [2845, 3431], [2844, 3431], [2846, 3431]],
	mining: [[3296, 3311]],
	cooking: [[3210, 3215], [3211, 3216], [3210, 3216]],
	smithing: [[3186, 3424], [3187, 3425], [3186, 3425], [3188, 3425], [3186, 3423]],
};
// Tiles of map built round the player each side.
const PLACE_REACH = 6;
// The scene tile of a map tile in a place seen from side `view` (the sim's placeAt).
const placeAt = ([px, py], view, [x, y]) => {
	const dx = x - px;
	const dy = y - py;
	const v = view & 3;
	return v === 0 ? [dx, -dy] : v === 1 ? [-dy, -dx] : v === 2 ? [-dx, dy] : [dy, dx];
};
// What each skill makes and works with, floating round the player (docs/embed.md "Loot": orbit): each scene draws
// FLOAT_COUNT of its pool at random from the builder's `r`. Names checked against the cache obj dump.
const SKILL_FLOAT = {
	// Logs to redwood, a bird nest, the axes.
	woodcutting: [1511, 1521, 1519, 6333, 1517, 6332, 1515, 1513, 19669, 5070, 1351, 1353, 1357, 1359, 6739],
	// Clay to runite ore, coal, uncut gems, the pickaxes.
	mining: [434, 436, 438, 440, 442, 453, 444, 447, 449, 451, 1623, 1621, 1619, 1617, 1265, 1269, 1271, 1275],
	// Raw catches shrimps to anglerfish, and the nets, rods, pot and harpoon.
	fishing: [317, 321, 327, 345, 335, 331, 359, 377, 371, 7944, 383, 13439, 3142, 301, 303, 307, 309, 311],
	// Cooked fish, bread, pie, cake, pizza, chicken, meat.
	cooking: [315, 333, 329, 361, 379, 373, 7946, 385, 13441, 3144, 2309, 2327, 1891, 2289, 2140, 2142],
	// Bronze to runite bars, the hammer, nails, cannonballs, and rune / mithril / adamant / steel work.
	smithing: [2349, 2351, 2353, 2357, 2359, 2361, 2363, 2347, 1539, 2, 1127, 1079, 1163, 1201, 1333, 1119, 1121, 1123],
};
const FLOAT_COUNT = [5, 7];
const floating = (k, ticks, r) =>
	shuffled(SKILL_FLOAT[k] || [], r)
		.slice(0, int(r, FLOAT_COUNT[0], FLOAT_COUNT[1]))
		.map((item, i, all) => ({
			id: `float${i}`,
			item,
			at: [0, 0],
			height: 110,
			scale: 100,
			orbit: { around: 'me', radius: playerRing(null), periodTicks: ticks, phase: i / all.length },
		}));
// The 99 fireworks go off about this many ticks in (each skill shows only about 5 ticks).
const SKILL_RESULT = 1;
const placeGround = p => {
	const R = PLACE_REACH;
	return {
		from: [p.me[0] - R, p.me[1] - R, 0],
		size: [2 * R + 1, 2 * R + 1],
		fade: 3,
		place: p.me,
		...(p.view ? { view: p.view } : {}),
		...(p.open ? { open: true } : {}),
	};
};
// Firemaking, played ONCE (sim `once`): the player lights a log, steps one tile west, lights the
// next, line after line until the scene's 1500 ticks. Every line runs from off the view's left to off its right
// (FIRE_FROM -> FIRE_LAST; the frame shows scene x -9..10 at every stage size): he is shown off screen, lights the
// first logs there and walks off the right edge, hidden at FIRE_GONE. Lines alternate between the two rows open
// across that whole width (map y 3430 from x 3170 to 3199, y 3429 from 3166 to 3209, cache collision; 3428 and 3432
// hold building walls), and a row's next line waits until its last line's fires and ashes are all gone, so at most
// two lines are ever up. Each fire burns its OWN FIRE_BURN ticks (60-90 s), turns to the game's ground item Ashes
// (592), which despawn ASH_TICKS (60 s) later. Seen from the north (the place's `view`) west is the viewer's right;
// 512 is the map's west. The camera frames only FIRE_FRAME; the page keeps the scene's start time (onceStart).
const ASHES = 592;
const FIRE_FROM = { 0: -11, '-1': -14 }; // a row's first column (map x 3199 / 3202), off the view's left
const FIRE_LAST = 12; // the last column he lights, off the view's right; he walks on to FIRE_GONE and is hidden there
const FIRE_GONE = 14;
const FIRE_FRAME = [
	[-7, 0],
	[8, 0],
];
// The phone band (a tall stage) is too narrow for sixteen columns: it frames eleven, from where he opens.
const FIRE_FRAME_TALL = [
	[-7, 0],
	[3, 0],
];
// Pace from the recorded firemaking sessions (725 logs): ticks from laying a log to stepping west
// (the fire shows a tick after the step), and from that step to laying the next log, [ticks, count]. A light of 3+
// ticks plays seq 733 on the lay, again every 4 ticks; a quicker one plays none.
const FIRE_LIGHT = [[0, 79], [1, 139], [2, 10], [3, 414], [4, 6], [5, 10], [7, 34], [9, 7], [11, 12]];
const FIRE_GAP = [[2, 12], [3, 159], [4, 92], [5, 19], [6, 98], [7, 126], [8, 69]];
const FIRE_BURN = [100, 150]; // ticks: 60-90 s
const ASH_TICKS = 100; // 60 s
// The column he stands on as the scene opens, fires burning behind him to the left edge: anywhere across the view
// ("a random position on screen when we first view it"), inside the phone's narrower frame too.
const FIRE_OPEN = [-7, 3];
// Lit a bit faster (three quarters through the second line while the first is ashes): the
// recorded pace with the walk to the next log halved (never under 2 ticks) and a slow light cut at FIRE_LIGHT_MAX,
// about 5.3 ticks a log where the recordings average 6.9.
const FIRE_GAP_SHARE = 0.5;
const FIRE_LIGHT_MAX = 5;
const FIRE_AWAY = 14; // ticks between leaving the view and the next line (the run back, off screen)
const FIRE_TICKS = 1500; // the sim's longest once scene
const drawCount = (r, table) => {
	let x = r() * table.reduce((s, [, n]) => s + n, 0);
	for (const [v, n] of table) if ((x -= n) < 0) return v;
	return table[table.length - 1][0];
};
const fireLine = (o, r = seeded(1)) => {
	const p = SKILL_PLACES.firemaking;
	const rows = r() < 0.5 ? [0, -1] : [-1, 0];
	const colsOf = y => Array.from({ length: FIRE_LAST - FIRE_FROM[y] + 1 }, (_, i) => FIRE_FROM[y] + i);
	const player = skillWear('firemaking', false);
	const look = lookOf(o);
	// One set of props per row and column, shown again for a later line on that row.
	const key = (y, x) => `${y + 1}_${x + 16}`;
	const locs = rows.flatMap(y => colsOf(y).map(x => ({ id: `fire${key(y, x)}`, loc: FIRE, at: [x, y], hidden: true })));
	// The scene's own floor items (the one place the floor holds any): each log laid, then lit, then the ashes it leaves.
	const items = rows.flatMap(y =>
		colsOf(y).flatMap(x => [
			{ id: `log${key(y, x)}`, item: ITEM.logs, at: [x, y], height: 0, spin: 0, flat: true, hidden: true },
			{ id: `ash${key(y, x)}`, item: ASHES, at: [x, y], height: 0, spin: 0, flat: true, hidden: true },
		]),
	);
	// Built on a clock that starts at the first line's first log; `shift` (the tick of the opening log) is tick 0.
	const openX = int(r, FIRE_OPEN[0], FIRE_OPEN[1]);
	const free = new Map(); // row -> tick its last line's ashes all went
	const actors = [];
	const steps = [];
	let shift = 0;
	let end = 0;
	let next = 0; // the earliest tick the next line may start
	for (let n = 0; ; n++) {
		const y = rows[n % 2];
		const cols = colsOf(y);
		// Each line its own actor (the same player), shown off the view's left a tick before his first log.
		const id = n ? `me${n}` : 'me';
		// Per log: laid at `lay`, he steps west `light` ticks later; the next log goes down `gap` ticks after that
		// step, the tick after the arrival at the earliest, standing on seq 808 from the arrival (a step leaves the
		// light as his seq, and a stand tick with it showed the light resuming mid-way).
		const plan = cols.map(() => ({
			light: Math.min(FIRE_LIGHT_MAX, drawCount(r, FIRE_LIGHT)),
			gap: Math.max(2, Math.round(drawCount(r, FIRE_GAP) * FIRE_GAP_SHARE)),
			burn: int(r, FIRE_BURN[0], FIRE_BURN[1]),
		}));
		const lay = [];
		let at = 1;
		for (const q of plan) lay.push(at), (at += q.light + q.gap);
		const t0 = Math.max(next, (free.get(y) ?? -Infinity) + 1);
		if (n === 0) shift = t0 + lay[openX - cols[0]];
		const lineEnd = t0 + Math.max(...lay.map((l, i) => l + plan[i].light + 1 + plan[i].burn + ASH_TICKS));
		if (n && lineEnd - shift >= FIRE_TICKS) break;
		actors.push({ id, player, ...look, at: [n ? cols[0] : openX, y], face: 512, ...(n ? { hidden: true } : {}) });
		if (n) steps.push({ at: t0, show: [id] });
		cols.forEach((x, i) => {
			const k = key(y, x);
			const laid = t0 + lay[i];
			const { light } = plan[i];
			const stepAt = laid + light;
			const lit = stepAt + 1;
			const ash = lit + plan[i].burn;
			const gone = ash + ASH_TICKS;
			const last = i === cols.length - 1;
			steps.push({ at: laid, actor: id, ...(light >= 3 ? { seq: FIREMAKE } : {}), show: [`log${k}`] });
			for (let s = laid + 3; light >= 3 && s < stepAt - 1; s += 4) steps.push({ at: s, actor: id, seq: FIREMAKE });
			steps.push(
				{ at: stepAt, actor: id, move: { to: [last ? FIRE_GONE : x + 1, y], click: false } },
				{ at: lit, ...(last ? {} : { actor: id, seq: READY }), show: [`fire${k}`], hide: [`log${k}`] },
				{ at: ash, hide: [`fire${k}`], show: [`ash${k}`] },
				{ at: gone, hide: [`ash${k}`] },
			);
			end = Math.max(end, gone);
		});
		free.set(y, lineEnd);
		// Off the view's right: hidden as he reaches FIRE_GONE.
		const off = t0 + lay[cols.length - 1] + plan[cols.length - 1].light + (FIRE_GONE - FIRE_LAST);
		steps.push({ at: off, hide: [id] });
		end = Math.max(end, off);
		next = off + FIRE_AWAY;
	}
	// Open mid-line: what happened before the opening log is the props' starting state, his steps before it are gone.
	const hidden = new Map([...locs, ...items].map(pr => [pr.id, true]));
	const kept = [];
	for (const s of steps.sort((a, b) => a.at - b.at)) {
		if (s.at >= shift) {
			kept.push({ ...s, at: s.at - shift });
			continue;
		}
		for (const pr of s.show || []) if (hidden.has(pr)) hidden.set(pr, false);
		for (const pr of s.hide || []) if (hidden.has(pr)) hidden.set(pr, true);
	}
	const settle = pr => (hidden.get(pr.id) ? pr : (({ hidden: _, ...rest }) => rest)(pr));
	return {
		once: true,
		loop: end - shift + 1,
		frame: FIRE_FRAME,
		frameTall: FIRE_FRAME_TALL,
		actors,
		locs: locs.map(settle),
		items: items.map(settle),
		steps: kept,
		ground: {
			// The street from past FIRE_GONE to past the first column, 11 deep (scene x -16..16, clear of the faded rim).
			from: [p.me[0] - 16, p.me[1] - 5, 0],
			size: [33, 11],
			fade: 3,
			place: p.me,
			view: p.view,
			open: true,
		},
	};
};
// Mining (the walking round looked bad): Al Kharid's three-rock iron spot, one tile touching three
// iron rocks (west, north, south; map x, y, loc, rotation from the cache map), so he never walks. Pace from the
// recorded mining sessions: the swing is sent again each attempt, 3-4 ticks apart, the rock
// empties on the ore and iron grows back MINE_RESPAWN ticks later. Per rock 1-2 attempts (MINE_TRIES ticks each);
// on the ore he stands (seq 808 ends the swing, which would loop on) and turns to the next rock, swinging the tick
// after. The loop is the round of all three, so its wrap is his next swing at the first rock; a rock's respawn that
// falls past the wrap starts the loop empty. A face is a MAP face (fine in a place).
const MINE_SPOT = [3295, 3310];
const MINE_ROCKS = [
	[3294, 3310, 11364, 1],
	[3295, 3311, 11364, 1],
	[3295, 3309, 11365, 0],
];
const MINE_TRIES = 3;
const MINE_RESPAWN = 9;
// A map orientation (0 south, 512 west, 1024 north, 1536 east) from a tile to the rock beside it.
const faceRock = ([sx, sy], [x, y]) => (x < sx ? 512 : x > sx ? 1536 : y > sy ? 1024 : 0);
const mineRound = (r, at, swing = MINE) => {
	const order = shuffled([0, 1, 2], r);
	// One rock takes two attempts, now and then two do.
	const tries = order.map(() => 1);
	tries[int(r, 0, 2)] = 2;
	if (r() < 0.25) tries[int(r, 0, 2)] = 2;
	const steps = [];
	const empties = [];
	let t = 0;
	order.forEach((rock, n) => {
		if (n) steps.push({ at: t, actor: 'me', seq: swing });
		for (let k = 1; k < tries[n]; k++) steps.push({ at: t + k * MINE_TRIES, actor: 'me', seq: swing });
		t += tries[n] * MINE_TRIES;
		empties.push([rock, t]);
		const next = order[(n + 1) % 3];
		steps.push({ at: t, actor: 'me', seq: READY }, { at: t, actor: 'me', face: faceRock(MINE_SPOT, MINE_ROCKS[next]) });
		t += 1;
	});
	const loop = t;
	steps.unshift({ at: 0, actor: 'me', seq: swing });
	// The loop is 3 x 4+ ticks, so every rock is back before he turns to it again.
	const wraps = new Set();
	for (const [rock, e] of empties) {
		const back = e + MINE_RESPAWN;
		steps.push({ at: e, hide: [`rock${rock}`], show: [`spent${rock}`] });
		if (back < loop) steps.push({ at: back, show: [`rock${rock}`], hide: [`spent${rock}`] });
		else if (back > loop) {
			wraps.add(rock);
			steps.push({ at: back - loop, show: [`rock${rock}`], hide: [`spent${rock}`] });
		}
	}
	const locs = MINE_ROCKS.flatMap(([x, y, loc, rotation], i) => [
		{ id: `rock${i}`, loc, at: at([x, y]), rotation, ...(wraps.has(i) ? { hidden: true } : {}) },
		{ id: `spent${i}`, loc: SPENT_ROCK[loc], at: at([x, y]), rotation, ...(wraps.has(i) ? {} : { hidden: true }) },
	]);
	return { at: at(MINE_SPOT), beside: `rock${order[0]}`, locs, steps: steps.sort((a, b) => a.at - b.at), loop };
};
// v: a later showing's draw (null on the first): his kit and the floating items; `r` keeps the tour and timing.
const skillScene = (o, k, fireworks, r, ticks, v = null) => {
	const result = int(r, SKILL_RESULT - 1, SKILL_RESULT + 1);
	const kit = skillKit(k, v, SKILLS[k].seq, true);
	const s = SKILLS[k];
	const p = SKILL_PLACES[k];
	const view = p.view || 0;
	const at = xy => placeAt(p.me, view, xy);
	const actors = [];
	const locs = [];
	const items = [];
	const steps = [];
	if (s.npc) actors.push({ id: 'spot', npc: s.npc, at: at(p.at), face: 'viewer' });
	if (s.loc) locs.push({ id: 'prop', loc: s.loc, at: at(p.at), rotation: p.rot || 0 });
	// One draw of `r` seeds the tour, so the other skills' draws stay as they were.
	const tour = s.rocks ? mineRound(seeded(int(r, 1, 1e9)), at, kit.seq) : null;
	// nothing lands on the floor (no logs, ore or catch); the items orbiting him are enough.
	actors.push({
		id: 'me',
		player: [...kit.wear, ...(kit.tool ? [kit.tool] : []), ...(fireworks ? [SKILL_KITS[k].cape] : [])],
		...lookOf(o),
		at: tour ? tour.at : [0, 0],
		beside: tour ? tour.beside : s.npc ? 'spot' : 'prop',
		...(tour ? {} : { seq: kit.seq }),
	});
	if (tour) {
		locs.push(...tour.locs);
		steps.push(...tour.steps);
	}
	// The level-up fireworks, in the skill cape.
	if (fireworks) steps.push({ at: result, actor: 'me', spot: { id: FIREWORKS, height: 0 } });
	return {
		loop: tour ? tour.loop : ticks,
		actors,
		locs,
		// One orbit a loop, so the items never jump at the wrap.
		items: [...items, ...floating(k, tour ? tour.loop : ticks, mixOf(r, v))],
		steps,
		ground: placeGround({ ...p, view }),
		petTiles: (SKILL_PET_TILES[k] || []).map(at),
	};
};
// XP: all five skills in turn (order random per page load), each in its own place and outfit, the
// 99 level-up fireworks (and the skill cape) at the last one.
const XP_SKILLS = ['woodcutting', 'fishing', 'mining', 'cooking', 'smithing']; // not firemaking: it plays once (fireLine)
// the card walks its skills once, quickly (2026-12-16: the card still took too long). Each shows XP_MS; inside
// a card the swap is a fade of about a tick, so about 5 ticks of its XP_TICKS loop play and it never replays; the page
// waits for sceneMs(set) before it leaves the card, so the last skill and its 99 fireworks (SKILL_RESULT, early) play.
const XP_TICKS = 11;
const XP_MS = 6000; // 3.5 s "flicks between each scene too quickly"
const xp = (o, r = seeded(1), v = null) => {
	const names = shuffled(XP_SKILLS, r);
	return {
		rotate: names.map((k, i) => skillScene(o, k, i === names.length - 1, r, XP_TICKS, v)),
		every: XP_MS,
		labels: names.map(k => k[0].toUpperCase() + k.slice(1)),
	};
};

// ---- Busiest month: Lord Drakan, then the Maggot King, each in its own lair, one after the other
// (a rotation: the stage despawns one lair and spawns the next). Ids, tiles and tick gaps are the recordings':
// replays/community/quests/OSRS-TheBloodMoonRises-4272-rev239 (Drakan's last fight, "D t<tick>") and
// replays/bosses/OSRS-Maggot (seven kills, "M t<tick>"). a couple of randomised, intense fights,
// specials and dodges back to back, and neither boss dies: the card moves on mid-fight, and each loop ends with both
// back on the tiles it began on, so a held card wraps with no jump.
const DRAKAN = {
	npc: 16204, // myq6_lowerniel_final_combat: size 2, stand 14300; every seq of the takes is its own skeleton's
	dust: 2953, // zebak_roar_wave_dust_short: the floor burst on every tile a jab, stab, swipe or spin strikes
	// The castle roof (map square 10106, plane 3), seen from the south (the player nearest the viewer, his back
	// to us, Drakan beyond him attacking toward the camera): the tiles anyone stands on in the recordings.
	roof: [2497, 2511, 7831, 7846],
	ground: { from: [2494, 7828, 3], size: [21, 21] },
	// The fight needs the hallowed flail (wiki, The Blood Moon Rises: "best melee setup including the mandatory
	// hallowed flail"); both recordings swing only it (seq 14244) and spec with a godsword swapped in (seq 7642,
	// spotanim 1212), then swap the flail and defender back.
	flail: { weapon: 33718, seq: 14244, speed: 4, hit: [1, 28], land: 1 },
};
// Setups a showing draws (SLOTS order, ids by name in the cache obj dump): the recordings' own (black slayer helmet
// (i), max cape, blood fury, bandos, avernic defender), then other melee sets round the flail. `spec`: the weapon
// swapped in for one special attack, its seq and spotanim (BGS recorded; dragon warhammer from the sim's spec data).
const DRAKAN_SPECS = {
	bgs: { weapon: 11804, seq: 7642, spot: 1212, twoHanded: true },
	dwh: { weapon: 13576, seq: 1378, spot: 1292 },
};
const DRAKAN_SETS = [
	{ ids: [19641, 13342, 24780, 11832, 11834, 22981, 13239, 33718, 22322], spec: 'bgs' }, // the recordings'
	{ ids: [26382, 21295, 19553, 26384, 26386, 22981, 13239, 33718, 22322], spec: 'bgs' }, // torva, infernal cape
	{ ids: [24419, 21285, 29801, 24420, 24421, 22981, 13239, 33718, 22322], spec: 'dwh' }, // inquisitor's, rancour
	{ ids: [22326, 21295, 19553, 22327, 22328, 7462, 13239, 33718, 22322], spec: 'dwh' }, // justiciar
	{ ids: [10828, 6570, 6585, 11832, 11834, 7462, 11840, 33718, 12954], spec: 'bgs' }, // neitiznot, fire cape, fury
];
// How long the stage shows each fight (in the card the swap is a 0.45 s fade and the old fight plays on under it; the
// summary's slower swap comes out of the same time): the card ~29 s, under its 30 s cap. Both loops run longer
// (Drakan 50+ ticks, the Maggot King 29+), so neither restarts in sight.
export const DRAKAN_MS = 16000;
const MAGGOT_MS = 13000;
// The fight is joined from real takes of the recordings (./_drakan.js, "src" names each one's recording and ticks):
// an opening where he faces south and comes at the player (the player's back to us), then up to three takes where he
// turns about the roof after him, joined where the player stands on the same side of him, both standing, out of a
// combo; each squeezed (`takeTicks`), so his specials come back to back. Then both go back to the opening's tiles
// (`regroup`) and the loop starts over. Each showing opens on another opening and the builder's `r` picks one of its
// chains. Every tick, tile, seq, spotanim, strike tile and hit on the player is the take's; the player's swings are
// the flail's (DRAKAN.flail, in a DRAKAN_SETS setup drawn per showing, one of them a spec), dropped where he steps on
// or just after one (his seq would stop for the step) or within DRAKAN_SWING ticks of the last. Every combo of the
// takes is a four-move chain (_drakan.js).
const DRAKAN_LEN = [50, 90]; // squeezed ticks of the takes together
const DRAKAN_HOME = 3; // most tiles his last take may leave him from his first tile (the walk back)
const DRAKAN_SETTLE = 2; // still ticks after both are back, before the loop starts over
const DRAKAN_SWING = 4;
const DRAKAN_SEEN = Math.ceil(DRAKAN_MS / 600); // ticks the camera frames: what the card shows
// His specials (seqs) and the spotanims of a plain moment (his wing brushing a hit aside); a tick with neither, no
// move and no strike is still. A run of still ticks keeps its first DRAKAN_QUIET (the last special settles).
const DRAKAN_SPECIAL = new Set([14317, 14319, 14321, 14323, 14325, 14327, 14329, 14333, 14335]);
const DRAKAN_BRUSH = new Set([3882, 3883, 3884]);
const DRAKAN_QUIET = 2;
// The scene tick the camera starts to pull out from the two of them and the ticks it takes: done before his drive
// toward the viewer takes the player off the bottom of the close framing (checked from sim:actors feet).
const DRAKAN_PULL = [2, 8];
const DRAKAN_HEADROOM = 3; // rows the far framing reaches past the farthest tile anyone stands on
const DRAKAN_PITCH = 900; // JAU14, lower than the empty stage's own
// The stage camera follows the two of them (sim scene `follow`; an older sim build keeps `frame` / `camera`): Drakan,
// the taller, at most size[1] of the stage's height (the opening's close shot), wider only as far as their gap needs.
const DRAKAN_FOLLOW = { actors: ['me', 'drakan'], margin: 0.05, size: [0.28, 0.6] };
const stirs = ({ k, v }) =>
	'dDpPxu'.includes(k) ||
	(k === 's' && DRAKAN_SPECIAL.has(Number(v))) ||
	(k === 'g' && !DRAKAN_BRUSH.has(Number(v))) ||
	(k === 'q' && v !== '829');
// A take's ticks, parsed and squeezed once: every tick from 0 (empty ones too) as [{ t, ev: [{ k, v }], still }], a
// run of still ticks cut to its first DRAKAN_QUIET (nobody moves in a still tick, so tiles are untouched); a cut
// tick's plain swing, hits and eating go with it, his last facing in it moves to the next kept tick.
const takeParsed = new Map();
const takeTicks = take => {
	let out = takeParsed.get(take);
	if (out) return out;
	const by = new Map(
		take.ticks.map(line => {
			const [t, ...tokens] = line.split(' ');
			return [Number(t), tokens.map(s => ({ k: s[0], v: s.slice(1) }))];
		}),
	);
	out = [];
	let run = 0;
	let face = null;
	for (let t = 0; t < take.len; t++) {
		const ev = by.get(t) || [];
		const still = t > 0 && !ev.some(stirs);
		run = still ? run + 1 : 0;
		if (still && run > DRAKAN_QUIET) {
			face = ev.filter(e => e.k === 'f').pop() || face;
			continue;
		}
		out.push({ t: out.length, ev: face && !ev.some(e => e.k === 'f') ? [face, ...ev] : ev, still });
		face = null;
	}
	takeParsed.set(take, out);
	return out;
};
const xyOf = v => v.split(',').map(Number);
// Every tile of `list` (relative to map tile `d`) on the roof's floor.
const onRoof = (d, list) => {
	const [x0, x1, y0, y1] = DRAKAN.roof;
	return list.every(([x, y]) => d[0] + x >= x0 && d[0] + x <= x1 && d[1] + y >= y0 && d[1] + y <= y1);
};
const sameTile = (a, b) => a[0] === b[0] && a[1] === b[1];
// Where a take goes (tiles relative to his SW tile at its start): his SW tile at its end, the player's tile then
// relative to it, and every tile either of them stands on (his whole footprint).
const takeSpan = take => {
	let d = [0, 0];
	let p = take.p;
	const tiles = [d, [1, 1], p];
	for (const { ev } of takeTicks(take))
		for (const { k, v } of ev) {
			if (k === 'd' || k === 'D') {
				d = xyOf(v);
				tiles.push(d, [d[0] + 1, d[1] + 1]);
			} else if (k === 'p' || k === 'P' || k === 'x') {
				p = xyOf(v).slice(0, 2);
				tiles.push(p);
			}
		}
	return { end: d, off: [p[0] - d[0], p[1] - d[1]], tiles };
};
// The walk back to the opening's tiles (map tiles): the player runs out past the side of him nearest the roof's
// middle on the far row, down it and along his front to where he began, then Drakan walks back once the player
// is clear of the rows he walks through. Only from a take that leaves the player on his far side (north) to an
// opening with the player on his near side (south).
const regroupLegs = (dEnd, pEnd, d0, me0) => {
	const ex = Math.max(dEnd[0], d0[0]) + 2;
	return [[ex, pEnd[1]], [ex, me0[1]], me0];
};
// Every fight the takes allow: [[{ take, d (his SW map tile as it starts) }, ...], ...], built once: an opening and
// one to three takes after it, DRAKAN_LEN squeezed ticks together, both on the roof the whole way, the last ending
// with him within DRAKAN_HOME tiles of where he began and the player behind him, so the walk back stays clear of him.
let drakanChains = null;
const drakanPlans = () => {
	if (drakanChains) return drakanChains;
	const out = [];
	const walk = (parts, d, off, len) => {
		const o = parts[0];
		const me0 = [o.d[0] + o.take.p[0], o.d[1] + o.take.p[1]];
		const legs = regroupLegs(d, [d[0] + off[0], d[1] + off[1]], o.d, me0);
		if (
			parts.length > 1 &&
			len >= DRAKAN_LEN[0] &&
			len <= DRAKAN_LEN[1] &&
			off[1] >= 2 &&
			o.take.p[1] < 0 &&
			Math.max(Math.abs(d[0] - o.d[0]), Math.abs(d[1] - o.d[1])) <= DRAKAN_HOME &&
			onRoof([0, 0], legs)
		)
			out.push(parts);
		if (parts.length > 3 || len >= DRAKAN_LEN[1]) return;
		for (const take of DRAKAN_MIDDLES) {
			const s = takeSpan(take);
			if (parts.some(q => q.take === take) || !sameTile(take.p, off) || !onRoof(d, s.tiles)) continue;
			walk([...parts, { take, d }], [d[0] + s.end[0], d[1] + s.end[1]], s.off, len + takeTicks(take).length);
		}
	};
	for (const take of DRAKAN_OPENINGS) {
		const s = takeSpan(take);
		if (onRoof(take.d, s.tiles))
			walk([{ take, d: take.d }], [take.d[0] + s.end[0], take.d[1] + s.end[1]], s.off, takeTicks(take).length);
	}
	drakanChains = out;
	return out;
};
// `first`: the opening, from the page's per-card draw plus the showing, so back-to-back showings never open alike.
const drakanFight = (o, r = seeded(1), first0 = null) => {
	const D = DRAKAN;
	const p = D.flail;
	// The setup: one per showing, the next showing the next one (never the same twice in a row).
	const set = first0 === null ? pick(DRAKAN_SETS, r) : DRAKAN_SETS[first0 % DRAKAN_SETS.length];
	const gear = setOf(set.ids);
	const plans = drakanPlans();
	const openings = [...new Set(plans.map(c => c[0].take))];
	const opening = first0 === null ? pick(openings, r) : openings[first0 % openings.length];
	const plan = pick(
		plans.filter(c => c[0].take === opening),
		r,
	);
	// The player's first tile is scene [0, 0]: the empty stage's fit always takes in the scene's front row, so the
	// camera's close start frames the two of them, not the roof's middle.
	const d0 = opening.d;
	const me0 = [d0[0] + opening.p[0], d0[1] + opening.p[1]];
	const at = xy => placeAt(me0, 0, xy);
	const steps = [];
	const swings = [];
	const moved = new Set();
	const tiles = [];
	let t0 = 0;
	let dEnd = d0;
	let pEnd = me0;
	for (const { take, d } of plan) {
		// Take tile [x, y] is map tile d + [x, y].
		const map = v => {
			const [x, y, c] = xyOf(v);
			return [[d[0] + x, d[1] + y], c];
		};
		for (const { t, ev } of takeTicks(take)) {
			const T = t0 + t;
			for (const { k, v } of ev) {
				if (k === 'f') steps.push({ at: T, actor: 'drakan', face: Number(v) });
				else if (k === 'd' || k === 'D') {
					const [to] = map(v);
					dEnd = to;
					if (T < DRAKAN_SEEN) tiles.push(to, [to[0] + 1, to[1] + 1]);
					steps.push({
						at: T,
						actor: 'drakan',
						move: { to: at(to), click: false, ...(k === 'D' ? { run: true } : {}) },
					});
				} else if (k === 's') steps.push({ at: T, actor: 'drakan', seq: Number(v) });
				else if (k === 'g') steps.push({ at: T, actor: 'drakan', spot: { id: Number(v), height: 0 } });
				else if (k === 'p' || k === 'P' || k === 'x') {
					const [to, cycles] = map(v);
					pEnd = to;
					if (T < DRAKAN_SEEN) tiles.push(to);
					moved.add(T);
					const move = k === 'x' ? { to: at(to), exact: cycles } : { to: at(to), ...(k === 'P' ? { run: true } : {}) };
					steps.push({ at: T, actor: 'me', move });
				} else if (k === 'q') {
					// A recorded godsword spec (7642) is left out: here he holds the flail (the scene's own spec swaps in).
					if (v !== String(DRAKAN_SPECS.bgs.seq)) steps.push({ at: T, actor: 'me', seq: Number(v) });
				} else if (k === 'a') swings.push({ at: T, amount: v === '' ? undefined : Number(v) });
				else if (k === 'h') steps.push({ at: T, actor: 'me', by: 'drakan', hit: { amount: Number(v) } });
				else if (k === 'u')
					for (const xy of v.split(';')) steps.push({ at: T, mapAnim: { id: D.dust, at: at(map(xy)[0]) } });
			}
		}
		t0 += takeTicks(take).length;
	}
	// The walk back (regroupLegs), from the tick after the last take: the player runs each leg (two tiles a tick), he
	// walks home once the player is past him and the last leg (along his front) waits for him to be home; then both
	// stand DRAKAN_SETTLE ticks and the loop starts over.
	let T = t0;
	let from = pEnd;
	let home = T;
	regroupLegs(dEnd, pEnd, d0, me0).forEach((to, i) => {
		const n = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
		if (i === 2) T = Math.max(T, home);
		const ticks = Math.ceil(n / 2);
		if (n) {
			steps.push({ at: T, actor: 'me', move: { to: at(to), run: true } });
			for (let k = 0; k < ticks; k++) moved.add(T + k);
		}
		T += ticks;
		from = to;
		if (i === 0) {
			const walkHome = Math.max(Math.abs(dEnd[0] - d0[0]), Math.abs(dEnd[1] - d0[1]));
			steps.push({ at: T, actor: 'drakan', face: 'me' });
			if (walkHome) steps.push({ at: T, actor: 'drakan', move: { to: at(d0), click: false } });
			home = T + walkHome;
		}
	});
	const loop = Math.max(T, home) + DRAKAN_SETTLE;
	const kept = [];
	for (const s of swings)
		if (
			s.at < t0 &&
			!moved.has(s.at) &&
			!moved.has(s.at + 1) &&
			!(kept.length && s.at - kept[kept.length - 1].at < DRAKAN_SWING)
		)
			kept.push(s);
	// One swing (on screen if one is) is the special: the spec weapon on the tick before (a two-handed one takes the
	// defender off with it), the flail and then the defender back on the two ticks after it; only a swing the flail
	// swings again soon after (he switches back to fight on, not to stand about).
	const spec = DRAKAN_SPECS[set.spec];
	const soon = s => kept.some(n => n.at > s.at && n.at <= s.at + 2 + SWITCH_TO_ATTACK);
	const free = kept.filter(s => s.at >= 3 && s.at + 3 < loop && soon(s));
	const seen = free.filter(s => s.at < DRAKAN_SEEN);
	const specAt = free.length ? pick(seen.length ? seen : free, r).at : -1;
	for (const s of kept) {
		if (s.at !== specAt) {
			attack(steps, r, p, s.at, loop, { foe: 'drakan', amount: s.amount });
			continue;
		}
		const off = spec.twoHanded ? { shield: 0 } : {};
		steps.push({ at: s.at - 1, actor: 'me', wear: wear({ slots: gear }, { weapon: spec.weapon, ...off }) });
		steps.push({ at: s.at, actor: 'me', spot: { id: spec.spot, height: 0 } });
		attack(steps, r, { ...p, seq: spec.seq }, s.at, loop, { foe: 'drakan', amount: s.amount });
		if (spec.twoHanded) steps.push({ at: s.at + 2, actor: 'me', wear: wear({ slots: gear }, off) });
		steps.push({ at: s.at + (spec.twoHanded ? 3 : 2), actor: 'me', wear: wear({ slots: gear }) });
	}
	const first = [d0, [d0[0] + 1, d0[1] + 1], me0];
	// The four corners of the tiles in `list`, `beyond` more rows past the farthest (map north, away from the viewer):
	// their bodies stand up from their tiles, so a fight on the far row had their heads near the stage's top edge.
	const corners = (list, beyond = 0) => {
		const xs = list.map(v => v[0]);
		const ys = list.map(v => v[1]);
		const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys) + beyond];
		return [at([x0, y0]), at([x0, y1]), at([x1, y0]), at([x1, y1])];
	};
	return {
		loop,
		actors: [
			{ id: 'drakan', npc: D.npc, at: at(d0), face: 'me' },
			{ id: 'me', player: wear({ slots: gear }), ...lookOf(o), at: at(me0), face: 'drakan', overhead: 'melee' },
		],
		steps,
		frame: corners([...first, ...tiles]),
		// Low and close over the player's shoulder (his back to us, Drakan coming at him), then out to every tile the
		// fight covers while the stage shows it (DRAKAN_SEEN) as he drives the player back. Framing the whole loop drew
		// them small; a card held past it can see them walk off an edge of the roof's frame. A stage with `follow` uses
		// that instead.
		pitch: DRAKAN_PITCH,
		follow: DRAKAN_FOLLOW,
		camera: {
			from: corners(first),
			to: corners([...first, ...tiles], DRAKAN_HEADROOM),
			start: DRAKAN_PULL[0],
			ticks: DRAKAN_PULL[1],
		},
		ground: { ...D.ground, fade: 3, place: me0, view: 0, open: true },
	};
};
// The Maggot King (sim docs/bosses/maggot-king.md; M = its recording, map tiles). In a place an npc's `at` is its SW
// tile, so his 5 x 5 footprint is x sw..sw+4, y sw..sw+4.
const MAGGOT = {
	npc: 15742, // maggot_king: size 5, facing south all fight
	seq: { ranged: 13933, magic: 13934, screech: 13922, slam: 13925 },
	spot: {
		ranged: 1792,
		magic: 3445,
		impact: 2293,
		splat: 3999,
		screech: 3793,
		roar: 3794,
		pile: 3796,
		frag: 3797,
		pileShadow: 1447,
		shadow: 3998,
		dust: 2953,
	},
	loc: { ranged: 33423, magic: 33424 }, // the bile a spit or slam leaves: poisonous, sticky
	// His lair (map square 11645): the tile scene [0, 0] is, and the player's floor (x 2904-2918, y 8033-8036).
	place: [2911, 8035],
	ground: { from: [2900, 8029, 0], size: [23, 18] },
	floor: [2904, 8033, 2918, 8036],
	// His SW row far off (past the bones at y 8037: no melee weapon reaches him) and near (on the bones: the floor's
	// top row y 8036 is next to him), and the SW columns used (his 5 columns over the floor).
	farY: 8039,
	nearY: 8037,
	swX: [2905, 2912],
	// A screech launches an ur-maggot larva (M t99-t110): added at x 2907 (west) or 2917 (east), y 8043, on the
	// screech's 3rd tick flying (seq 13914), a tile south a tick to land on y 8035 eight ticks later; a bow shot while
	// it flies kills it (M: the webweaver bow at +5, its 30 the tick after it lands, death seq 1272 two ticks on).
	larva: { npc: 15743, fly: 13914, death: 1272, x: [2907, 2917], y: [8043, 8035] },
};
// What the player fights the king with (M: worn sets and seqs; ids by name in the cache obj dump, seqs gameval).
// Far off he is shot or burned from the floor, near he is struck on the slam's landing; a larva is shot with a bow.
export const MAGGOT_GEAR = {
	// Zaryte crossbow, dragon bolts (M t24-t140: seq 9168, bolts 1468 41 -> 61 cycles)
	zcb: {
		weapon: 26374,
		seq: 9168,
		speed: 5,
		hit: [1, 46],
		land: 2,
		shot: { id: 1468, delay: 41, sh: 177, eh: 146, slope: 5 },
	},
	// Harmonised nightmare staff casting Fire Surge (sim spells.ts: seq 7855, cast 1464, travel 1465, impact 1466)
	surge: {
		weapon: 24423,
		seq: 7855,
		speed: 4,
		hit: [1, 45],
		land: 3,
		shot: { id: 1465, launch: 1464, launchH: 92, delay: 51, sh: 172, eh: 124, slope: 16, impact: 1466 },
	},
	tbow: PROFILE.ranged.high,
	acb: PROFILE.ranged.mid,
	// Bow of faerdhinen (sim table: seq 426, crystal arrow 1887, launch 1888)
	bof: {
		weapon: 25865,
		seq: 426,
		speed: 4,
		hit: [1, 42],
		land: 3,
		shot: { id: 1887, launch: 1888, delay: 41, sh: 163, eh: 146, slope: 15 },
	},
	// Webweaver bow, only for the larvae (M t104: seq 426, launch 2283, arrow 2282 41 -> 91 cycles)
	webweaver: { weapon: 27655, seq: 426, shot: { id: 2282, launch: 2283, delay: 41, sh: 163, eh: 146, slope: 15 } },
	scythe: PROFILE.melee.high,
	maul: { weapon: 21003, seq: 7516, speed: 6, hit: [1, 60], land: 1 }, // elder maul
	whip: PROFILE.melee.mid,
};
// Setups a showing draws (SLOTS order): far, near, and the bow for the larvae when the far weapon is not one; far and
// near of one tier (never a max set beside a budget one). The first is the recording's (masori (f),
// Dizana's max cape, zaryte crossbow / inquisitor's, infernal max cape, rancour, scythe, both on barrows gloves and
// avernic treads); then max mage / torva, masori / inquisitor's, crystal / bandos with the elder maul, and a mid
// tier armadyl / bandos and whip.
const MAGGOT_SETS = [
	{
		far: [27235, 28902, 19547, 27238, 27241, 7462, 31097, 26374, 21000],
		farP: 'zcb',
		near: [24419, 21285, 29801, 24420, 24421, 7462, 31097, 22325, 0],
		nearP: 'scythe',
		bow: 'webweaver',
	},
	{
		far: [21018, 21791, 12002, 21021, 21024, 19544, 13235, 24423, 27251], // ancestral, elidinis' ward (f)
		farP: 'surge',
		near: [26382, 21295, 19553, 26384, 26386, 22981, 13239, 22325, 0], // torva
		nearP: 'scythe',
		bow: 'bof',
	},
	{
		far: [27235, 22109, 19547, 27238, 27241, 26235, 13237, 20997, 0], // masori (f), twisted bow
		farP: 'tbow',
		near: [24419, 21295, 29801, 24420, 24421, 22981, 13239, 22325, 0], // inquisitor's, scythe
		nearP: 'scythe',
	},
	{
		far: [23971, 22109, 19547, 23975, 23979, 26235, 13237, 25865, 0], // crystal, bow of faerdhinen
		farP: 'bof',
		near: [10828, 21295, 19553, 11832, 11834, 22981, 13239, 21003, 0], // neitiznot, bandos, elder maul
		nearP: 'maul',
	},
	{
		far: [11826, 10499, 6585, 11828, 11830, 7462, 11840, 11785, 21000], // armadyl, armadyl crossbow
		farP: 'acb',
		near: [10828, 6570, 6585, 11832, 11834, 7462, 11840, 4151, 12954], // neitiznot, bandos, whip, dragon defender
		nearP: 'whip',
	},
];
// The fight (dense with mechanics, never his death), its phases drawn from `r`: far off past the
// bones (two or three spits of one style, prayed against), the screech (piles and their fragments, a larva shot down
// with a bow) that brings him onto the bones, head slams the player steps out of and punishes in his melee setup, and
// the screech that takes him back to where the loop began, while the player walks back to his first tile and switches
// back. It opens far or near and in a setup (MAGGOT_SETS) by `first` (the page's per-card draw plus the showing, so
// back-to-back showings differ in both). Every player attack is from where he stands (never stepping), a melee one only
// from a tile next to the footprint.
const MAGGOT_GAP = 5; // spit to spit, slam to screech (M: magic 61 of 61 gaps 5)
const MAGGOT_AFTER = 8; // screech to the next attack (M: 11..13; cut so it comes as the fragments land, tick 9)
const MAGGOT_MAX = 120; // planning bound; the loop ends once both are back
// The stage camera follows the king and the player (sim scene `follow`; an older sim build keeps `frame`), widening
// while he is far and closing in when he comes near.
const MAGGOT_FOLLOW = { actors: ['me', 'king'], margin: 0.06, size: [0.25, 0.55], marks: 3 };
const maggotPlan = (o, r, first) => {
	const M = MAGGOT;
	let L = MAGGOT_MAX;
	const at = xy => placeAt(M.place, 0, xy);
	// The setup: one per showing, the next showing the next one (never the same twice in a row).
	const set = first === null ? pick(MAGGOT_SETS, r) : MAGGOT_SETS[first % MAGGOT_SETS.length];
	const farSlots = setOf(set.far);
	const nearSlots = setOf(set.near);
	const farP = MAGGOT_GEAR[set.farP];
	const own = MAGGOT_GEAR[set.nearP];
	const bowP = MAGGOT_GEAR[set.bow || set.farP];
	// The larva bow goes on with the whole far setup (M: the webweaver bow with the masori from melee, 7 pieces, or the
	// bow alone in place of the crossbow and buckler from far); a set whose far weapon is a bow shoots it with that.
	const bowSlots = { ...farSlots, weapon: bowP.weapon, shield: bowP.weapon === farSlots.weapon ? farSlots.shield : 0 };
	const steps = [];
	const locs = [];
	const beats = []; // the king's beats [tick, emit]
	const shots = []; // the player's attacks [tick, profile]
	const stepping = new Set(); // ticks the player steps on
	const bile = new Map(); // map tile -> the loc lying there
	const key = ([x, y]) => `${x},${y}`;
	const [fx0, fy0, fx1, fy1] = M.floor;
	const onFloor = ([x, y]) => x >= fx0 && x <= fx1 && y >= fy0 && y <= fy1;
	const around = ([x, y]) =>
		[-1, 0, 1]
			.flatMap(dx => [-1, 0, 1].map(dy => [x + dx, y + dy]))
			.filter(t => (t[0] !== x || t[1] !== y) && onFloor(t));
	const clampSw = x => Math.max(M.swX[0], Math.min(M.swX[1], x));
	// A walk's tiles as the game takes them: diagonal first, one a tick.
	const pathOf = (from, to) => {
		const out = [];
		for (let [x, y] = from; x !== to[0] || y !== to[1]; ) {
			x += Math.sign(to[0] - x);
			y += Math.sign(to[1] - y);
			out.push([x, y]);
		}
		return out;
	};
	let me;
	let sw;
	// No step on an attack tick or the tick after one (stroll's rule): a walk only on clear ticks, else he stays.
	const shotNear = t => shots.some(([a]) => t === a || t === a + 1);
	// Tiles that hurt from a tick on (bile lying, a splash, a shadow the strike follows): { k, from, to } ticks, to
	// exclusive. He steps onto none of them while they stand, and a step is never on an attack tick.
	const hazards = [];
	let homeKey = '';
	const hurts = (xy, t) => hazards.some(h => h.k === key(xy) && t >= h.from && t < h.to);
	// The tiles to walk from `from` to `to` starting on tick t: the game's diagonal-first path when it is clear, else
	// the shortest one round what hurts (a step a tick, no waiting).
	const route = (t, from, to, most = 12) => {
		const direct = pathOf(from, to);
		if (direct.length > most) return null;
		if (direct.every((xy, k) => !hurts(xy, t + k) && !shotNear(t + k))) return direct;
		let level = [[from]];
		for (let j = 0; j < most; j++) {
			const next = [];
			const seen = new Set();
			for (const trail of level) {
				const [x, y] = trail[trail.length - 1];
				const steps8 = [-1, 0, 1]
					.flatMap(dx => [-1, 0, 1].map(dy => [x + dx, y + dy]))
					.filter(xy => (xy[0] !== x || xy[1] !== y) && onFloor(xy) && !seen.has(key(xy)))
					.sort((a, b) => Math.max(Math.abs(a[0] - to[0]), Math.abs(a[1] - to[1])) - Math.max(Math.abs(b[0] - to[0]), Math.abs(b[1] - to[1])));
				for (const xy of steps8) {
					if (hurts(xy, t + j) || shotNear(t + j)) continue;
					seen.add(key(xy));
					if (xy[0] === to[0] && xy[1] === to[1]) return [...trail.slice(1), xy];
					next.push([...trail, xy]);
				}
			}
			level = next;
		}
		return null;
	};
	const walk = (t, to, most) => {
		const path = route(t, me, to, most);
		if (!path || !path.length || t + path.length > L) return 0;
		path.forEach((_, k) => stepping.add(t + k));
		const direct = pathOf(me, to);
		if (direct.length === path.length && direct.every((xy, k) => sameTile(xy, path[k])))
			steps.push({ at: t, actor: 'me', move: { to: at(to), click: false } });
		else path.forEach((xy, k) => steps.push({ at: t + k, actor: 'me', move: { to: at(xy), click: false } }));
		me = to;
		return path.length;
	};
	const shoot = (t, p) => {
		if (stepping.has(t) || stepping.has(t + 1)) return;
		shots.push([t, p]);
	};
	// Bile lying on a tile from tick t (whatever lay there goes): planned now, shown by the beat that throws it.
	const lay = (t, xy, kind) => {
		const id = `bile${locs.length}`;
		locs.push({ id, loc: M.loc[kind], at: at(xy), hidden: true });
		const old = bile.get(key(xy));
		bile.set(key(xy), id);
		hazards.push({ k: key(xy), from: t, to: Infinity });
		return () => {
			steps.push({ at: t, show: [id] });
			if (old) steps.push({ at: t, hide: [old] });
		};
	};
	// A spit (M t28-33): thrown 45 cycles in, on him 2 ticks after it starts, stopped by the prayer he keeps up; the
	// tile he stands on as it lands and two beside it splash and lie as bile 3 ticks later. He steps off the splash on
	// a clear tick before it sets, staying within 4 columns of the middle (further, and the king steps along after him).
	const spit = (s, kind) => {
		// The tile his home is (where the loop ends) never takes bile, so he can walk back onto it.
		const tiles = [me, ...shuffled(around(me), r).slice(0, 2)].filter(t => key(t) !== homeKey);
		const from = at(me);
		const splash = new Set(tiles.map(key));
		const mid = sw[0] + 2;
		const dest = shuffled(around(me), r).find(
			t => !splash.has(key(t)) && !hurts(t, s + 3) && !bile.has(key(t)) && Math.abs(t[0] - mid) <= 4,
		);
		for (const t of tiles) hazards.push({ k: key(t), from: s + 3, to: s + 5 });
		// He is off the landing on its tick or the next: an attack that stops the step goes instead.
		if (dest && !walk(s + 2, dest) && !walk(s + 3, dest)) {
			for (let i = shots.length - 1; i >= 0; i--) if (shots[i][1] && shots[i][0] >= s + 1 && shots[i][0] <= s + 2) shots.splice(i, 1);
			walk(s + 2, dest);
		}
		const sets = tiles.map(xy => lay(s + 5, xy, kind));
		beats.push([
			s,
			() => {
				steps.push({ at: s, actor: 'king', seq: M.seq[kind] });
				steps.push({
					at: s,
					actor: 'king',
					projectile: { id: M.spot[kind], to: 'me', ticks: 2, delay: 45, startHeight: 260, endHeight: 100, slope: 5 },
				});
				steps.push({ at: s + 2, actor: 'me', by: 'king', spot: { id: M.spot.impact, height: 0 } });
				steps.push({ at: s + 2, actor: 'me', by: 'king', hit: { amount: 0 } });
				for (const xy of tiles) {
					steps.push({ at: s + 2, mapAnim: { id: M.spot.splat, at: at(xy), height: 12 } });
					steps.push({
						at: s + 2,
						projectile: { id: M.spot[kind], from, to: at(xy), ticks: 3, startHeight: 100, endHeight: 0, slope: 50 },
					});
				}
				sets.forEach(f => f());
			},
		]);
	};
	// A head slam (M t147-149): the 3 columns round his middle, all four floor rows, shadowed at once and struck 2 ticks
	// on, three biles of one kind thrown onto them. The player stands in a column (that is what starts it), steps out to
	// the corner on his side the tick after and swings as it lands (M: the scythe at +2); then he steps back into a
	// column, or the king steps a tile toward him (M: from its 4th tick, the tick before the next slam).
	const slam = S => {
		const mid = sw[0] + 2;
		const zone = [mid - 1, mid, mid + 1].flatMap(x => range(fy0, fy1).map(y => [x, y]));
		const kind = r() < 0.5 ? 'ranged' : 'magic';
		const thrown = shuffled(
			zone.filter(t => t[1] < fy1 && key(t) !== homeKey),
			r,
		).slice(0, 3);
		for (const t of zone) hazards.push({ k: key(t), from: S + 2, to: S + 4 });
		const sets = thrown.map(xy => lay(S + 2, xy, kind));
		beats.push([
			S,
			() => {
				steps.push({ at: S, actor: 'king', seq: M.seq.slam });
				for (const t of zone) steps.push({ at: S, mapAnim: { id: M.spot.shadow, at: at(t), height: 12 } });
				for (const xy of thrown)
					steps.push({
						at: S,
						actor: 'king',
						projectile: { id: M.spot[kind], to: at(xy), ticks: 2, startHeight: 50, endHeight: 0, slope: 10 },
					});
				for (const t of zone) steps.push({ at: S + 2, mapAnim: { id: M.spot.dust, at: at(t), height: 0 } });
				sets.forEach(f => f());
			},
		]);
	};
	// The screech (M t58-65): his roar and ten piles 3 ticks in, five on each half of the floor, each with its shadow,
	// thrown from behind him; 4 ticks on each breaks into fragments on the tiles round it. None on the player's tile,
	// round it or on `keep` (the tiles he walks); his prayer is off by the 3rd tick (M: never up then).
	const screech = (sc, keep = []) => {
		const avoid = new Set([me, ...around(me), ...keep].map(key));
		const piles = [];
		for (const [x0, x1] of [
			[2910, 2918],
			[2904, 2913],
		]) {
			const pool = range(x0, x1).flatMap(x => range(fy0, fy1).map(y => [x, y]));
			const free = shuffled(pool, r).filter(t => !avoid.has(key(t)) && !piles.some(p => key(p) === key(t)));
			piles.push(...free.slice(0, 5));
		}
		const used = new Set(piles.map(key));
		const thrown = piles.map(tile => {
			const frags = shuffled(around(tile), r)
				.filter(t => !avoid.has(key(t)) && !used.has(key(t)))
				.slice(0, int(r, 2, 3));
			frags.forEach(t => used.add(key(t)));
			return { tile, from: [tile[0] + int(r, -1, 1), int(r, 8039, 8045)], frags };
		});
		for (const p of thrown) {
			hazards.push({ k: key(p.tile), from: sc + 3, to: sc + 8 });
			for (const f of p.frags) hazards.push({ k: key(f), from: sc + 7, to: sc + 11 });
		}
		beats.push([
			sc,
			() => {
				steps.push({ at: sc, actor: 'king', seq: M.seq.screech });
				steps.push({ at: sc, actor: 'king', spot: { id: M.spot.screech, height: 0 } });
				steps.push({ at: sc + 2, actor: 'me', overhead: null });
				steps.push({ at: sc + 3, actor: 'king', spot: { id: M.spot.roar, height: 0 } });
				for (const p of thrown) {
					const to = at(p.tile);
					steps.push({ at: sc + 3, mapAnim: { id: M.spot.pileShadow, at: to, height: 12 } });
					steps.push({
						at: sc + 3,
						projectile: { id: M.spot.pile, from: at(p.from), to, ticks: 4, startHeight: 0, endHeight: 0, slope: 35 },
					});
					for (const f of p.frags) {
						steps.push({ at: sc + 7, mapAnim: { id: M.spot.shadow, at: at(f), height: 12 } });
						steps.push({
							at: sc + 7,
							projectile: { id: M.spot.frag, from: to, to: at(f), ticks: 2, startHeight: 0, endHeight: 0, slope: 35 },
						});
					}
				}
			},
		]);
	};
	// The larva a screech at sc launches (west first, then east), flying from its 3rd tick to land 8 ticks on; the
	// player shoots it on tick `t` with the bow (its 30 the tick after it lands, then it dies and is gone).
	let gear;
	const larvae = [];
	let larvaEnd = 0;
	const larva = (sc, t) => {
		const { npc, fly, death, x, y } = M.larva;
		const id = `larva${larvae.length}`;
		const col = x[larvae.length % 2];
		const land = sc + 3 + (y[0] - y[1]);
		larvae.push({ id, npc, at: at([col, y[0]]), hidden: true, face: 'me' });
		steps.push({ at: sc + 3, show: [id] });
		steps.push({ at: sc + 3, actor: id, seq: fly });
		steps.push({ at: sc + 3, actor: id, move: { to: at([col, y[1]]), click: false } });
		const s = bowP.shot;
		steps.push({ at: t, actor: 'me', face: id });
		steps.push({ at: t, actor: 'me', seq: bowP.seq, ...(s.launch ? { spot: { id: s.launch, height: 96 } } : {}) });
		steps.push({
			at: t,
			actor: 'me',
			projectile: { id: s.id, to: id, ticks: 2, delay: s.delay, startHeight: s.sh, endHeight: s.eh, slope: s.slope },
		});
		steps.push({ at: t + 2, actor: 'me', face: 'king' });
		steps.push({ at: land + 1, actor: id, by: 'me', hit: { amount: 30 } });
		steps.push({ at: land + 3, actor: id, seq: death });
		steps.push({ at: land + 5, hide: [id] });
		larvaEnd = Math.max(larvaEnd, land + 5);
	};
	// The switch out of the bow into the next phase's setup, timed once every attack is planned (`settle`).
	const pending = [];
	// A screech that takes him to SW tile `to` (walked in its first ticks: M, during a screech) while the player walks
	// to `dest` over tiles the piles leave free, puts the bow on (the screech is its cause; M: first click 1-6 ticks
	// before the shot), shoots the larva once there (on the 4th tick if the walk is too long for that, walking after
	// it), and then switches into the far or near setup: { at: the tick both are there, ready: the first tick he may
	// attack in it }.
	const shift = (sc, to, dest, far) => {
		const path = pathOf(me, dest);
		screech(sc, path);
		const kingTo = at(to);
		const walkKing = Math.max(Math.abs(to[0] - sw[0]), Math.abs(to[1] - sw[1]));
		if (walkKing)
			beats.push([sc + 1, () => steps.push({ at: sc + 1, actor: 'king', move: { to: kingTo, click: false } })]);
		sw = to;
		// The larva lands 11 ticks into the screech: shoot it 3 ticks before that at the latest.
		const landBy = sc + 3 + (M.larva.y[0] - M.larva.y[1]) - 3;
		let shotAt = sc + 4 + path.length <= landBy ? null : sc + 4;
		if (shotAt) shots.push([shotAt, null]);
		let arrive = path.length ? 0 : sc + 3;
		for (let k = sc + 3; k < L && !arrive; k++) {
			const n = walk(k, dest);
			if (n) arrive = k + n;
		}
		if (!shotAt) {
			shotAt = Math.max(arrive, sc + 4);
			shots.push([shotAt, null]);
		}
		// He stops attacking in the old setup a tick before the bow goes on.
		const k = int(r, 1, 3);
		const late = shots.findIndex(s => s[1] && s[0] === shotAt - 1);
		if (late >= 0) shots.splice(late, 1);
		const lastAtk = Math.max(sc, ...shots.filter(s => s[1] && s[0] < shotAt).map(s => s[0]));
		const bow = swapSteps(Math.min(shotAt - 1, Math.max(sc + 1, lastAtk + 1, shotAt - k)), 'me', gear, bowSlots, r);
		steps.push(...bow.steps);
		larva(sc, shotAt);
		const free = Math.max(shotAt + 1, bow.end + 1);
		gear = far ? farSlots : nearSlots;
		pending.push({ to: gear, p: far ? farP : own, free });
		return { at: Math.max(arrive, sc + 1 + walkKing), ready: free + 1 };
	};
	// Each pending switch: a burst ending as its first attack comes (M: first click to attack 2-4 ticks), never before
	// the bow is done; a switch for an attack past the loop's end (the next loop's opening) ends by the loop's end.
	const settle = () => {
		for (const { to, p, free } of pending) {
			if (SLOTS.every(k => bowSlots[k] === to[k])) continue;
			for (;;) {
				const mine = shots.filter(s => s[1] === p).map(s => s[0]);
				const next = mine.filter(t => t > free);
				const atk = next.length ? Math.min(...next) : Math.min(...mine) + L;
				const start = Math.min(Math.max(free, atk - int(r, 2, 4)), L - 3);
				if (start < atk) {
					steps.push(...swapSteps(start, 'me', bowSlots, to, r).steps);
					break;
				}
				// No time to switch before it: that attack goes.
				const gone = shots.findIndex(s => s[1] === p && s[0] === atk);
				shots.splice(gone, 1);
			}
		}
	};
	// `n` head slams from tick S0 (the player in one of the three columns); the last slam's tick.
	const nearCycles = (S0, n) => {
		let S = S0;
		for (let i = 0; i < n; i++) {
			slam(S);
			const west = me[0] <= sw[0] + 2;
			// Out of the three columns by the strike (2 steps: ticks S + 1 and S + 2), the corner on his side if it is clear.
			const mid = sw[0] + 2;
			const outside = range(fy0, fy1)
				.flatMap(y => range(mid - 3, mid + 3).map(x => [x, y]))
				.filter(xy => Math.abs(xy[0] - mid) >= 2 && onFloor(xy));
			const corner = [west ? sw[0] : sw[0] + 4, fy1];
			const dist = xy => Math.max(Math.abs(xy[0] - me[0]), Math.abs(xy[1] - me[1]));
			// A tile under his footprint's bottom row (x sw..sw+4 on y fy1) is in melee reach: those first.
			const reaches = xy => xy[1] === sw[1] - 1 && xy[0] >= sw[0] && xy[0] <= sw[0] + 4;
			outside.sort(
				(a, b) =>
					(reaches(b) ? 1 : 0) - (reaches(a) ? 1 : 0) ||
					(sameTile(b, corner) ? 1 : 0) - (sameTile(a, corner) ? 1 : 0) ||
					dist(a) - dist(b),
			);
			outside.some(xy => walk(S + 1, xy, 2));
			// His punish swing is only from where he can reach the King (he may have had to dodge somewhere else).
			if (reaches(me)) shoot(S + 2, own);
			if (i === n - 1) break;
			// The next slam 5 or 6 ticks on, the tick after the step that puts a column over him again (M, 110 slams: he
			// walks back into a column the tick after the landing and the next slam is 4 on, 53 times; else the King
			// steps toward him on the 4th tick and it is 5 on, 22 times, 6 on, 7). The scene never steps the tick
			// after a swing, so its earliest return is the 4th tick: 5 on, and 6 a third of the time.
			const gap = r() < 0.67 ? 5 : 6;
			const t = S + gap - 1;
			const nsw = [sw[0] + (west ? -1 : 1), sw[1]];
			if (r() < 0.5 && nsw[0] === clampSw(nsw[0])) {
				const to = at(nsw);
				beats.push([t, () => steps.push({ at: t, actor: 'king', move: { to, click: false } })]);
				sw = nsw;
			} else walk(t, [west ? sw[0] + 1 : sw[0] + 3, fy1]);
			S += gap;
		}
		return S;
	};
	// A rotation's spits are all one style (M: ranged and magic rotations take turns): `n` an attack gap apart from
	// s0, the player shooting from `from` up to the screech's 2nd tick, his prayer up for them. The screech's tick.
	const kind = r() < 0.5 ? 'ranged' : 'magic';
	const prayer = kind === 'ranged' ? 'missiles' : 'magic';
	const farPhase = (s0, n, from) => {
		const sc = s0 + MAGGOT_GAP * n;
		if (from > 0) steps.push({ at: Math.min(from, s0 - 1), actor: 'me', overhead: prayer });
		for (let t = from + int(r, 0, 1); t < sc + 2; t += farP.speed) shoot(t, farP);
		for (let i = 0; i < n; i++) spit(s0 + MAGGOT_GAP * i, kind);
		return sc;
	};
	const farTile = s => [Math.max(fx0, Math.min(fx1, s[0] + 2 + int(r, -3, 3))), int(r, fy0, fy1 - 1)];
	// On the bones his middle comes onto the player's column; the player walks up to a column beside the middle on the
	// top row, off bile where he can.
	const nearOf = () => {
		const nsw = [clampSw(Math.max(sw[0] - 2, Math.min(sw[0] + 2, me[0] - 2))), M.nearY];
		const cols = [nsw[0] + 1, nsw[0] + 3].sort((a, b) => Math.abs(a - me[0]) - Math.abs(b - me[0]));
		const targets = cols.map(x => [x, fy1]);
		return [nsw, targets.find(t => !pathOf(me, t).some(s => bile.has(key(s)))) || targets[0]];
	};
	const farFirst = first === null ? r() < 0.5 : first % 2 === 0;
	// Opening far, two spits, so the screech, the larva and the switch come while the card shows the fight.
	const spits = farFirst ? 2 : int(r, 2, 3);
	const slams = int(r, 1, 2);
	sw = farFirst ? [int(r, M.swX[0] + 1, M.swX[1]), M.farY] : [int(r, M.swX[0], M.swX[1]), M.nearY];
	me = farFirst ? farTile(sw) : [sw[0] + (r() < 0.5 ? 1 : 3), fy1];
	const sw0 = sw;
	const me0 = me;
	homeKey = key(me0);
	const start = { king: at(sw), me: at(me) };
	gear = farFirst ? farSlots : nearSlots;
	const gear0 = gear;
	let back;
	let last;
	if (farFirst) {
		const sc = farPhase(1, spits, 0);
		const [nsw, dest] = nearOf();
		const t = shift(sc, nsw, dest, false);
		const S = nearCycles(Math.max(sc + MAGGOT_AFTER, t.at + 1, t.ready - 2), slams);
		last = S + MAGGOT_GAP;
		back = shift(last, sw0, me0, true);
		steps.push({ at: back.at, actor: 'me', overhead: prayer });
	} else {
		const S = nearCycles(1, slams);
		const fsw = [clampSw(sw[0] + int(r, -2, 2)), M.farY];
		const t = shift(S + MAGGOT_GAP, fsw, farTile(fsw), true);
		// The first spit lands once he is on his tile (it is aimed at where he stands).
		const sc = farPhase(Math.max(S + MAGGOT_GAP + MAGGOT_AFTER, t.at), spits, Math.max(t.at + 1, t.ready));
		last = sc;
		back = shift(sc, sw0, me0, false);
	}
	// Both back in the first setup, the last screech's fragments and larva down: two still ticks, then the loop starts
	// over.
	const end = back.at;
	L = Math.max(end, back.ready + 2, last + MAGGOT_AFTER, larvaEnd) + 2;
	settle();
	shots.forEach(([t, p]) => p && attack(steps, r, p, t, L, { foe: 'king' }));
	for (const [, emit] of beats) emit();
	// Framed on the player's tiles and the king's whole 5 x 5 (his `at` is his SW tile; the sim's own fit took that
	// corner for his middle and sat the pair right of centre).
	const moved = id => steps.filter(s => s.actor === id && s.move).map(s => s.move.to);
	const frame = [
		...[start.king, ...moved('king')].flatMap(([x, y]) => [
			[x, y],
			[x + 4, y - 4],
		]),
		start.me,
		...moved('me'),
	];
	const scene = {
		loop: L,
		frame: boxOf(frame),
		follow: MAGGOT_FOLLOW,
		actors: [
			{ id: 'king', npc: M.npc, at: start.king, face: 0 },
			...larvae,
			{
				id: 'me',
				player: wear({ slots: gear0 }),
				...lookOf(o),
				at: start.me,
				face: 'king',
				...(farFirst ? { overhead: prayer } : {}),
			},
		],
		locs,
		steps,
		ground: { ...M.ground, fade: 3, place: M.place, view: 0 },
	};
	return scene;
};
const MAGGOT_TRIES = 60;
// Ticks the player of a Maggot King scene stands on a tile that hurts then, read back from the scene's own steps: lying
// bile (shown by `show` / `hide`), a spit's splash after its landing tick, a pile's or fragment's shadow, a slam's
// shadows from the strike on; and 1 more if he does not end on the tile he began on. A move step puts him on its first
// tile that same tick, one tile a tick.
export const maggotHurts = sc => {
	const M = MAGGOT;
	const key = ([x, y]) => `${x},${y}`;
	const me = sc.actors.find(a => a.id === 'me');
	const stepsAt = t => sc.steps.filter(s => s.actor === 'me' && s.move && s.at === t);
	let cur = me.at;
	let queue = [];
	const stood = [];
	for (let t = 0; t < sc.loop; t++) {
		for (const s of stepsAt(t)) {
			queue = [];
			for (let [x, y] = cur; x !== s.move.to[0] || y !== s.move.to[1]; ) {
				x += Math.sign(s.move.to[0] - x);
				y += Math.sign(s.move.to[1] - y);
				queue.push([x, y]);
			}
		}
		if (queue.length) cur = queue.shift();
		stood.push(key(cur));
	}
	const windows = [];
	const dusts = new Set(sc.steps.filter(s => s.mapAnim?.id === M.spot.dust).map(s => `${s.at},${key(s.mapAnim.at)}`));
	for (const s of sc.steps) {
		const m = s.mapAnim;
		if (!m) continue;
		const k = key(m.at);
		if (m.id === M.spot.splat) windows.push([k, s.at + 1, s.at + 3]);
		else if (m.id === M.spot.pileShadow) windows.push([k, s.at, s.at + 5]);
		else if (m.id === M.spot.shadow) windows.push(dusts.has(`${s.at + 2},${k}`) ? [k, s.at + 2, s.at + 4] : [k, s.at, s.at + 4]);
	}
	let n = 0;
	const lit = new Map(sc.locs.filter(l => !l.hidden).map(l => [l.id, key(l.at)]));
	const byTick = [...sc.steps].sort((a, b) => a.at - b.at);
	let i = 0;
	for (let t = 0; t < sc.loop; t++) {
		for (; i < byTick.length && byTick[i].at <= t; i++) {
			const s = byTick[i];
			for (const id of s.show || []) {
				const l = sc.locs.find(x => x.id === id);
				if (l) lit.set(id, key(l.at));
			}
			for (const id of s.hide || []) lit.delete(id);
		}
		if ([...lit.values()].includes(stood[t])) n++;
		else if (windows.some(([k, a, b]) => k === stood[t] && t >= a && t < b)) n++;
	}
	return n + (stood[sc.loop - 1] === key(me.at) ? 0 : 1);
};
// A Maggot King fight in which the player steps on nothing that hurts, planned from its own seed and drawn again until
// it is clean. The bile clears when the loop restarts.
const maggotFight = (o, r = seeded(1), first = null) => {
	const base = int(r, 0, 1 << 30);
	let best = null;
	let worst = Infinity;
	for (let attempt = 0; attempt < MAGGOT_TRIES; attempt++) {
		const plan = maggotPlan(o, seeded(base + attempt), first);
		const hurt = maggotHurts(plan);
		if (hurt < worst) [best, worst] = [plan, hurt];
		if (!hurt) break;
	}
	return best;
};
// `first`: the page's per-card draw plus the showing (each fight's opening).
const monthFights = (o, r = seeded(1), first = null) => ({
	rotate: [drakanFight(o, r, first), maggotFight(o, r, first)],
	every: MAGGOT_MS,
	times: [DRAKAN_MS, MAGGOT_MS],
	labels: ['Lord Drakan', 'The Maggot King'],
});

// The Sepulchre's flame trap, a tick each unless noted (hallowed_statue_* seqs; S = the Sepulchre recording below):
// the statue winds up (8657), breathes for three ticks (8658), ends (8659), idles (8655) and readies for two (8656);
// its Fire loc readies (8660) on the statue's wind-up, starts (8661), blasts for two ticks (8662), ends (8663) and
// lies idle for three (8664). A row that never fires holds the idle seqs.
const SEPULCHRE_CYCLE = {
	statue: [
		{ seq: 8657, ticks: 1 },
		{ seq: 8658, ticks: 3 },
		{ seq: 8659, ticks: 1 },
		{ seq: 8655, ticks: 1 },
		{ seq: 8656, ticks: 2 },
	],
	fire: [
		{ seq: 8660, ticks: 1 },
		{ seq: 8661, ticks: 1 },
		{ seq: 8662, ticks: 2 },
		{ seq: 8663, ticks: 1 },
		{ seq: 8664, ticks: 3 },
	],
	statueIdle: [{ seq: 8655, ticks: 8 }],
	fireIdle: [{ seq: 8664, ticks: 8 }],
};
// ---- Skilling bosses: players AT each one, a handful doing what the fight is, on the real map.
// Every tile a player stands on is one a recording's player stood on doing that very thing (nobody where a
// player cannot stand); npc tiles are the recordings' npc adds, locs the cache map's.
// Tempoross: a cannon fires once per fish loaded; a crew member loads a crate every 2-4 ticks on his own clock. Every
// shot in rsprox-1858 / -552 / -3275 (446) flies from its cannon's muzzle tile to his centre tile with the cannon's
// one-tick seq, start 0, end 100 client cycles, angle 0, progress 0, heights 230 -> 360, and its impact 1838
// (height 24, delay 100) is sent with it, so it bursts as the fish lands. The north cannon fires every 2 ticks
// (1858: 169 of 171 gaps; 552: 127 of 165), the south one in runs a tick apart (552: 12 of 16 gaps) with quiet between.
const TEMPOROSS = { fish: 525, impact: 1838, ticks: 4, cycles: 100, heights: [230, 360], impactHeight: 24 };
const SKILL_BOSS = {
	// Wintertodt's south-east brazier (lit), its Pyromancer and the bruma roots south of it, from eight recordings
	// (replays/community/minigames/OSRS-Wintertodt-3254 / 3262 / 728 / 732-rev233 and misc 2177 / 2179 / 2225 / 3094):
	// the brazier is fed (832 x 281) and kindling fletched (1248 x 243) on the three tiles south of it and the two
	// rows behind them, the roots chopped (2846 x 258) from their north and west sides.
	wintertodt: {
		place: [1639, 3993],
		view: 1,
		ground: { from: [1622, 3978, 1], size: [32, 32] },
		npcs: [{ id: 'pyro', npc: 7371, at: [1641, 3996] }],
		locs: [
			{ id: 'brazier', loc: 29314, at: [1638, 3997] },
			{ id: 'roots', loc: 29311, at: [1639, 3988], rotation: 1 },
		],
		crew: [
			{ at: [1638, 3996], beside: 'brazier', seq: FEED, kit: 'firemaking' },
			{ at: [1640, 3996], beside: 'brazier', seq: FEED, kit: 'firemaking' },
			{ at: [1639, 3994], seq: FLETCH, kit: 'woodcutting', tool: ITEM.knife },
			{ at: [1638, 3995], seq: FLETCH, kit: 'firemaking' },
			{ at: [1639, 3990], beside: 'roots', seq: BRUMA_CHOP, kit: 'woodcutting', tool: ITEM.dragonAxe },
			{ at: [1638, 3988], beside: 'roots', seq: BRUMA_CHOP, kit: 'woodcutting', tool: ITEM.dragonAxe },
		],
		frame: [
			[1636, 3987],
			[1643, 4000],
		],
		// A tall stage (map tiles): the brazier, the roots and the crew between them.
		frameTall: [
			[1637, 3988],
			[1641, 3999],
		],
	},
	// Tempoross Cove, in two scenes (the ship and the island lie 18 tiles of sea apart). The fight's map is map
	// square 12076: its template lies 128 tiles south of where the recordings' coordinates put it, the ship's deck on
	// plane 1. From the recordings replays/community/quests/OSRS-VampyreSlayer-3275-rev234-GridMaster ("T t<tick>",
	// one game t9402-9660) and replays/community/bosses/OSRS-Nightmare-552-rev227-LeaguesV.
	// The west ship (npc adds in 552 / 1858 / 3275, all on the same template tiles): cooked harpoonfish loaded into
	// the ammunition crates (npcs 10576 / 10577 on 3038,2978 / 2976) with 832 from the recorded tiles 3037,2978,
	// 3038,2977 (between the crates) and 3037,2976; the Cannoneers (10599 / 10600) east of them, facing them. Both
	// Harpoonfish cannons fire at Tempoross (npc 10572, size 9, SW tile 3043,2973; map locs 41238 on 3038,2979 and
	// 41239 on 3038,2974, rotation 3): the north one seq 8871 from 3040,2979, the south one 8872 from 3040,2975
	// (552), projectile 525 to 3047,2977 (his centre), impact 1838. The two Inactive spirit pools (10570, size 3) on
	// 3046,2981 / 2971. Seen from the west, Tempoross past the ship's rail.
	tempoross: {
		place: [3039, 2849],
		view: 1,
		ground: { from: [3024, 2834, 1], size: [34, 30] },
		npcs: [
			{ id: 'tempoross', npc: 10572, at: [3043, 2845], face: 'me' },
			{ id: 'pool', npc: 10570, at: [3046, 2853] },
			{ id: 'pool2', npc: 10570, at: [3046, 2843] },
			{ id: 'crate', npc: 10576, at: [3038, 2850] },
			{ id: 'crate2', npc: 10577, at: [3038, 2848] },
			{ id: 'gunner', npc: 10599, at: [3039, 2850], face: 'crate' },
			{ id: 'gunner2', npc: 10600, at: [3039, 2848], face: 'crate2' },
		],
		locs: [
			{ id: 'cannon', loc: 41238, at: [3038, 2851], rotation: 3, fire: { seq: 8871, from: [3040, 2851] } },
			{ id: 'cannon2', loc: 41239, at: [3038, 2846], rotation: 3, fire: { seq: 8872, from: [3040, 2847], run: true } },
			// The tether mast on the deck: the map's loc 41352 is a model-less multiloc (varbit 11895), so it draws nothing;
			// 40999 is its untethered form.
			{ id: 'mast', loc: 40999, at: [3036, 2849], rotation: 2 },
		],
		// 14 ticks: longer than the card shows it (SKILL_BOSS_SHIP_MS), so it never restarts on the card.
		loop: 14,
		crew: [
			{ at: [3037, 2850], beside: 'crate', loads: FEED, kit: 'fishing', tool: 0 },
			{ at: [3038, 2849], beside: 'crate2', loads: FEED, kit: 'fishing', tool: 0 },
			{ at: [3037, 2848], beside: 'crate2', loads: FEED, kit: 'fishing', tool: 0 },
		],
		// Where every cannon's fish lands.
		shots: { to: [3047, 2849] },
		// All four corners of the box (boxOf): its two corners alone sat the ship left. The box is two tiles in at either
		// side, so the corners fit at the zoom the two-corner frame had (1280x720, 940x600, the phone band).
		frame: [
			[3034, 2845],
			[3055, 2853],
		],
		corners: true,
	},
	// The north island: harpoonfish harpooned at its spots (npc 10565 on 3037,2996 from the tiles north of it, T
	// t9417-9480; the double spot 10569 on 3048,3001 from the tile west of it, T t9487) and cooked at the Shrine (loc
	// 41236 on 3039,3001, seq 896 from 3041,3001). Seen from the south, across the water the spot lies in.
	// A spot lies in the water and is fished from the one shore tile next to it: `beside` moves a player standing
	// diagonally to a one-tile prop onto the tile east or west of it, here water. So one angler a spot; the other
	// two cook on the land tiles south and west of the Shrine (2 x 2 from 3039,2873; cache collision map).
	temporossIsle: {
		place: [3041, 2871],
		view: 0,
		ground: { from: [3026, 2858, 0], size: [32, 28] },
		npcs: [
			{ id: 'spot', npc: 10565, at: [3037, 2868] },
			{ id: 'spot2', npc: 10569, at: [3048, 2873] },
			// First Mate Deri (10593) on 3043,2997 in every game recorded, facing south.
			{ id: 'deri', npc: 10593, at: [3043, 2869] },
		],
		// The totem pole (map loc 41354, a model-less multiloc on varbit 11895; 41233 is its untethered form).
		locs: [{ id: 'totem', loc: 41233, at: [3044, 2867], rotation: 0 }],
		crew: [
			{ at: [3037, 2869], beside: 'spot', seq: HARPOON, kit: 'fishing' },
			{ at: [3047, 2873], beside: 'spot2', seq: HARPOON, kit: 'fishing' },
			{ at: [3041, 2873], face: [3040, 2873], seq: COOK, kit: 'cooking' },
			{ at: [3040, 2872], face: [3040, 2873], seq: COOK, kit: 'cooking' },
			{ at: [3038, 2873], face: [3039, 2873], seq: COOK, kit: 'cooking' },
		],
		frame: [
			[3034, 2867],
			[3049, 2875],
		],
		frameTall: [
			[3036, 2867],
			[3048, 2874],
		],
	},
	// Zalcano in her prison (replays/bosses/OSRS-ZalcanoSolo25min: mining 8359 x 278 at zalcano_rock_active 36192,
	// the tephra thrown with 7618 as projectile 1731, her ranged attack 8432): three mine the glowing formation, two
	// throw at her. Each wears his own setup and pickaxe (ZALCANO_KITS / ZALCANO_PICKS); a miner swings that
	// pickaxe's own Zalcano seq (`mine`).
	zalcano: {
		place: [3033, 6045],
		view: 0,
		// The whole chamber (cache: floor x 3017..3050, y 6032..6067): the altar (3018) and the furnace (3046..3049) stand
		// on its east and west walls, which a patch 28 wide cut or faded out; the rim is an ellipse inside the rectangle.
		// The patch starts at y 6036, NOT the chamber's first row: the viewer looks in from the south, and with rows
		// 6032-6035 in it the south wall's rock stood between the camera and the fight ("blocked by
		// objects now").
		ground: { from: [3014, 6036, 0], size: [40, 34] },
		npcs: [{ id: 'zalcano', npc: 9049, at: [3031, 6048], seq: 8432, every: 8 }],
		// Only the glowing formation gives tephra (36192 in the south-east corner; the other three stay depleted).
		// Her demonic symbols on the floor ("the red/blue floor objects"): 36199 burns whoever stands
		// on it, 36200 empowers (ids by name, ZALCANO_SYMBOL_DAMAGE / _EMPOWER). Placed by hand, UNVERIFIED against a
		// recording: red ones clear of every player, a blue one under the thrower at 3035,6045 as players stand to throw.
		locs: [
			{ id: 'rockE', loc: 36192, at: [3040, 6040] },
			{ id: 'symR0', loc: 36199, at: [3031, 6040] },
			{ id: 'symR1', loc: 36199, at: [3044, 6047] },
			{ id: 'symR2', loc: 36199, at: [3036, 6050] },
			{ id: 'symR3', loc: 36199, at: [3024, 6047] },
			{ id: 'symB0', loc: 36200, at: [3034, 6044] },
			{ id: 'symB1', loc: 36200, at: [3025, 6041] },
		],
		crew: [
			{ at: [3039, 6041], beside: 'rockE', mine: true, kit: 'zalcano' },
			{ at: [3041, 6043], beside: 'rockE', mine: true, kit: 'zalcano' },
			{ at: [3039, 6042], beside: 'rockE', mine: true, kit: 'zalcano' },
			{ at: [3035, 6045], throws: 'zalcano', kit: 'zalcano' },
			{ at: [3029, 6044], throws: 'zalcano', kit: 'zalcano' },
		],
		// A tall stage: the whole 3 x 3 formation (the props fit it from its SW tile, cut at the right edge).
		frameTall: [
			[3029, 6040],
			[3042, 6050],
		],
	},
	// The Hallowed Sepulchre, floor 1's flame corridor (map square 9053, plane 2), from the recording
	// replays/skills/agility/Sepulchre-1 ("S t<tick>"): wizard statues in the walls either side (x 2269 facing east,
	// x 2274 facing west) and the Fire locs between them. Three rows blast every 8 ticks (S t14, t22, ... t86), the
	// other two never do on this floor. The server sends each loc its seq again every tick (SEPULCHRE_CYCLE). TWO
	// runners (was one): each comes in running from below the frame, crosses each pair of rows only
	// on the cycle's idle ticks (the recording's t59 on: 8660 ready, 8661 start, 8662 x 2, 8663 end, 8664 x 3 idle),
	// waits on the quiet rows between and runs on out above the frame. The user's player is on the recorder's column
	// (x 2272) and takes the first idle window; the second, in a look and colours of his own on x 2271, takes the
	// next one, a whole cycle behind, so the two never move in step. The cycle opens on the blast (animStart 6, the
	// recording's t56 = tick 0); the loop is four cycles, so it repeats in step.
	sepulchre: {
		place: [2272, 5967],
		view: 0,
		ground: { from: [2261, 5955, 2], size: [23, 24] },
		loop: 32,
		npcs: [],
		locs: [5963, 5965, 5967, 5969, 5971].flatMap((y, i) => {
			const live = i % 2 === 0;
			const west = [38412, 38415, 38409, 38413, 38409][i];
			const east = [38411, 38413, 38412, 38414, 38411][i];
			const statue = live ? SEPULCHRE_CYCLE.statue : SEPULCHRE_CYCLE.statueIdle;
			const fire = live ? SEPULCHRE_CYCLE.fire : SEPULCHRE_CYCLE.fireIdle;
			return [
				{ id: `sw${i}`, loc: west, at: [2269, y], rotation: 3, anims: statue, animStart: 6 },
				{ id: `se${i}`, loc: east, at: [2274, y], rotation: 1, anims: statue, animStart: 6 },
				{ id: `fw${i}`, loc: 38427, at: [2271, y], rotation: 3, anims: fire, animStart: 6 },
				{ id: `fe${i}`, loc: 38427, at: [2271, y + 1], rotation: 1, anims: fire, animStart: 6 },
			];
		}),
		// Each blast pair of rows (5963-64, 5967-68, 5971-72) is crossed only while idle: the cycle's 3 idle ticks are 3,
		// 4, 5 (mod 8), and a run covers 2 tiles a tick, so a runner crosses one pair in two ticks inside a window (the
		// tile he leaves counts too), waits on the quiet rows (5965-66, 5969-70) for the next window and is never on a
		// row while its flame shows. They start below the frame (y 5959 is its foot) and end above it (y 5974 its top),
		// shown on their first tick and hidden on their last, so nobody pops in or out of view.
		// Drawn afresh every showing ("more spread apart and randomized"): which of the two leads (the
		// other a whole cycle behind), their columns (the corridor's two outer ones most of the time, a tile between
		// them), the row each waits on (so their stops are a tile out of line), whether each crossing starts on the
		// window's first or second idle tick, and where and when each comes in below the frame.
		crew: r => {
			const xs = r() < 0.7 ? shuffled([2271, 2273], r) : shuffled([2271, 2272, 2273], r).slice(0, 2);
			const lead = r() < 0.5 ? 0 : 1;
			return xs.map((x, i) => {
				const cycle = i === lead ? 0 : 1;
				const y0 = 5961 + int(r, 0, 1);
				// The last window of the loop only on its first idle tick: the run out must end before the loop does.
				const cross = [0, 1, 2].map(k => 8 * (cycle + k) + 3 + (cycle + k === 3 ? 0 : int(r, 0, 1)));
				// From below the frame's foot (y 5956 at the nearest), never so far that the run in outlasts the wait for
				// his first window.
				const startY = Math.max(5951 + int(r, 0, 4), y0 - 2 * cross[0]);
				const from = Math.max(0, cross[0] - Math.ceil((y0 - startY) / 2) - int(r, 0, 2));
				const exit = cross[2] + 2;
				return {
					at: [x, startY],
					kit: 'graceful',
					from,
					route: [
						[from, [x, y0], true],
						...cross.map((t, k) => [t, [x, y0 + 4 * (k + 1)], true]),
						[exit, [x, y0 + 18], true],
					],
					gone: exit + 2,
				};
			});
		},
		open: true,
		frame: [
			[2268, 5959],
			[2276, 5974],
		],
	},
};
const GRACEFUL = [11850, 11852, 11854, 11856, 11858, 11860];
// Its recolours (hood, cape, top, legs, gloves, boots; ids by name in the cache obj dump): the five Kourend houses and
// Kourend, then the Hallowed Sepulchre's own, the skill cape colour and the adventurer's (ids 3 apart).
const GRACEFUL_COLOURS = [
	...[13579, 13591, 13603, 13615, 13627, 13667].map(h => [0, 2, 4, 6, 8, 10].map(d => h + d)),
	...[24743, 21061, 27444].map(h => [0, 3, 6, 9, 12, 15].map(d => h + d)),
];
// What players wear at Zalcano (ids by name from the cache obj dump), one setup each, no weapon.
const ZALCANO_KITS = [
	[12013, 9792, 1712, 12014, 12015, 21392, 12016], // prospector, mining cape, glory, expert mining gloves
	[25549, 13280, 25551, 25553, 21345, 25555], // golden prospector, max cape, superior mining gloves
	[12013, 13124, 11978, 13107, 12015, 21392, 12016], // prospector, ardougne cloak 4, varrock armour 4
	[11850, 11852, 11854, 11856, 21343, 11860], // graceful, mining gloves
	[12013, 13280, 1712, 12014, 12015, 21345, 12016], // prospector, max cape, superior mining gloves
	[9794, 9793, 1712, 24009, 24024, 24006, 24003], // mining hood + cape(t), elven top / legwear / gloves / boots
	[12013, 9793, 1712, 13106, 12015, 21345, 12016], // prospector, mining cape(t), varrock armour 3
	[25549, 20760, 13107, 25553, 21392, 25555], // golden prospector, ardougne max cape, varrock armour 4
];
// Pickaxe -> its own Zalcano mining seq (gameval HUMAN_MINING_ZALCANO_<pickaxe>_PICKAXE).
const ZALCANO_PICKS = [
	[1275, 8357], // rune
	[23276, 8358], // gilded
	[11920, 8359], // dragon
	[12797, 8360], // dragon (upgraded, DRAGON_PICKAXE_PRETTY)
	[23677, 8361], // dragon pickaxe (or), Zalcano's
	[13243, 8362], // infernal
	[20014, 8363], // 3rd age
	[23680, 8364], // crystal
];
// Open floor near each crew where a pet may stand (map tiles). Wintertodt's bridge and the ship's deck have no
// usable collision: only tiles a recording's player stood on, and the deck's plank tiles off the cargo rows. The isle:
// land from the cache (its sea is unflagged: told by the water overlay). Zalcano: the chamber's collision, less the
// formation, her footprint and the floor symbols. The Sepulchre's runners have none (no pets there).
const range2 = (x0, x1, y0, y1) => range(x0, x1).flatMap(x => range(y0, y1).map(y => [x, y]));
const SKILL_BOSS_PET_TILES = {
	wintertodt: [...range2(1638, 1640, 3994, 3996), [1639, 3990], [1640, 3990], [1638, 3988], [1638, 3989]],
	tempoross: [...range2(3033, 3037, 2850, 2854), ...range2(3033, 3037, 2844, 2847)],
	temporossIsle: [
		[3036, 2869], [3038, 2869], [3036, 2870], [3037, 2870], [3038, 2870],
		[3046, 2872], [3046, 2873], [3046, 2874], [3047, 2872], [3047, 2874],
		[3042, 2872], [3042, 2873], [3042, 2874], [3041, 2872], [3039, 2872], [3038, 2872], [3038, 2874],
		[3039, 2871], [3040, 2871], [3041, 2871],
	],
	zalcano: range2(3028, 3044, 6040, 6047).filter(
		([x, y]) =>
			!(x >= 3040 && y <= 6042) &&
			!(y === 6043 && x >= 3043) &&
			// The floor symbols are 3 x 3 from their SW tile.
			![[3031, 6040], [3044, 6047], [3034, 6044], [3025, 6041]].some(([a, b]) => x >= a && x <= a + 2 && y >= b && y <= b + 2),
	),
};
const SKILL_BOSS_MORE ={ tempoross: ['temporossIsle'] };
const SKILL_BOSS_LOOP = 12;
// The card walks its scenes once, quickly; each scene's main action is in its first ticks, Tempoross' ship longest.
const SKILL_BOSS_MS = 6500;
// The Tempoross ship a little longer, to take in the loading and both cannons' shots landing.
const SKILL_BOSS_SHIP_MS = 8000;
// v: a later showing's draw (null on the first): the crew's outfits and tools (Zalcano's setups and pickaxes dealt
// afresh); `r` keeps their looks and every clock.
const skillBossScene = (o, kind, r = seeded(1), v = null) => {
	const b = SKILL_BOSS[kind];
	const loop = b.loop || SKILL_BOSS_LOOP;
	const at = xy => placeAt(b.place, b.view, xy);
	const deal = bodyDealer(r);
	const zKit = deckOf(ZALCANO_KITS, mixOf(r, v));
	const zPick = deckOf(ZALCANO_PICKS, mixOf(r, v));
	let graceUser = null; // the user's graceful set (his is the first of the crew)
	const throwStarts = new Set();
	const steps = [];
	const actors = b.npcs.map(n => ({ id: n.id, npc: n.npc, at: at(n.at), face: n.face || 'viewer' }));
	for (const n of b.npcs)
		if (n.seq) for (let t = int(r, 1, 3); t < loop; t += n.every) steps.push({ at: t, actor: n.id, seq: n.seq });
	// A crew drawn per showing (the Sepulchre's runners) is a function of the draw.
	(typeof b.crew === 'function' ? b.crew(v || r) : b.crew).forEach((c, i) => {
		// The user's own player is the first of the crew.
		const id = i === 0 ? 'me' : `p${i}`;
		const kit = SKILL_KITS[c.kit] ? skillKit(c.kit, v, c.seq, i === 0) : null;
		// A swing of one of the skill's tools (a harpoon thrust, a chop) is dealt with its tool on a later showing.
		const swung = !!v && !!c.seq && !!SKILL_ALTS[c.kit]?.tools?.some(t => t[1] === c.seq);
		const tool = swung ? kit.tool : c.tool === undefined ? SKILL_KITS[c.kit]?.tool : c.tool;
		const [pick, mineSeq] = c.kit === 'zalcano' ? zPick() : [];
		const worn =
			c.kit === 'zalcano'
				? [...zKit(), pick]
				: c.kit === 'graceful'
					? i === 0
						? v
							? turn([GRACEFUL, ...GRACEFUL_COLOURS], v)
							: GRACEFUL
						: // The others wear a set of their own (the local `pick` is the pickaxe): never the user's.
							(others => others[Math.floor((v || r)() * others.length)])(
								[GRACEFUL, ...GRACEFUL_COLOURS].filter(set => set !== graceUser),
							)
					: [...kit.wear, ...(tool ? [tool] : [])];
		if (i === 0 && c.kit === 'graceful') graceUser = worn;
		const seq = c.mine ? mineSeq : swung ? kit.seq : c.seq;
		actors.push({
			id,
			player: worn,
			...(i === 0 ? lookOf(o) : { look: deal() }),
			at: at(c.at),
			...(c.beside ? { beside: c.beside } : {}),
			...(seq ? { seq } : {}),
			...(c.from !== undefined ? { hidden: true } : {}),
			...(c.throws ? { face: c.throws } : {}),
			// A map tile to face (the Shrine he cooks at): a hidden mark stands on it.
			...(c.face ? { face: `${id}at` } : {}),
		});
		if (c.face) actors.push({ id: `${id}at`, npc: DUMMY, at: at(c.face), hidden: true });
		// A throw every 4 ticks from a start of his own, the tephra a tick in the air.
		// Two throwers never throw on one tick: a start another took moves half a throw on.
		if (c.throws) {
			let t0 = int(r, 0, 3);
			if (throwStarts.has(t0)) t0 = (t0 + 2) % 4;
			throwStarts.add(t0);
			for (let t = t0; t < loop - 1; t += 4) {
				steps.push({ at: t, actor: id, seq: 7618 });
				steps.push({ at: t, actor: id, projectile: { id: 1731, to: c.throws, ticks: 1 } });
			}
		}
		// A runner's route: [tick, map tile, run]; he comes in on `from` and is gone on `gone`.
		// A loader: his own first tick and his own gaps.
		if (c.loads) for (let t = int(r, 0, 3); t < loop; t += int(r, 2, 4)) steps.push({ at: t, actor: id, seq: c.loads });
		if (c.from !== undefined) steps.push({ at: c.from, show: [id] });
		for (const [t, to, run] of c.route || [])
			steps.push({ at: t, actor: id, move: { to: at(to), click: false, ...(run ? { run: true } : {}) } });
		if (c.gone) steps.push({ at: c.gone, hide: [id] });
	});
	// Each cannon on its own clock: its fire seq on every shot tick (rest between), a fish from its muzzle per shot.
	// A `run` cannon fires 3 shots a tick apart from tick 1 or 2 and again 7 ticks on; the other every 2 ticks.
	const fired = {};
	for (const l of b.locs) {
		if (!l.fire) continue;
		const shots = [];
		if (l.fire.run) {
			const from = int(r, 1, 2);
			for (const s of [from, from + 7]) for (let t = s; t < s + 3 && t < loop; t++) shots.push(t);
		} else for (let t = int(r, 0, 1); t < loop; t += 2) shots.push(t);
		const start = shots[0];
		const anims = [];
		shots.forEach((t, i) => {
			const gap = (i + 1 < shots.length ? shots[i + 1] : loop + start) - t;
			anims.push({ seq: l.fire.seq, ticks: 1 });
			if (gap > 1) anims.push({ seq: -1, ticks: gap - 1 });
		});
		fired[l.id] = { anims, animStart: start };
		for (const t of shots) {
			steps.push({
				at: t,
				projectile: {
					id: TEMPOROSS.fish,
					from: at(l.fire.from),
					to: at(b.shots.to),
					ticks: TEMPOROSS.ticks,
					cycles: TEMPOROSS.cycles,
					slope: 0,
					progress: 0,
					startHeight: TEMPOROSS.heights[0],
					endHeight: TEMPOROSS.heights[1],
				},
			});
			steps.push({
				at: t,
				mapAnim: { id: TEMPOROSS.impact, at: at(b.shots.to), height: TEMPOROSS.impactHeight, delay: TEMPOROSS.cycles },
			});
		}
	}
	return {
		loop,
		...(b.frame ? { frame: b.corners ? boxOf(b.frame.map(at)) : b.frame.map(at) } : {}),
		...(b.frameTall ? { frameTall: boxOf(b.frameTall.map(at)) } : {}),
		actors,
		locs: b.locs.map(l => ({
			id: l.id,
			loc: l.loc,
			at: at(l.at),
			// A loc's turn is the map's; the place's own turn is the sim's.
			rotation: l.rotation || 0,
			...(l.anims ? { anims: l.anims } : {}),
			...(l.animStart ? { animStart: l.animStart } : {}),
			...(fired[l.id] || {}),
		})),
		steps,
		ground: { ...b.ground, fade: 3, place: b.place, view: b.view, ...(b.open ? { open: true } : {}) },
		...(SKILL_BOSS_PET_TILES[kind] ? { petTiles: SKILL_BOSS_PET_TILES[kind].map(at) } : {}),
	};
};
// A boss card's row of a skilling boss: one of its scenes per showing (Tempoross: the ship or the island).
const skillSceneOf = (o, kind, r) => {
	const keys = [kind, ...(SKILL_BOSS_MORE[kind] || [])];
	return skillBossScene(o, keys[int(r, 0, keys.length - 1)], r);
};
// Each skilling boss scene's name in the summary's scene picker.
const SKILL_BOSS_LABEL = {
	wintertodt: 'Wintertodt',
	tempoross: 'Tempoross',
	temporossIsle: 'Tempoross island',
	zalcano: 'Zalcano',
	sepulchre: 'Hallowed Sepulchre',
};
// kinds: 'wintertodt+zalcano' (the bosses on the card, in its order); none = all four. Every scene is built whatever
// is asked, so one boss's scene is the same on every card that shows it.
const skillBosses = (o, r = seeded(1), kinds = '', v = null) => {
	const all = Object.fromEntries(Object.keys(SKILL_BOSS).map(k => [k, skillBossScene(o, k, r, v)]));
	// A boss with a second scene (Tempoross' island after its ship) shows both, one after the other.
	const want = String(kinds || '')
		.split('+')
		.flatMap(k => [k, ...(SKILL_BOSS_MORE[k] || [])])
		.filter(k => all[k]);
	const keys = want.length ? want : Object.keys(all);
	const list = keys.map(k => all[k]);
	// `kinds`: the boss kind of each scene in turn (both Tempoross scenes are 'tempoross'), for the list's highlight.
	const kindOf = k => Object.keys(SKILL_BOSS_MORE).find(b => SKILL_BOSS_MORE[b].includes(k)) || k;
	// `times`: the card's pace only (`cardTimes`): the summary plays each of these scenes a whole loop.
	const times = keys.map(k => (k === 'tempoross' ? SKILL_BOSS_SHIP_MS : SKILL_BOSS_MS));
	return list.length === 1
		? list[0]
		: {
				rotate: list,
				every: SKILL_BOSS_MS,
				times,
				cardTimes: true,
				kinds: keys.map(kindOf),
				labels: keys.map(k => SKILL_BOSS_LABEL[k] || k),
			};
};

// The scene for a slide: { id, kind?, slot?, empty?, crew? } -> a scene, or null (the ring alone).
// ONE fixed scene per card, nothing dealt (sceneOf below is the whole plan).
// empty: the card shows no boss; any other card has the boss `slot` up, and the player fights THAT boss.
// seed: the page load's draw (looks, tiles, timings), the same for a card for as long as the page stays.
// The player's body (a man or a woman, a skin and a hair colour) is drawn once per page load; bareheaded six loads in
// ten, so his hair and skin show under the gear.
const playerOf = (outfit, seed) => ({
	...outfit,
	...(randFor(seed, 'bare')() < 0.6 ? { slots: { ...outfit.slots, head: 0 } } : {}),
	look: bodyOf(randFor(seed, 'player')),
});
// showing: how many times this card has been shown before in this page load (the page counts); the fight cards draw
// their choreography afresh each time (sceneOf), and the summary passes its own count to every part.
export function sceneFor(card, outfit = DEFAULT_OUTFIT, seed = 1, showing = 0) {
	if (card.id === 'summary') return summaryCycle(outfit, seed, card.from, showing, card.tall);
	// A skilling boss up on a boss card (a list row, a pick): its skilling scene on an empty stage, never a fight.
	const skill = !card.empty && skillSlotKind(card.slot);
	const slide = skill ? { ...card, empty: true, skill } : card;
	const o = playerOf(outfit, seed);
	const scene = petsAndPhases(withRing(playFor(slide, o, seed, showing), slide, seed), slide, seed);
	// With a boss up, real size whatever the stage's own default (an older stage drew Duke's and Kree'arra's 2x).
	if (scene && !slide.empty && !scene.rotate && scene.scale === undefined) scene.scale = 1;
	return unmarked(floatItems(alignShots(dress(scene, placeFor(slide), false))));
}
// No tile is ever marked on the stage: a boss mechanic's warning tiles (`marks` steps) are planned (the players still
// step off them, pets keep clear) but never sent, so the stage draws no danger tile indicators.
function unmarked(set) {
	if (!set) return set;
	if (set.rotate) return { ...set, rotate: set.rotate.map(unmarked) };
	if (!set.steps?.some(s => s.marks)) return set;
	const steps = set.steps
		.map(s => {
			if (!s.marks) return s;
			const { marks, ...rest } = s;
			return rest;
		})
		.filter(s => Object.keys(s).some(k => k !== 'at'));
	return { ...set, steps };
}
// The summary: it swaps between EVERY scene the recap's empty-stage cards play, each sub-scene of a
// rotation its own (each skill, each skilling boss place, Drakan and the Maggot King), in a seeded random order per
// page load. `from` = those cards' sceneFor inputs ({ id, kind, crew }, from the page), so every scene is the very
// JSON its card sends (loaded once, the fire line on one clock). A card with a ring boss up (your top bosses, everyone's,
// deaths) cannot play here: its fight needs that boss. each scene plays out (`times`, ms per scene, read from
// the scene): its source rotation's own time where the card sets one (the month's fights, each to its kill), else
// one whole loop plus the swap; the thank you its pull plus 3 s on the full crowd; a play-once scene (the fire line,
// ~15 min on its own page clock) SUMMARY_ONCE_MS. The page loops the list for as long as the card is up.
const SUMMARY_SWAP_MS = 2000; // ask -> the next scene playing (despawn, load, grow in), warm cache
const SUMMARY_ONCE_MS = 15000;
// Measured: the pull ends ~16.2 s after the swap is asked (despawn, spawn, 24 ticks); ~3 s more on the whole crowd.
const SUMMARY_FROM = ['year', 'month', 'xp', 'skillbosses'];
// no scene holds the summary over ~20 s; a longer loop (the danger card's 40 ticks) is cut there.
const SUMMARY_SCENE_MAX = 20000;
const summaryMs = (f, scene, cardMs) =>
	scene.once
			? SUMMARY_ONCE_MS
			: Math.min(SUMMARY_SCENE_MAX, cardMs || scene.loop * TICK_MS + SUMMARY_SWAP_MS);
// A one-scene card's name in the summary's scene picker (a rotation names its own parts: `labels`).
const SUMMARY_LABEL = {
	server: 'Danger tiles',
	year: 'Fire line',
	leagues: 'Leagues',
	community: 'Gathering',
	delivery: 'Plugin files',
	staff: 'Support team',
	thanks: 'Thank you',
};
const partLabel = (f, set, i) =>
	set.rotate
		? set.labels?.[i] || `${SUMMARY_LABEL[f.id] || f.id} ${i + 1}`
		: f.id === 'skillbosses'
			? SKILL_BOSS_LABEL[String(f.kind || '').split('+')[0]] || 'Skilling boss'
			: SUMMARY_LABEL[f.id] || f.id;
// `labels`: each scene's name, unique, in the rotation's order (the page's scene picker, summaryTurn).
function summaryCycle(outfit, seed, from = SUMMARY_FROM.map(id => ({ id })), showing = 0, tall = false) {
	const parts = from.flatMap(f => {
		// tall: the page's stacked band (only the thank you reads it), so each part stays its card's JSON there too.
		const set = sceneFor({ ...f, empty: true, tall }, outfit, seed, showing);
		return (set?.rotate || (set ? [set] : [])).map((scene, i) => ({
			scene,
			ms: summaryMs(f, scene, set.rotate && !set.cardTimes && set.times?.[i]),
			label: partLabel(f, set, i),
		}));
	});
	const seen = new Map();
	for (const p of parts) {
		const n = (seen.get(p.label) || 0) + 1;
		seen.set(p.label, n);
		if (n > 1) p.label = `${p.label} ${n}`;
	}
	const order = shuffled(parts, randFor(seed, 'summary'));
	return {
		rotate: order.map(p => p.scene),
		every: SUMMARY_SWAP_MS,
		times: order.map(p => p.ms),
		labels: order.map(p => p.label),
		// The picker lists the scenes in card order, not the shuffled play order.
		menu: parts.map(p => p.label),
	};
}
// The summary's scene picker: the turn to hold for the picked label, or -1 for Shuffle (no pick, or a label the
// rotation no longer has).
export const summaryTurn = (set, held) => (held && set?.labels ? set.labels.indexOf(held) : -1);
// The picker's options: Shuffle first (value ''), then every scene in card order.
export const summaryChoices = set => [
	{ value: '', label: 'Shuffle' },
	...(set?.menu || set?.labels || []).map(l => ({ value: l, label: l })),
];

// whenever a boss is on stage its loot circles it close while the fight goes on. Every scene
// with a boss up and no ring of its own (the kill and loot cards bring theirs) gets the boss's ring.
function withRing(scene, slide, seed) {
	const slot = slide.slot;
	if (!scene || scene.rotate || scene.ground || slide.empty || !slot) return scene;
	if ((scene.items || []).some(it => it.id.startsWith('loot'))) return scene;
	const ring = lootRing(dropsOf(slot), randFor(seed, `${slide.id}:ring`), { loop: scene.loop, slot });
	if (!ring.length || (scene.items || []).length + ring.length > 16) return scene;
	return { ...scene, items: [...(scene.items || []), ...ring] };
}

// ---- Pets and out-of-step loops: in the skilling and boss fight scenes each player has, now and
// then, a boss pet following him, and no two players loop a seq in step. Both are drawn from their own seeded
// streams (`pet:` / `phase:` keys), so every other draw of a card stays as it was.
const PET_CARDS = new Set(['xp', 'skillbosses', 'top-boss', 'bosses', 'deaths']);
const PET_CHANCE = 0.4;
const PET_LIST = Object.values(PET_NPCS).map(v => v[0]);
// Client cycles a player's (or pet's) looping seq is put ahead of the shared clock (sim actor `seqPhase`): any
// share of a loop, since every looping seq here is shorter than 600 cycles.
const PHASE_MAX = 599;
// A pet is the sim's follower (actor `follows`; sim stageScene `followerWalk`: the game's follower walk, measured from
// recordings of a player's own pet), worked out by the sim on the stage's laid-out tiles - the arena floor, the boss's
// footprint, every actor's real tiles - which a scene cannot know here (pets stood on their keeper
// where the arena floor moved a tile, and on the tiles he ran through). It shows while its keeper does. `at` is only
// the side of him it is tried on first; `followTiles` (a real place) the tiles it may use.
function petsAndPhases(scene, slide, seed) {
	if (!scene || !PET_CARDS.has(slide.id)) return scene;
	if (scene.rotate) return { ...scene, rotate: scene.rotate.map((s, i) => petPart(s, slide, seed, i)) };
	return petPart(scene, slide, seed, 0);
}
function petPart(scene0, slide, seed, part) {
	const { petTiles, ...scene } = scene0;
	const key = `${slide.id}:${slide.slot || ''}:${part}`;
	const players = (scene.actors || []).filter(a => a.player);
	// No two players on one phase: a phase another took moves on a fifth of a second.
	const taken = new Set();
	const actors = (scene.actors || []).map(a => {
		if (!a.player) return a;
		let ph = int(randFor(seed, `phase:${key}:${a.id}`), 0, PHASE_MAX);
		while (taken.has(ph)) ph = (ph + 10) % (PHASE_MAX + 1);
		taken.add(ph);
		return { ...a, seqPhase: ph };
	});
	// A real place: only the tiles listed as open floor next to the players (no list, no pets: the Sepulchre runners).
	if (scene.ground && !petTiles) return { ...scene, actors };
	const used = new Set();
	const pets = [];
	const steps = [...(scene.steps || [])];
	for (const p of players) {
		const r = randFor(seed, `pet:${key}:${p.id}`);
		if (r() >= PET_CHANCE) continue;
		let npc = pick(PET_LIST, r);
		while (used.has(npc)) npc = PET_LIST[(PET_LIST.indexOf(npc) + 1) % PET_LIST.length];
		used.add(npc);
		const id = `pet_${p.id}`;
		const at = [p.at[0] + (r() < 0.5 ? -1 : 1), p.at[1]];
		// fit: false (sim a4625a6): the camera frames the scene as without the pet.
		pets.push({
			id,
			npc,
			at,
			follows: p.id,
			face: p.id,
			fit: false,
			seqPhase: int(r, 0, PHASE_MAX),
			...(petTiles ? { followTiles: petTiles } : {}),
		});
		// Faded with its keeper (shown and hidden with him by the sim).
		for (const s of scene.steps || []) if (s.actor === p.id && s.fade) steps.push({ at: s.at, actor: id, fade: s.fade });
	}
	if (!pets.length) return { ...scene, actors };
	return { ...scene, actors: [...actors, ...pets], steps };
}

// every floating item (drops round a boss, items round a player, loot in the air) is drawn at
// ITEM_SHRINK of the size its scene asked for and always turns, a landed drop included; only a flat prop on the floor
// that is not loot (a log in a fire line, a skill's catch) keeps still at its size. One pass over the finished scene,
// so no scene can forget it.
const ITEM_SHRINK = 0.75;
const ITEM_SPIN = 24; // JAU a tick: a slow turn
const DEFAULT_ITEM_SCALE = 128; // the sim's default
// Each floating item also rolls in place on its own fixed axis (sim `tumble`), drawn from a hash of its id and place in
// the scene, never Math.random: the same on every load, different per item.
function tumbleOf(it, i) {
	let h = 2166136261;
	for (const c of `${it.id}:${it.item}:${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
	const next = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) + 374761393), ((h >>> 8) & 0xffff) / 0xffff);
	const axis = [next() * 2 - 1, next() * 2 - 1, next() * 2 - 1].map(v => Math.round(v * 100) / 100);
	if (!axis.some(v => v)) axis[1] = 1;
	// JAU11 a tick (2048 = a turn): 330-560 is a whole turn every 2.2-3.7 s (the sim adds a second, square-axis roll).
	return { axis, speed: (next() < 0.5 ? -1 : 1) * Math.round(330 + next() * 230) };
}
// The sim fits a `frame` to the tiles listed, as points: two opposite corners of a deep box (near left, far right)
// project lopsided, so the box's middle lands off the stage's (the Tempoross ship sat left). The ship and the team
// (staff, thanks) are framed on all four corners of their box. only those, never every scene -
// four corners re-zoom a scene framed on two.
const boxOf = list => {
	const xs = list.map(v => v[0]);
	const ys = list.map(v => v[1]);
	const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
	return [...new Set([`${x0},${y0}`, `${x0},${y1}`, `${x1},${y0}`, `${x1},${y1}`])].map(k => k.split(',').map(Number));
};
// Every shot at an actor lands with what it does to it ("projectiles not lining up"): the game shows
// a splat on launch + (end cycle - 1) div 30 ticks (Olm: 399 of 405; each boss has its own rule) and sends the
// impact spotanim on the attack tick with delay = the flight's end cycle, so it pops as the shot arrives. Here each
// shot is paired with the hit / spot on its target nearest that tick (within 3, its shooter's or no one's `by`); a
// recorded flight (`cycles` set: the sim's numbers) only with a landing on its own tick, else left as it is. The
// impact spot on that tick gets the `delay` that starts it on the shot's end, and a flight given in whole ticks ends
// in the splat's tick. Splat ticks (and the prayer logic on them) stay. Tile shots keep their own timing (the danger
// card's beat reads its map anims).
const ALIGN_REACH = 3;
function alignShots(scene) {
	if (!scene) return scene;
	if (scene.rotate) return { ...scene, rotate: scene.rotate.map(alignShots) };
	if (!scene.steps?.some(s => typeof s.projectile?.to === 'string')) return scene;
	const L = scene.loop;
	const wrap = t => (scene.once ? t : t % L);
	const steps = scene.steps.map(s => ({ ...s }));
	const claimed = new Set();
	const endOf = p => p.cycles ?? p.ticks * 30;
	// A volley of pieces on one tick lands as its head, the first to arrive (Jad's fireball: the hit and 157 go by
	// 448's end, sim jad SPOT.impact): only that one is paired.
	const head = new Map();
	steps.forEach((s, i) => {
		if (typeof s.projectile?.to !== 'string') return;
		const g = `${s.at}|${s.actor}|${s.projectile.to}`;
		if (!head.has(g) || endOf(s.projectile) < endOf(steps[head.get(g)].projectile)) head.set(g, i);
	});
	const order = [...head.values()].sort((a, b) => steps[a].at - steps[b].at);
	// An actor's own launch spot (on the tick it shoots) is never an impact on it. A spot its module already delayed is
	// lined up with its own shot and left alone (another shot landing that tick would take it: K'ril's splash beside
	// a bodyguard's).
	const shoots = new Set(steps.filter(s => s.projectile && s.actor).map(s => `${s.actor}|${s.at}`));
	const launch = x => x.spot.delay !== undefined || shoots.has(`${x.actor}|${x.at}`);
	for (const i of order) {
		const s = steps[i];
		const p = s.projectile;
		const shooter = s.actor ?? null;
		const lands = x =>
			x.actor === p.to &&
			(x.hit || (x.spot && !launch(x))) &&
			!x.projectile &&
			(x.by === undefined || x.by === shooter);
		const end = endOf(p);
		const d0 = Math.floor((end - 1) / 30);
		let best = null;
		// Never moved onto the launch tick itself (a splat there is only right when the shot ends in it).
		for (let d = Math.max(d0 === 0 ? 0 : 1, d0 - ALIGN_REACH); d <= Math.min(20, d0 + ALIGN_REACH); d++) {
			const k = wrap(s.at + d);
			if (!steps.some((x, j) => !claimed.has(j) && x.at === k && lands(x))) continue;
			if (!best || Math.abs(d - d0) < Math.abs(best.d - d0) || (Math.abs(d - d0) === Math.abs(best.d - d0) && d > best.d)) best = { d, k };
		}
		if (!best) continue;
		// A flight given in whole ticks (no `cycles`: the scene's shorthand, not a recorded end) ends in the splat's tick,
		// its splat tick starting in its last 30 cycles; a recorded end is the game's and stays.
		const inTime = best.d * 30 <= end && best.d * 30 >= end - 30;
		// A recorded flight whose nearest landing is off its own tick is another shot's (a volley a tick apart): left alone.
		if (p.cycles !== undefined && !inTime) continue;
		const c = inTime ? end : 30 * best.d + ((end - 1) % 30) + 1;
		if (c !== end) {
			const delay = p.delay !== undefined && p.delay >= c ? Math.max(0, c - 30) : p.delay;
			s.projectile = { ...p, cycles: c, ticks: Math.max(p.ticks, Math.ceil(c / 30)), ...(delay !== undefined ? { delay } : {}) };
		}
		// The impact stays on its tick, delayed to the shot's end cycle (a splat the game shows before the shot is in).
		const late = c - 30 * best.d;
		steps.forEach((x, j) => {
			if (claimed.has(j) || x.at !== best.k || !lands(x)) return;
			claimed.add(j);
			if (x.spot && late > 0 && late <= 600) steps[j] = { ...x, spot: { ...x.spot, delay: late } };
		});
	}
	return { ...scene, steps };
}
function floatItems(scene) {
	if (!scene) return scene;
	if (scene.rotate) return { ...scene, rotate: scene.rotate.map(floatItems) };
	if (!scene.items?.length) return scene;
	return {
		...scene,
		items: scene.items.map((it, i) =>
			it.flat && !it.orbit && !it.hover && !it.drop
				? it
				: {
						...it,
						scale: Math.round((it.scale ?? DEFAULT_ITEM_SCALE) * ITEM_SHRINK),
						spin: it.spin ? it.spin : ITEM_SPIN,
						tumble: it.tumble || tumbleOf(it, i),
					},
		),
	};
}

// How long a card's scene plays through, ms: the whole rotation of a skilling card (the XP card's three skills, each
// shown XP_MS, the last one's 99 fireworks in it), else one loop. The page's timer for the card waits for it.
export const sceneMs = set =>
	!set
		? 0
		: set.rotate
			? set.times
				? set.times.reduce((a, b) => a + b, 0)
				: set.rotate.length * set.every
			: set.loop * 600;

// A `once` scene (sim/docs/embed.md) keeps its place while the page lives: `runs` maps the scene's key to the time (ms)
// it first started. Sent again after a scroll away and back, it resumes at the ticks elapsed since (`start`), so fires
// are still burning, or ash, or the empty end; only a return ONCE_AGAIN_MS after its last tick starts it afresh.
// Held in page state (a ref), never storage: a reload starts it again.
export const ONCE_AGAIN_MS = 30000;
const TICK_MS = 600;
export function onceStart(runs, key, scene, now = Date.now()) {
	if (!scene?.once) return scene;
	const began = runs.get(key);
	const t0 = began === undefined || now > began + scene.loop * TICK_MS + ONCE_AGAIN_MS ? now : began;
	runs.set(key, t0);
	return { ...scene, start: Math.floor((now - t0) / TICK_MS) };
}

// Where a slide's scene stands (SCENERY) when it brings no ground of its own: a card with a boss up gets 'boss' (no
// scenery: the boss stands in its own fight's arena, the sim's arena=1; a boss is only ever in its own
// area); an empty stage gets its card's preset, else its kind's, else the meadow. Nothing is dealt.
const SLIDE_PLACE = {};
function placeFor(slide) {
	if (!slide.empty) return 'boss';
	return SLIDE_PLACE[slide.id] || 'meadow';
}

// The cards in the order they take their pick (scenes here, bosses and places in the page's assignBosses). A fixed
// list of card ids, never the page's card order, and every card draws from its own seeded shuffle (cardRand): adding,
// moving or dropping a card never changes what another card shows for the same seed. A NEW card id
// goes at the END of this list; an id not listed picks after all of them.
export const CARD_ORDER = ['year', 'month', 'top-boss', 'bosses', 'deaths', 'xp', 'summary', 'skillbosses', 'clues', 'milestones'];
// The scene each card plays (one fixed scene a card): year = the firemaking line; month = Lord Drakan then the Maggot
// King; xp = the five skills in turn; skillbosses = players at those bosses; summary = every scene in turn. The boss
// cards fight the boss on stage.

// Slide indices in pick order.
export const pickOrder = slides => {
	const rank = id => (CARD_ORDER.includes(id) ? CARD_ORDER.indexOf(id) : CARD_ORDER.length);
	return slides.map((_, i) => i).sort((a, b) => rank(slides[a].id) - rank(slides[b].id) || a - b);
};
// A card's own draw for one kind of pick ('boss').
export const cardRand = (seed, id, what) => randFor(seed, `${what}:${id}`);

// a player never attacks while he is stepping. A boss's mechanic can run him off his tile on
// one of his attack ticks; that attack (its seq, launch, shot, and the impact and splats it causes, `by` him) is then
// left out, as in the game where a run cancels the swing. One pass over a finished scene, so no builder can miss it.
const PLAYER_ATTACKS = new Set(Object.values(PROFILE).flatMap(t => Object.values(t).map(p => p.seq)));
// The loop ticks on which an actor starting on `start` takes a step (the sim's moveAt: a tile a tick walking, two
// running, diagonal first; a later move starts from where the one before had got to). In a scene drawn `scale` times
// bigger every move is two world tiles a tick, so 2 / scale scene tiles.
const steppingTicks = (start, moves, scale = 1) => {
	const ticks = new Set();
	let cur = start;
	moves.forEach((m, j) => {
		const stride = scale > 1 ? 2 / scale : m.move.run ? 2 : 1;
		const line = [];
		for (let [x, y] = cur; x !== m.move.to[0] || y !== m.move.to[1]; ) {
			x += Math.sign(m.move.to[0] - x);
			y += Math.sign(m.move.to[1] - y);
			line.push([x, y]);
		}
		const next = moves[j + 1];
		const room = next ? Math.max(0, next.at - m.at) : Infinity;
		const spent = Math.min(Math.ceil(line.length / stride), room);
		for (let k = 0; k < spent; k++) ticks.add(m.at + k);
		const done = Math.min(line.length, Math.floor(spent * stride));
		if (done) cur = line[done - 1];
	});
	return ticks;
};
function standToAttack(scene, scale = 1) {
	if (!scene || scene.rotate || !scene.steps?.length) return scene;
	const drop = new Set();
	for (const a of scene.actors || []) {
		if (!a.player) continue;
		const mine = scene.steps.filter(s => s.actor === a.id);
		const moves = mine.filter(s => s.move).sort((x, y) => x.at - y.at);
		if (!moves.length) continue;
		const stepping = steppingTicks(a.at, moves, scale);
		const attacks = [...new Set(mine.filter(s => PLAYER_ATTACKS.has(s.seq) || s.projectile).map(s => s.at))];
		for (const at of attacks) {
			if (!stepping.has(at) && !stepping.has(at + 1)) continue;
			for (const s of scene.steps) {
				// His own swing and shot on that tick, and what it did up to 3 ticks on (a shot's flight), wrapped.
				const late = (s.at - at + scene.loop) % scene.loop;
				const swing = s.actor === a.id && s.at === at && (PLAYER_ATTACKS.has(s.seq) || !!s.projectile);
				if (swing || (s.by === a.id && late >= 1 && late <= 3)) drop.add(s);
			}
		}
	}
	return drop.size ? { ...scene, steps: scene.steps.filter(s => !drop.has(s)) } : scene;
}

// A melee swing only from a tile next to the boss: the row in front of it (y 0) within its columns (meleeHalf). A
// mechanic that runs a melee fighter off that row on a swing tick (a ground dodge) drops that swing and what it did.
const MELEE_ATTACKS = new Set(Object.values(PROFILE.melee).map(p => p.seq));
function reachToAttack(scene, slot) {
	if (!scene || scene.rotate || scene.ground || !slot || !scene.steps?.length) return scene;
	const half = meleeHalf(slot);
	const depth = footOf(slot).size;
	// The boss's offset from its home tile (a travelling fight walks it; otherwise it stands at [0, 0]).
	const bossMoves = scene.steps.filter(s => s.actor === 'boss' && s.move).sort((x, y) => x.at - y.at);
	const bossAt = t => bossMoves.filter(m => m.at <= t).pop()?.move.to || [0, 0];
	const drop = new Set();
	for (const a of scene.actors || []) {
		if (!a.player) continue;
		const moves = scene.steps.filter(s => s.actor === a.id && s.move).sort((x, y) => x.at - y.at);
		const tileAt = t => moves.filter(m => m.at < t).pop()?.move.to || a.at;
		for (const s of scene.steps) {
			if (s.actor !== a.id || !MELEE_ATTACKS.has(s.seq)) continue;
			if (inReach(tileAt(s.at), bossAt(s.at), half, depth)) continue;
			// A swing at an add he turns to that tick (the Wardens' siphons) is not one at the boss.
			if (scene.steps.some(f => f.actor === a.id && f.at === s.at && typeof f.face === 'string' && f.face !== 'boss')) continue;
			for (const d of scene.steps) {
				const late = (d.at - s.at + scene.loop) % scene.loop;
				if (d === s || (d.by === a.id && late >= 1 && late <= 3)) drop.add(d);
			}
		}
	}
	return drop.size ? { ...scene, steps: scene.steps.filter(s => !drop.has(s)) } : scene;
}

function playFor(slide, outfit, seed, showing) {
	const slot = slide.empty ? null : slide.slot;
	const scene = sceneOf(slide, outfit, seed, showing);
	// A boss card's scene is drawn at real size (footOf) unless it sets its own scale.
	const scale = scene?.scale || (slot && !scene?.ground ? footOf(slot).scale : 1);
	return reachToAttack(standToAttack(scene, scale), slot);
}

// The fight cards draw their choreography afresh each time they come up in a page load (`showing`, counted by the
// page per arrival and per lap of a rotation; 0 = the first time). Nothing else about the card moves: boss, the
// player's body, looks and the ring come from their own draws. The play-once scenes (fire line, deaths) keep one run.
const VARIED_CARDS = new Set(['month', 'top-boss', 'bosses', 'server']);
// The cards whose builders take a later showing's own draw `v` beside `r` (their outfits, items, gestures), so their
// looks and clocks stay. Fixed: the fire line and the deaths card (play-once runs the page resumes).
const VARIANT_CARDS = new Set(['xp', 'skillbosses']);
function sceneOf(slide, outfit, seed, showing = 0) {
	const o = outfit;
	const r = randFor(seed, showing && VARIED_CARDS.has(slide.id) ? `${slide.id}#${showing}` : slide.id);
	const v =
		showing && VARIANT_CARDS.has(slide.id)
			? Object.assign(randFor(seed, `${slide.id}#${showing}:v`), {
					n: showing,
					k: int(randFor(seed, `${slide.id}#turn`), 0, 999),
				})
			: null;
	// The boss on stage (null on an empty card): what a fight is against.
	const ctx = { slot: slide.empty ? null : slide.slot || null };
	if (slide.skill) return skillSceneOf(o, slide.skill, r);
	switch (slide.id) {
		case 'year':
			return fireLine(o, r);
		case 'month':
			// Each showing opens on the next fight from a per-load draw, so no two showings in a row open alike.
			return monthFights(o, r, int(randFor(seed, 'month:first'), 0, 59) + showing);
		// Your top bosses and everyone's: the boss of the list's current row (`slot`), fought under its loot ring.
		case 'top-boss':
		case 'bosses':
			return slide.slot
				? mostKilled(bossGear(o, slide.slot, `${slide.id}#${seed}#${showing}`) || fightGear(o, slide.slot), r, ctx)
				: null;
		case 'deaths':
			return deaths(bossGear(o, slide.slot, `deaths#${seed}`) || fightGear(o, slide.slot), r, slide.slot || null);
		case 'xp':
			return xp(o, r, v);
		case 'skillbosses':
			return skillBosses(o, r, slide.kind, v);
		default:
			return null;
	}
}
