// The Hueycoatl on the recap's boss cards: a random stage of the solo fight on the summit each showing, on the game's
// clock (sim hueycoatl/data.ts, fight.ts, docs/bosses/hueycoatl.md; numbers there are from recordings).
//
// Rain fire: the head plays its attack seq with a spot on itself (melee 11669 + 2968, ranged 11670 + 2971, magic 11671
// + 2974; shielded 11673 / 11674 / 11675), and 4 ticks later a feather (2969 / 2972 / 2975) falls on the player from a
// tile beside the one he ended the tick before on ((0, +1), (-1, +1), (+1, -1) in the map, drawn 2:2:1), 150 cycles,
// 900 -> 200, slope 80, landing with the splash (2970 / 2973 / 2976) and read against the prayer up that tick: up to
// 14, 0-2 under the right one. Glowing symbols: a symbol loc (55209) and the strike (3001, delay 120) on the summit's
// lattice (map x 1507, 1510, 1513, 1516 by y 3281, 3284, 3287), on his tile and on 4-12 more tiles; it strikes 4 ticks
// on, at whoever ended the third tick on one (13-19), and the locs go. The tail's slam: from its tip (map (1505, 3282)
// west, (1519, 3284) east) a wave crosses every summit floor tile within 16 tiles (Manhattan), each tile's map anim
// (2977-2984 by its way from the tip) at 30 + 15 a tile cycles, hitting (20-25) whoever ended the tick before on a
// tile d out, 1 + floor(d / 2) ticks after the slam; running toward the tip through it dodges it. Stages, one per
// showing:
// - the summit, the head open: rain every 18, 18, 24 ticks, symbols every 26 (a 60-tick loop: the second cast's gap
//   to the next loop's first is 34);
// - shielded: the head's 14011 form (stand 11672), immune; the tail (14014, 5 x 5) comes up in a hole (11720, facing
//   across), slams 2 ticks on, goes down (11721) 34 ticks after it came up and comes up in the other hole 2 ticks
//   later; he fights the tail (its hits capped at 4). Rain every 15 (the loop's 72 is not a whole number of 15: one
//   gap a loop is 12), symbols every 36;
// - the last stretch: the head open again, the broken tail (14015) coming up in the other hole 13 ticks after each
//   cast, slamming 2 ticks on and down (11721) 6 after it came up; rain every 12, symbols every 24.
// The body phase is not played: its five coils are down the mountain, out of the stage's view of the head.
//
// Scene tiles: the summit seen from the south (the head's cave behind it): x = map x - 1512, y = 3289 - map y. The
// head is x -3..3, y -7..-1; the summit floor is x -8..8, y 0..14 (the cache collision); the tail's 5 x 5 stands in
// its hole at x -10..-6 or 6..10, y 4..8.

import { attackTicks, dodgePath } from '../dodge.js';

