// Yama on the recap's boss cards: a random stretch of his first phase each showing, on the game's clock (sim yama/
// data.ts, fight.ts, docs/bosses/yama.md; numbers there are from recorded kills).
//
// A slot every 8 ticks: a special, then three autos, round and round, the autos in the element of the last special
// (fire = magic, shadow = ranged). An auto (12144) glows on Yama (3246 / 3243) and on the player (3247 / 3244) and hits
// 3 ticks later, blocked by the matching protection prayer; a player beside him is meleed (12146) instead, the hit a
// tick on, 0-6 through Protect from Melee. The special (12145, 3253 / 3256 on him) drops a projectile from the sky
// (3254 / 3257, start 65, end 180, heights 2000 -> 0) that lands 6 ticks after the cast (3255 / 3258 on the player),
// max 60: the player stands on the middle of a glyph of that element first (loc 56336 fire / 56335 shadow, 3 x 3),
// which absorbs it the tick after (3280 / 3281 on him) for 10 ticks; the glyph is used up (56337). Ten ticks before a
// shadow special a shadow wave sweeps the floor (3265 / 3266 on every floor tile, reaching a tile after a half tick
// per tile from its corner), hitting whoever stood on a tile at the end of the tick before it arrives (20).
//
// Scene tiles, viewed from the north where the player stands: x = 1503 - map x, y = map y - 10081 (his south-west map
// tile (1501, 10076)); his 5 x 5 is x -2..2, y -5..-1. The near glyph pair (set A) stands at x -5 / 5, y 4.

import { dodgePath } from '../dodge.js';

const Y = {
	slot: 8,
	seq: { auto: 12144, special: 12145, melee: 12146 },
	auto: { fire: { cast: 3246, on: 3247 }, shadow: { cast: 3243, on: 3244 }, land: 3, max: 46 },
	special: {
		fire: { cast: 3253, proj: 3254, impact: 3255, glyph: 56336, immune: 3280 },
		shadow: { cast: 3256, proj: 3257, impact: 3258, glyph: 56335, immune: 3281 },
		flight: { delay: 65, cycles: 180, startHeight: 2000, endHeight: 0, slope: 60, progress: 100 },
		land: 6,
		max: 60,
		used: 56337,
		immune: 10,
	},
	wave: { sw: 3265, se: 3266, lead: 10, damage: 20 },
	glyphs: [
		[-5, 4],
		[5, 4],
	],
	far: [
		[-7, -3],
		[7, -3],
	],
	// The floor (data.ts FLOOR_ROWS): map y -> [x0, x1] runs.
	floor: [
		[10088, [[1498, 1507]]], [10087, [[1497, 1510]]], [10086, [[1492, 1492], [1495, 1515]]], [10085, [[1490, 1516]]],
		[10084, [[1491, 1516]]], [10083, [[1490, 1515]]], [10082, [[1490, 1515]]], [10081, [[1490, 1515]]],
		[10080, [[1491, 1515]]], [10079, [[1491, 1515]]], [10078, [[1491, 1514]]], [10077, [[1490, 1514]]],
		[10076, [[1490, 1514]]], [10075, [[1490, 1514]]], [10074, [[1489, 1516]]], [10073, [[1491, 1515]]],
		[10072, [[1490, 1514]]], [10071, [[1490, 1513]]], [10070, [[1490, 1513]]], [10069, [[1493, 1512]]],
		[10068, [[1500, 1506]]],
	],
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const toScene = (mx, my) => [1503 - mx, my - 10081];
// A wave's arrival at a map tile in half ticks (data.ts waveHalfTicks).
const halfTicks = (spot, mx, my) => (spot === Y.wave.sw ? 8 + (mx - 1490) + (my - 10070) : 9 + (1513 - mx) + (my - 10070));
const FLOOR = Y.floor.flatMap(([my, runs]) => runs.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, my])));
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 2) || (y >= -5 && y <= -1 && Math.abs(x) === 3);

