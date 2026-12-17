// The Leviathan on the recap's boss cards: a random stage of the post-quest fight each showing, on the game's clock
// (sim leviathan/data.ts, fight.ts, docs/bosses/leviathan.md; numbers there are from recordings).
//
// Its shadow orbs come in volleys: orb start 10278 (a tick later 10281 on the 3- and 2-tick rows), the loop 10279 on
// the 1-tick rows; the launch spot on it _02 (2486 / 2484 / 2485) with 10278, _01 (2483 / 2481 / 2482) with 10279; the
// orb (magic 2489, ranged 2487, melee 2488) from cycle 30, 550 -> 100, slope 30, progress 124, hitting 1 +
// floor(flight / 30) ticks on, read against the prayer up that tick. The ladder's rows [every, orbs, flight]: 3 / 6 /
// 120, 2 / 8 / 120, 2 / 8 / 90 (melee too), 1 / 12 / 60, 1 / 10 / 60 (melee too), 1 / 10 / 30 (melee too). A volley
// ends in the roar (10282) at the last orb + max(2, every), its debris field on that tick (a tick earlier with 10280 on
// the 1-tick rows): a rock that stays on the player's tile (2477-2480, delay 50, landing 7 ticks on as rubble 47590,
// 20-25 on him if he is still there), 11-30 that break about the floor (2475 / 2476, delay 20 / 50 / 80, landing 6 / 7
// / 8 ticks on), a chip of 4-7 the tick after; the next volley 5 ticks after the roar. Stages, one per showing:
// - a volley and its roar;
// - the stun and the lightning: he casts Shadow Barrage (10092, 383 on it) mid-volley; 2 ticks on it is stunned (10280,
//   the volley stops; 2379 on it a tick later, delay 30) for 15 ticks. He runs round past 90 degrees and his shot there
//   hits its weak spot (W: 10282); 10285 at W+3; the beam (10286, 2493 on it, 2503 on its tiles 2 cycles a tile out)
//   from W+7 for 35 ticks, one of 20 directions 18 degrees apart, from 2 behind the tile he stood on at W+5, turning
//   one a tick clockwise; sparks (2506, 5-10 every 4 ticks from W+10 onto the ring 6-7 tiles out, start 20 / 40 / 60,
//   end 120 / 150 / 180, the mark 1446, 2504 as they land); 10287 at W+42, the next volley at W+48. He steps over the
//   beam behind it and out of the sparks;
// - the stun and the smoke: from W, 10288 at W+3, ten debris (2472, cycles 0 -> 60, 600 -> 100) at his tile W+4..W+13,
//   each landing 2 ticks on as rubble (2473); he walks a row through them a tile a tick. 10290 + 2494 at W+13, the
//   blast (10287 + 2505, 2498 on every open floor tile, 3 cycles a tile out) at W+16, which misses him behind rubble on
//   the line from its middle; the next volley at W+24;
// - the enrage: orbs every 2 ticks (flight 120, magic and ranged), a fall every 10 ticks, and the abyssal pathfinder
//   (12220, 3 x 3) walking a tile a tick clockwise round the pool's corners; he stays in its aura (the ring a tile
//   round its 3 x 3), where his prayer works.
// Left out: the awakened fight (its tornado, a + of rubble; the card's boss is the post-quest one, level 798) and the
// bite (he shoots from out of its reach). He fights it with a bow (the pool keeps melee off it).
//
// Scene tiles: its room seen from the west (the player's start side): x = 6372 - map y, y = 2077 - map x. Its 7 x 7 is
// x -3..3, y -7..-1, its middle (0, -4); the pool round it is blocked; the floor reaches x -9..8, y -13..5.

import { attackTicks, dodgePath } from '../dodge.js';