const H = {
	shielded: 14011,
	rain: {
		melee: { seq: 11669, shieldSeq: 11673, cast: 2968, shot: 2969, impact: 2970 },
		missiles: { seq: 11670, shieldSeq: 11674, cast: 2971, shot: 2972, impact: 2973 },
		magic: { seq: 11671, shieldSeq: 11675, cast: 2974, shot: 2975, impact: 2976 },
	},
	feather: { after: 4, ticks: 5, cycles: 150, startHeight: 900, endHeight: 200, slope: 80, progress: 0, max: 14 },
	// Map offsets of the feather's start tile from his, drawn 2:2:1.
	offsets: [
		[-1, 1],
		[-1, 1],
		[0, 1],
		[0, 1],
		[1, -1],
	],
	symbol: { loc: 55209, strike: 3001, delay: 120, after: 4, extras: [4, 12], hit: [13, 19] },
	tail: { npc: 14014, broken: 14015, appear: 11720, down: 11721, slamAfter: 2, up: 34, hidden: 2, finalAfter: 13, finalUp: 6, cap: 4 },
	slam: { reach: 16, first: 30, perTile: 15 },
};
// Each side's tail (its 5 x 5's middle; the npc faces across the summit), its tip and the tiles beside it.
const SIDES = {
	west: { at: [-8, 6], face: 1536, tip: [1505, 3282], beside: [4, 5, 6, 7, 8].map(y => [-5, y]) },
	east: { at: [8, 6], face: 512, tip: [1519, 3284], beside: [4, 5, 6, 7, 8].map(y => [5, y]) },
};
// The summit's open floor (cache collision of map square 23,51 plane 0), rows map y 3289 down to 3275: [x0, x1].
const ROWS = [
	[1507, 1519],
	[1506, 1518],
	[1505, 1518],
	[1504, 1519],
	[1505, 1519],
	[1505, 1519],
	[1505, 1519],
	[1505, 1519],
	[1505, 1519],
	[1505, 1519],
	[1504, 1519],
	[1504, 1520],
	[1505, 1519],
	[1505, 1518],
	[1508, 1518],
];
const toScene = ([mx, my]) => [mx - 1512, 3289 - my];
const toMap = ([x, y]) => [x + 1512, 3289 - y];
const key = u => `${u[0]},${u[1]}`;
// The tails' holes are off the floor (a tail in its hole stands on its two near columns).
const TAIL_TILES = new Set();
for (const s of Object.values(SIDES)) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) TAIL_TILES.add(key([s.at[0] + dx, s.at[1] + dy]));
const FLOOR = ROWS.flatMap(([x0, x1], i) => Array.from({ length: x1 - x0 + 1 }, (_, j) => toScene([x0 + j, 3289 - i]))).filter(u => !TAIL_TILES.has(key(u)));
const ON_FLOOR = new Set(FLOOR.map(key));
// The tiles the player uses (tools/test-recap-fights.mjs): the summit floor.
export const hueycoatlArea = { x0: -8, x1: 8, y0: 0, y1: 14 };
// The summit's symbol lattice.
const LATTICE = [1507, 1510, 1513, 1516].flatMap(x => [3281, 3284, 3287].map(y => toScene([x, y])));
const WAVE = { S: 2977, W: 2978, N: 2979, E: 2980, SE: 2981, SW: 2982, NW: 2983, NE: 2984 };

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