export function yamaFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// Four slots, the special first: a whole special-and-autos round of his first phase.
	const loop = 4 * Y.slot;
	const element = r() < 0.5 ? 'fire' : 'shadow';
	const S = int(r, 12, 15);
	const slots = [0, 1, 2, 3].map(k => (S + k * Y.slot) % loop);
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 2, 3)];
	const spec = Y.special[element];
	// His glyph: the nearer of the pair, on its middle by the end of the special's second tick.
	const glyph = Y.glyphs.map(g => g).sort((a, b) => Math.abs(a[0] - home[0]) - Math.abs(b[0] - home[0]))[0];
	const land = S + Y.special.land;

	// The wave ten ticks before a shadow special, from one corner of the floor or the other.
	const waveAt = element === 'shadow' ? S - Y.wave.lead : -1;
	const spot = r() < 0.5 ? Y.wave.sw : Y.wave.se;
	const due = new Map();
	if (waveAt >= 0)
		for (const [mx, my] of FLOOR) {
			const h = halfTicks(spot, mx, my);
			const u = toScene(mx, my);
			steps.push({ at: waveAt + Math.floor(h / 2), mapAnim: { id: spot, at: u, height: 0, delay: (h % 2) * 15 } });
			due.set(key(u), waveAt + Math.floor(h / 2));
		}
	// On the glyph's middle at the end of one tick a little before the drop lands (absorbed the tick after, immune 10
	// ticks), never the tick before the wave reaches it.
	let on = S + 2;
	while (due.get(key(glyph)) === on + 1) on++;
	const absorb = on + 1;
	const fixed = new Map([[on, glyph]]);
	const tiles = [];
	for (let x = -8; x <= 8; x++)
		for (let y = melee ? -2 : 0; y <= 4; y++) {
			const u = [x, y];
			if (!(Math.abs(x) <= 2 && y >= -5 && y <= -1) && !(y < 0 && Math.abs(x) < 3)) tiles.push(u);
		}
	const danger = (t, u) => due.get(key(u)) === t;
	const idle = (t, u) => {
		const f = fixed.get(t);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee && !inMelee(u) ? 0.6 : 0) + 0.15 * Math.max(Math.abs(u[0] - home[0]), Math.abs(u[1] - home[1]));
	};
	const plan = dodgePath({ loop, home, tiles, danger, idle });
	const path = plan.path;
	const tileAt = t => (t <= 0 ? home : path[Math.min(t - 1, loop - 1)]);
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: Y.wave.damage } });

	// The special: cast, the drop from the sky, the glyph taking it.
	steps.push({ at: S, actor: 'boss', seq: Y.seq.special, spot: { id: spec.cast, height: 0 } });
	steps.push({ at: S, actor: 'boss', projectile: { id: spec.proj, to: 'me', ticks: Y.special.land, ...Y.special.flight } });
	steps.push({ at: absorb, actor: 'me', spot: { id: spec.immune, height: 0 } });
	steps.push({ at: absorb, hide: ['glyph'], show: ['used'] });
	steps.push({ at: land, actor: 'me', spot: { id: spec.impact, height: 0 } });
	// His autos in the special's element; his prayer follows them, beside him he is meleed.
	const pray = melee ? 'melee' : element === 'fire' ? 'magic' : 'missiles';
	for (const t of slots.slice(1)) {
		const u = tileAt(t);
		if (melee && inMelee(u) && inMelee(tileAt(t + 1))) {
			steps.push({ at: t, actor: 'boss', seq: Y.seq.melee });
			steps.push({ at: (t + 1) % loop, actor: 'me', hit: { amount: int(r, 0, 6) } });
			continue;
		}
		const a = Y.auto[element];
		steps.push({ at: t, actor: 'boss', seq: Y.seq.auto, spot: { id: a.cast, height: 0 } });
		steps.push({ at: t, actor: 'me', spot: { id: a.on, height: 0 } });
		// A melee fighter out of reach (on his glyph) prays the special's style, so the auto is still blocked.
		steps.push({ at: (t + Y.auto.land) % loop, actor: 'me', hit: { amount: melee ? int(r, 0, Y.auto.max) : 0 } });
	}
	// His attacks between his steps, in reach when in melee.
	const stepping = new Set(plan.moves.flatMap(m => [m.at, m.at - 1]));
	let last = -99;
	for (let t = int(r, 0, p.speed - 1); t < loop; t++) {
		if (t - last < p.speed || stepping.has(t) || (melee && !inMelee(path[t]))) continue;
		K.attack(steps, r, p, t, loop);
		last = t;
	}
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const locs = [
		{ id: 'glyph', loc: spec.glyph, at: glyph, fit: false },
		{ id: 'used', loc: Y.special.used, at: glyph, fit: false, hidden: true },
		...Y.glyphs.filter(g => g !== glyph).map((g, i) => ({ id: `glyph${i}`, loc: spec.glyph, at: g, fit: false })),
		// The far pair (set B) holds the other element.
		...Y.far.map((g, i) => ({ id: `far${i}`, loc: Y.special[element === 'fire' ? 'shadow' : 'fire'].glyph, at: g, fit: false })),
	];
	steps.push({ at: loop - 1, hide: ['used'], show: ['glyph'] });
	const lead = waveAt >= 0 ? waveAt : S;
	const open = Math.max(0, lead - int(r, 1, 3));
	return { loop, start: home, overhead: pray, locs, sceneStart: open };
}