const L = {
	seq: { orbStart: 10278, orbLoop: 10279, orbEnd: 10280, orbSingle: 10281, roar: 10282, beamStart: 10285, beamLoop: 10286, specialEnd: 10287, spitStart: 10288, spitLoop: 10289, explode: 10290 },
	orb: {
		magic: { proj: 2489, slow: 2486, fast: 2483, max: 32 },
		missiles: { proj: 2487, slow: 2484, fast: 2481, max: 24 },
		melee: { proj: 2488, slow: 2485, fast: 2482, max: 50 },
	},
	flight: { delay: 30, startHeight: 550, endHeight: 100, slope: 30, progress: 124 },
	// [every, orbs, flight, melee too]; the 20-cycle row is left out (its orb count is unrecorded).
	volleys: [
		[3, 6, 120, false],
		[2, 8, 120, false],
		[2, 8, 90, true],
		[1, 12, 60, false],
		[1, 10, 60, true],
		[1, 10, 30, true],
	],
	nextVolley: 5,
	field: { stay: [2477, 2478, 2479, 2480], breaks: [2475, 2476], delays: [20, 50, 80], stayDelay: 50, stayLand: 7, rocks: [11, 30], chip: [4, 7] },
	rubble: 47590,
	barrage: { seq: 10092, impact: 383, land: 2, stunAt: 2, stunSpot: 2379, stunTicks: 15 },
	lightning: { start: 3, beam: 7, beamTicks: 35, end: 42, next: 48, spot: 2493, tile: 2503, dirs: 20, behind: 2, reach: 11 },
	spark: { proj: 2506, mark: 1446, land: 2504, first: 10, every: 4, n: [5, 10], starts: [20, 40, 60], ends: [120, 150, 180], startHeight: 800, slope: 3, progress: 200 },
	smoke: { start: 3, throwFrom: 4, throws: 10, explode: 13, blast: 16, next: 24, proj: 2472, land: 2473, explodeSpot: 2494, endSpot: 2505, blastTile: 2498 },
	thrown: { cycles: 60, startHeight: 600, endHeight: 100, slope: 40, progress: 80 },
	enrage: { every: 2, flight: 120, fallEvery: 10, loop: 240, pathfinder: 12220, side: 12 },
};
// The pathfinder's 3 x 3 middles at the pool's corners, clockwise in the map: north-west, north-east, south-east,
// south-west (map SW tiles (2074, 6377), (2086, 6377), (2086, 6365), (2074, 6365)).
const CORNERS = [
	[-6, 2],
	[-6, -10],
	[6, -10],
	[6, 2],
];
const MID = [0, -4];

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
const key = u => `${u[0]},${u[1]}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const toMap = ([x, y]) => [2077 - y, 6372 - x];
// The pool (sim data.ts inPool): x 2077-2085 for y 6369-6375, x 2078-2084 on y 6368 and 6376.
const inPool = u => {
	const [mx, my] = toMap(u);
	if (my >= 6369 && my <= 6375) return mx >= 2077 && mx <= 2085;
	if (my === 6368 || my === 6376) return mx >= 2078 && mx <= 2084;
	return false;
};
// The tiles the player uses (tools/test-recap-fights.mjs): the floor round the pool.
export const leviathanArea = { x0: -9, x1: 8, y0: -13, y1: 5 };
const FLOOR = [];
for (let x = -9; x <= 8; x++) for (let y = -13; y <= 5; y++) if (!inPool([x, y])) FLOOR.push([x, y]);
const ON_FLOOR = new Set(FLOOR.map(key));
// Tiles walked from a to b over the floor (round the pool).
const walk = (a, b) => {
	const seen = new Map([[key(a), 0]]);
	for (let front = [a]; front.length; ) {
		const next = [];
		for (const u of front)
			for (let dx = -1; dx <= 1; dx++)
				for (let dy = -1; dy <= 1; dy++) {
					const v = [u[0] + dx, u[1] + dy];
					if (!ON_FLOOR.has(key(v)) || seen.has(key(v))) continue;
					seen.set(key(v), seen.get(key(u)) + 1);
					if (key(v) === key(b)) return seen.get(key(v));
					next.push(v);
				}
		front = next;
	}
	return key(a) === key(b) ? 0 : 99;
};
// Angle from its middle in the map, 0 = north, clockwise (sim angleOf).
const angleOf = u => {
	const [mx, my] = toMap(u);
	const a = (Math.atan2(mx - 2081, my - 6372) * 180) / Math.PI;
	return a < 0 ? a + 360 : a;
};
const wrapDir = k => ((k % L.lightning.dirs) + L.lightning.dirs) % L.lightning.dirs;
const dirOf = u => wrapDir(Math.round((angleOf(u) - 9) / 18));
// Floor tiles of beam direction k: within 11 of its middle and 9 degrees of its line (sim beamTiles).
const BEAMS = Array.from({ length: L.lightning.dirs }, (_, k) =>
	FLOOR.filter(u => {
		const d = cheb(u, MID);
		if (d === 0 || d > L.lightning.reach) return false;
		let a = Math.abs(angleOf(u) - (9 + 18 * k));
		if (a > 180) a = 360 - a;
		return a <= 9;
	}),
);
// Map-tile Bresenham from its middle to u, ends left out (sim lineTiles): rubble there hides him from the blast.
const lineTo = u => {
	const [px, py] = toMap(u);
	let x = 2081;
	let y = 6372;
	const dx = Math.abs(px - x);
	const dy = -Math.abs(py - y);
	const sx = px > x ? 1 : -1;
	const sy = py > y ? 1 : -1;
	let err = dx + dy;
	const out = [];
	while (x !== px || y !== py) {
		const e2 = 2 * err;
		if (e2 >= dy) {
			err += dy;
			x += sx;
		}
		if (e2 <= dx) {
			err += dx;
			y += sy;
		}
		if (x !== px || y !== py) out.push([6372 - y, 2077 - x]);
	}
	return out;
};

export function leviathanFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const roll = r();
	const stage = roll < 0.3 ? 'volley' : roll < 0.55 ? 'lightning' : roll < 0.8 ? 'smoke' : 'enrage';
	let home = [int(r, -4, 4), int(r, 2, 4)];
	const fixed = new Map(); // tick -> the tile he ends it on
	const noShot = new Set(); // ticks he casts or makes the weak-spot shot (his other attacks keep clear)
	const hazards = new Map(); // tick -> tile keys that hurt whoever stood there at the end of the tick before
	const rubble = new Map(); // tile key -> tick it lands (solid from then to the loop's end)
	const prays = []; // [landing tick, prayer]
	const actors = [];
	let loop = 0;
	let pf = null;
	let special = 0;
	const hurt = (t, u) => {
		if (!hazards.has(t)) hazards.set(t, new Set());
		hazards.get(t).add(key(u));
	};

	// One orb at tick t, its prayer up as it lands (right 9 times in 10).
	const orb = (t, every, flight, melee, first, last) => {
		const style = pick(r, melee ? ['magic', 'missiles', 'melee'] : ['magic', 'missiles']);
		const ob = L.orb[style];
		const seq = every === 1 && !first ? L.seq.orbLoop : L.seq.orbStart;
		steps.push({ at: t, actor: 'boss', seq, spot: { id: seq === L.seq.orbStart ? ob.slow : ob.fast, height: 0 } });
		if (every > 1 && !last) steps.push({ at: t + 1, actor: 'boss', seq: L.seq.orbSingle });
		const cycles = L.flight.delay + flight;
		const land = t + 1 + Math.floor(flight / 30);
		steps.push({ at: t, actor: 'boss', projectile: { id: ob.proj, to: 'me', ticks: Math.ceil(cycles / 30), ...L.flight, cycles } });
		const right = r() < 0.9;
		prays.push([land, right ? style : style === 'magic' ? 'missiles' : 'magic']);
		steps.push({ at: land, actor: 'me', hit: { amount: right ? 0 : int(r, 1, Math.min(ob.max, K.HIT_CAP)) } });
	};
	// A volley of `row` from t0, its orbs up to `until`.
	const volley = (t0, row, until = Infinity) => {
		const [every, count, flight, melee] = L.volleys[row];
		for (let i = 0, t = t0; i < count && t < until; i++, t += every) orb(t, every, flight, melee, i === 0, i === count - 1);
	};
	// A debris field at tick f: the rock on `at` (his tile at the end of f - 1), the breaking ones, the chip.
	const fall = (f, at) => {
		const F = L.field;
		steps.push({ at: f, mapAnim: { id: pick(r, F.stay), at, height: 0, delay: F.stayDelay } });
		hurt(f + F.stayLand, at);
		rubble.set(key(at), f + F.stayLand);
		const free = FLOOR.filter(u => key(u) !== key(at) && !rubble.has(key(u)));
		for (const u of K.shuffled(free, r).slice(0, int(r, F.rocks[0], F.rocks[1]))) {
			const delay = pick(r, F.delays);
			steps.push({ at: f, mapAnim: { id: pick(r, F.breaks), at: u, height: 0, delay } });
			hurt(f + 6 + (delay - 20) / 30, u);
		}
		steps.push({ at: f + 1, actor: 'me', hit: { amount: int(r, F.chip[0], F.chip[1]) } });
	};
	// His Shadow Barrage at c stuns it; he runs round past 90 degrees and his shot there hits the weak spot.
	const stun = c => {
		const B = L.barrage;
		for (const k of [c - 1, c, c + 1]) fixed.set(k, home);
		for (const k of [c - 1, c, c + 1, c + 2]) noShot.add(k);
		steps.push({ at: c, actor: 'me', seq: B.seq });
		steps.push({ at: c + B.land, actor: 'boss', by: 'me', spot: { id: B.impact, height: 0 } });
		steps.push({ at: c + B.land, actor: 'boss', by: 'me', hit: { amount: int(r, 10, 30) } });
		steps.push({ at: c + B.stunAt, actor: 'boss', seq: L.seq.orbEnd });
		steps.push({ at: c + B.stunAt + 1, actor: 'boss', spot: { id: B.stunSpot, height: 0, delay: 30 } });
		// The nearest side tile round the far side of its middle from where he stood (sim: the weak spot rule).
		const hv = [home[0] - MID[0], home[1] - MID[1]];
		const round = FLOOR.filter(u => hv[0] * (u[0] - MID[0]) + hv[1] * (u[1] - MID[1]) < 0 && Math.abs(u[0]) >= 5 && Math.abs(u[0]) <= 6 && u[1] >= -7);
		round.sort((a, b) => walk(a, home) - walk(b, home) || r() - 0.5);
		const to = round[0];
		// Running round the pool's corner: two tiles a tick.
		const a = c + B.stunAt + Math.ceil(walk(home, to) / 2) + 1;
		for (let k = a - 1; k <= a + 1; k++) fixed.set(k, to);
		for (let k = a - p.speed + 1; k < a + p.speed; k++) noShot.add(k);
		K.attack(steps, r, p, a, a + 100);
		return { W: a + p.land, to, shot: a };
	};

	if (stage === 'volley') {
		// A volley, its roar and the next volley: the loop opens 2 ticks before the field, so the rubble that lands on
		// the tile he stood on stays from its landing to the loop's end.
		const row = int(r, 0, L.volleys.length - 1);
		const [every, count] = L.volleys[row];
		const roar = (count - 1) * every + Math.max(2, every);
		const field = every === 1 ? roar - 1 : roar;
		loop = roar + L.nextVolley;
		const s = field - 2;
		const w = t => (((t - s) % loop) + loop) % loop;
		const [, , flight, melee] = L.volleys[row];
		for (let i = 0; i < count; i++) orb(w(i * every), every, flight, melee, i === 0, i === count - 1);
		const spot = K.shuffled(FLOOR.filter(u => cheb(u, home) === 1 && u[1] >= 1), r)[0];
		fixed.set(1, spot);
		if (every === 1) steps.push({ at: 2, actor: 'boss', seq: L.seq.orbEnd });
		fall(2, spot);
		steps.push({ at: w(roar), actor: 'boss', seq: L.seq.roar });
	} else if (stage === 'lightning' || stage === 'smoke') {
		// The volley the special left off with (rows 1-3 after a special), his Barrage a few orbs in, the special, and
		// the next volley from the loop's start.
		const row = int(r, 1, 3);
		const [every] = L.volleys[row];
		const c = every * int(r, 2, 4) + int(r, 0, every - 1);
		const st = stun(c);
		volley(0, row, c + L.barrage.stunAt);
		const W = st.W;
		special = c;
		steps.push({ at: W, actor: 'boss', seq: L.seq.roar });
		if (stage === 'lightning') {
			const G = L.lightning;
			loop = W + G.next;
			for (let k = st.shot + 2; k <= W + 5; k++) fixed.set(k, st.to);
			steps.push({ at: W + G.start, actor: 'boss', seq: L.seq.beamStart });
			const d0 = dirOf(st.to) - G.behind;
			for (let t = W + G.beam; t < W + G.beam + G.beamTicks; t++) {
				const tiles = BEAMS[wrapDir(d0 + t - (W + G.beam))];
				steps.push({ at: t, actor: 'boss', seq: L.seq.beamLoop, spot: { id: G.spot, height: 0 } });
				for (const u of tiles) {
					steps.push({ at: t, mapAnim: { id: G.tile, at: u, height: 0, delay: 2 * cheb(u, MID) } });
					hurt(t, u);
				}
			}
			const S = L.spark;
			const ring = FLOOR.filter(u => cheb(u, MID) >= 6 && cheb(u, MID) <= 7);
			for (let k = S.first; k < G.end; k += S.every)
				for (const u of K.shuffled(ring, r).slice(0, int(r, S.n[0], S.n[1]))) {
					const j = int(r, 0, S.starts.length - 1);
					const land = W + k + S.ends[j] / 30;
					steps.push({
						at: W + k,
						actor: 'boss',
						projectile: { id: S.proj, to: u, ticks: S.ends[j] / 30, delay: S.starts[j], cycles: S.ends[j], startHeight: S.startHeight, endHeight: 0, slope: S.slope, progress: S.progress },
					});
					steps.push({ at: W + k, mapAnim: { id: S.mark, at: u, height: 0, delay: (S.starts[j] * 3) / 2 } });
					steps.push({ at: land, mapAnim: { id: S.land, at: u, height: 0 } });
					hurt(land, u);
				}
			steps.push({ at: W + G.end, actor: 'boss', seq: L.seq.specialEnd });
		} else {
			// He walks a row a tile a tick through the ten throws (each lands on the tile he left 2 ticks before), then
			// stands behind one of their rubble tiles as it blasts.
			const M = L.smoke;
			loop = W + M.next;
			steps.push({ at: W + M.start, actor: 'boss', seq: L.seq.spitStart });
			const row2 = home[1] === 2 ? 1 : int(r, 1, 2);
			const dir = st.to[0] > 0 ? -1 : 1;
			const x0 = dir > 0 ? int(r, -8, -6) : int(r, 4, 7);
			const trail = Array.from({ length: M.throws }, (_, i) => [x0 + dir * i, row2]);
			for (let i = 0; i < M.throws; i++) {
				const t = W + M.throwFrom + i;
				fixed.set(t - 1, trail[i]);
				if (i < M.throws - 1) steps.push({ at: t, actor: 'boss', seq: L.seq.spitLoop });
				steps.push({ at: t, actor: 'boss', projectile: { id: M.proj, to: trail[i], ticks: 2, delay: 0, ...L.thrown } });
				steps.push({ at: t + 2, mapAnim: { id: M.land, at: trail[i], height: 0 } });
				hurt(t + 2, trail[i]);
				rubble.set(key(trail[i]), t + 2);
			}
			steps.push({ at: W + M.explode, actor: 'boss', seq: L.seq.explode, spot: { id: M.explodeSpot, height: 0 } });
			steps.push({ at: W + M.blast, actor: 'boss', seq: L.seq.specialEnd, spot: { id: M.endSpot, height: 0 } });
			for (const u of FLOOR) {
				if (rubble.has(key(u)) || lineTo(u).some(q => rubble.has(key(q)))) continue;
				steps.push({ at: W + M.blast, mapAnim: { id: M.blastTile, at: u, height: 0, delay: 3 * cheb(u, MID) } });
				hurt(W + M.blast, u);
			}
		}
	} else {
		// The enrage with its pathfinder out: five rounds of the pool (48 ticks each; 240 is a whole number of its
		// 2-tick orbs and 10-tick falls). He keeps to the ring a tile round its 3 x 3.
		const E = L.enrage;
		loop = E.loop;
		const c0 = int(r, 0, 3);
		pf = [];
		let at = [...CORNERS[c0]];
		for (let t = 0; t < loop; t++) {
			const next = CORNERS[(c0 + Math.floor(t / E.side) + 1) % 4];
			if (t % E.side === 0) steps.push({ at: t, actor: 'pathfinder', move: { to: next, click: false } });
			at = [at[0] + Math.sign(next[0] - at[0]), at[1] + Math.sign(next[1] - at[1])];
			pf.push(at);
		}
		actors.push({ id: 'pathfinder', npc: E.pathfinder, at: CORNERS[c0], fit: false });
		const ringOf = c => FLOOR.filter(u => cheb(u, c) === 2);
		// Home: the ring tile nearest the viewer.
		home = ringOf(CORNERS[c0]).sort((a, b) => b[1] - a[1] || Math.abs(a[0]) - Math.abs(b[0]))[0];
		for (let t = int(r, 0, 1); t < loop; t += E.every) orb(t, E.every, E.flight, false, false, false);
		// Each fall's rock on the ring tile he holds as it comes (one not yet under rubble).
		for (let f = int(r, 1, E.fallEvery); f + L.field.stayLand + 2 < loop; f += E.fallEvery) {
			const free = ringOf(pf[f - 1]).filter(u => !rubble.has(key(u)) && key(u) !== key(home));
			const tile = pick(r, free);
			fixed.set(f - 1, tile);
			fall(f, tile);
		}
	}

	// Rubble: a solid loc from its landing to the loop's end.
	const locs = [...rubble].map(([k, land], i) => {
		const at = k.split(',').map(Number);
		steps.push({ at: land, show: [`rubble${i}`] });
		return { id: `rubble${i}`, loc: L.rubble, at, rotation: int(r, 0, 3), hidden: true, fit: false };
	});
	const danger = (t, u) => {
		if (hazards.get(t)?.has(key(u))) return true;
		const land = rubble.get(key(u));
		return land !== undefined && t > land;
	};
	const idle = (t, u) => {
		const f = fixed.get(t);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		let c = 0.15 * cheb(u, home) + (u[1] < 1 ? 1 : 0);
		if (pf) {
			const d = cheb(u, pf[t]);
			// Under its 3 x 3 (players walk through npcs) only when rubble walls off the ring.
			c += d <= 1 ? 300 : d === 2 ? 0 : 400;
		}
		return c;
	};
	const plan = dodgePath({ loop, home, tiles: FLOOR, danger, idle });
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 18, K.HIT_CAP) } });

	// His prayer: each orb's as it lands; the one up as the loop opens is the last before its end.
	const ups = prays.map(([t, s]) => [t % loop, s]).sort((a, b) => a[0] - b[0]);
	const opening = ups.length ? ups[ups.length - 1][1] : 'missiles';
	let up = opening;
	for (const [t, s] of ups) {
		if (s !== up) steps.push({ at: t, actor: 'me', overhead: s });
		up = s;
	}

	// His shots between his steps.
	const can = t => !noShot.has(t) && !noShot.has(t + 1) && ON_FLOOR.has(key(plan.path[t]));
	for (const a of attackTicks({ path: plan.path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	for (const s of steps) if (s.at >= loop) s.at %= loop;
	// The card opens on a random stretch, a special's start in view.
	// The enrage's opens as the pathfinder starts along the near side (behind the pool it is out of view).
	const near = pf ? [...Array(loop).keys()].filter(t => t % L.enrage.side === 0 && pf[t + L.enrage.side - 1]?.[0] === CORNERS[0][0] && pf[t][1] === 2) : [];
	const open = special
		? int(r, Math.max(0, special - 4), special + 10)
		: near.length
			? pick(r, near.filter(t => t + 14 < loop)) + int(r, 0, 2)
			: int(r, 0, Math.max(0, loop - 14));
	return { loop, start: home, overhead: opening, actors, locs, sceneStart: open % loop };
}