export function hueycoatlFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const roll = r();
	const stage = roll < 0.35 ? 'summit' : roll < 0.7 ? 'shielded' : 'final';
	const loop = { summit: 60, shielded: 72, final: 48 }[stage];
	const hazards = new Map();
	const hurt = (t, u) => {
		const k = ((t % loop) + loop) % loop;
		if (!hazards.has(k)) hazards.set(k, new Set());
		hazards.get(k).add(key(u));
	};
	const fixed = new Map();
	const locs = [];
	const actors = [];
	const prays = [];
	// Who he fights each tick: 'boss' or a tail actor (shielded only).
	const foeAt = new Array(loop).fill(stage === 'shielded' ? null : 'boss');

	// The tails: [side, up tick, down tick] (down = its 11721; hidden 2 ticks after).
	const ups = [];
	if (stage === 'shielded') {
		ups.push(['west', 0, H.tail.up], ['east', H.tail.up + H.tail.hidden, 2 * H.tail.up + H.tail.hidden]);
	}
	const s0 = stage === 'summit' ? int(r, 0, 9) : stage === 'shielded' ? int(r, 4, 20) : int(r, 0, 9);
	const casts = stage === 'summit' ? [s0, s0 + 26] : stage === 'shielded' ? [s0, s0 + 36] : [s0, s0 + 24];
	if (stage === 'final') {
		const first = pick(r, ['west', 'east']);
		casts.forEach((c, i) => {
			const up = (c + H.tail.finalAfter) % loop;
			ups.push([i === 0 ? first : first === 'west' ? 'east' : 'west', up, up + H.tail.finalUp]);
		});
	}
	for (const [side, up, down] of ups) {
		const S = SIDES[side];
		const id = `${stage === 'final' ? 'broken' : 'tail'}_${side}`;
		if (!actors.some(a => a.id === id)) actors.push({ id, npc: stage === 'final' ? H.tail.broken : H.tail.npc, at: S.at, face: S.face, hidden: true, fit: false, anyTile: true });
		steps.push({ at: up % loop, show: [id] });
		steps.push({ at: up % loop, actor: id, seq: H.tail.appear });
		steps.push({ at: down % loop, actor: id, seq: H.tail.down });
		steps.push({ at: (down + H.tail.hidden) % loop, hide: [id] });
		if (stage === 'shielded') for (let t = up; t < down; t++) foeAt[t % loop] = id;
		// The slam: the wave from the tip over the summit.
		const slam = up + H.tail.slamAfter;
		const [ox, oy] = S.tip;
		for (const u of FLOOR) {
			const [mx, my] = toMap(u);
			const d = Math.abs(mx - ox) + Math.abs(my - oy);
			if (d > H.slam.reach || my < 3274) continue;
			const sx = Math.sign(mx - ox);
			const sy = Math.sign(my - oy);
			const way = d === 0 ? (side === 'west' ? 'E' : 'W') : `${sy > 0 ? 'N' : sy < 0 ? 'S' : ''}${sx > 0 ? 'E' : sx < 0 ? 'W' : ''}`;
			steps.push({ at: slam % loop, mapAnim: { id: WAVE[way], at: u, height: 0, delay: H.slam.first + H.slam.perTile * d } });
			hurt(slam + 1 + Math.floor(d / 2), u);
		}
	}
	if (stage === 'shielded') steps.push({ at: 0, actor: 'boss', form: H.shielded });

	// His tile: melee on the head's front or beside the tail he fights; ranged and magic out on the summit.
	// (Never a tile a wave reaches as the loop opens: he stands there from the end of the last tick.)
	const homes = (stage === 'shielded' && melee ? SIDES.west.beside : melee ? [-1, 0, 1].map(x => [x, 0]) : FLOOR.filter(u => Math.abs(u[0]) <= 4 && u[1] >= 3 && u[1] <= 6)).filter(
		u => !hazards.get(0)?.has(key(u)),
	);
	const home = pick(r, homes);
	const reachOf = (t, u) => {
		const foe = foeAt[t];
		if (!foe) return false;
		if (!melee) return true;
		if (foe === 'boss') return u[1] === 0 && Math.abs(u[0]) <= 3;
		return SIDES[foe.split('_')[1]].beside.some(b => key(b) === key(u));
	};

	// His walk: off the struck tiles and the wave, in reach of what he fights.
	const idle = (t, u) => {
		const f = fixed.get(t);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		if (melee && foeAt[t]) return reachOf(t, u) ? 0 : 0.8;
		return 0.15 * cheb(u, home);
	};
	const danger = (t, u) => hazards.get(t)?.has(key(u)) === true;
	// The symbols: the lattice, a few more and the tile he stands on as they come (from a first plan without them,
	// then held there).
	const before = dodgePath({ loop, home, tiles: FLOOR, danger, idle }).path;
	const box = FLOOR.filter(u => u[0] >= -6 && u[0] <= 5 && u[1] >= 0 && u[1] <= 9);
	casts.forEach((c, ci) => {
		const his = before[(c - 1 + loop) % loop];
		fixed.set((c - 1 + loop) % loop, his);
		const extras = K.shuffled(box, r).slice(0, int(r, H.symbol.extras[0], H.symbol.extras[1]));
		const tiles = [...LATTICE, his, ...extras];
		const seen = new Set();
		for (const u of tiles) {
			if (seen.has(key(u))) continue;
			seen.add(key(u));
			const id = `symbol${ci}_${seen.size}`;
			locs.push({ id, loc: H.symbol.loc, at: u, rotation: int(r, 0, 3), hidden: true, fit: false });
			steps.push({ at: c % loop, show: [id] });
			steps.push({ at: (c + H.symbol.after) % loop, hide: [id] });
			steps.push({ at: c % loop, mapAnim: { id: H.symbol.strike, at: u, height: 0, delay: H.symbol.delay } });
			hurt(c + H.symbol.after, u);
		}
	});
	// The rain.
	const rains = [];
	if (stage === 'summit') {
		const a0 = int(r, 0, 17);
		for (const g of [0, 18, 36]) rains.push(a0 + g);
	} else if (stage === 'shielded') {
		const a0 = int(r, 0, 11);
		for (let t = a0; t < a0 + loop - 12; t += 15) rains.push(t);
	} else {
		const a0 = int(r, 0, 11);
		for (let t = a0; t < a0 + loop; t += 12) rains.push(t);
	}

	const plan = dodgePath({ loop, home, tiles: FLOOR, danger, idle });
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 13, K.HIT_CAP) } });
	const tileAt = t => plan.path[((t % loop) + loop) % loop];

	for (const a of rains) {
		const style = pick(r, ['melee', 'missiles', 'magic']);
		const R = H.rain[style];
		const F = H.feather;
		const at = a % loop;
		steps.push({ at, actor: 'boss', seq: stage === 'shielded' ? R.shieldSeq : R.seq, spot: { id: R.cast, height: 0 } });
		const throwAt = a + F.after;
		const [mx, my] = toMap(tileAt(throwAt - 1));
		const [dx, dy] = pick(r, H.offsets);
		steps.push({
			at: throwAt % loop,
			projectile: { id: R.shot, from: toScene([mx + dx, my + dy]), to: 'me', ticks: F.ticks, delay: 0, cycles: F.cycles, startHeight: F.startHeight, endHeight: F.endHeight, slope: F.slope, progress: F.progress },
		});
		const land = throwAt + F.ticks;
		const right = r() < 0.9;
		prays.push([a + int(r, 1, 4), right ? style : style === 'magic' ? 'missiles' : 'magic']);
		steps.push({ at: land % loop, actor: 'me', spot: { id: R.impact, height: 0 } });
		steps.push({ at: land % loop, actor: 'me', hit: { amount: right ? int(r, 0, 2) : int(r, 3, F.max) } });
	}
	// His prayer: switched a few ticks after each cast, up as the feather lands; the opening one is the last switch.
	const ups2 = prays.map(([t, s]) => [((t % loop) + loop) % loop, s]).sort((a, b) => a[0] - b[0]);
	const opening = ups2.length ? ups2[ups2.length - 1][1] : 'magic';
	let up = opening;
	for (const [t, s] of ups2) {
		if (s !== up) steps.push({ at: t, actor: 'me', overhead: s });
		up = s;
	}

	// His attacks: on the head, or on the tail while it is up (its hits capped at 4), facing what he hits.
	const can = (t, u) => reachOf(t, u) && foeAt[(t + p.land) % loop] === foeAt[t];
	let facing = 'boss';
	for (const a of attackTicks({ path: plan.path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) {
		const foe = foeAt[a];
		if (foe !== facing) {
			steps.push({ at: a, actor: 'me', face: foe });
			facing = foe;
		} else if (foe !== 'boss') steps.push({ at: a, actor: 'me', face: foe });
		K.attack(steps, r, p, a, loop, foe === 'boss' ? {} : { foe, amount: int(r, 0, H.tail.cap) });
	}
	if (facing !== 'boss') steps.push({ at: loop - 1, actor: 'me', face: 'boss' });
	for (const s of steps) if (s.at >= loop) s.at %= loop;
	const open = stage === 'summit' ? int(r, Math.max(0, casts[0] - 3), casts[0] + 4) : stage === 'shielded' ? int(r, 0, 3) : int(r, Math.max(0, ups[0][1] - 6), ups[0][1] - 1);
	return { loop, start: home, overhead: opening, actors, locs, sceneStart: open };
}
