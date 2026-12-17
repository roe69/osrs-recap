// Tumeken's Warden on the recap's boss cards (the Wardens' last room): a random stage of it each showing, on the game's
// clock (sim wardens/data.ts, fight.ts, docs/bosses/wardens.md; numbers there are from the ToA recordings).
//
// Slams: the warden raises the floor on one side every 7 ticks, west safe (9674), east safe (9676), centre safe
// (9678), always in that order; every floor tile but the safe side ripples (2220-2223) out from (3936, 5157), 90 cycles
// plus 6 for each tile out or up. Skulls: at a hitpoints threshold she charges (9682, her charging form 11764), a
// bomb (2226, 30 to 120 cycles, shadow 1447) flies to each siphon's tile from 2 ticks on and the four siphons (11772)
// rise there 6 ticks after the charge, each beamed (2227) every 2 ticks; one melee hit turns a siphon red (11773) the
// tick after its splat (the last one never turns): after the last splat they go, the bombs fly back, she staggers
// (9680, back to 11762, 2156 at her middle) a tick later and takes about 5% of her hitpoints the tick after; the next
// slam 9 ticks after the stagger, west first. Her phantoms (from the second and third waves): Zebak's (11774) throws
// a rock (9626; 2176 magic / 2178 ranged) that splits (2185 / 2186) 4 ticks on and hits the player 4 ticks after
// that (2181 / 2187), read against his prayer the tick before; Ba-Ba's (11775) drops a boulder (9743, 2250) on the
// tile he stood on, landing 6 ticks on. Every 8 ticks each, 5 once she is enraged. Enraged (under 5%) she twitches
// (9685) every 2 ticks, red lightning falls in bursts of three shadow ticks every 6 (1446, the strike 2197 on the same
// tiles 3 ticks later) and the floor falls away a row at a time from the back (shape-22 locs 45726-45736). Slams,
// boulders and lightning are typeless: the player steps off them; he prays only against Zebak's rocks.
//
// Scene tiles: x = 3936 - map x (the room's players' side faces the viewer), y = map y - 5157; her 5 x 5 is x -2..2,
// y -5..-1; the floor is rows y 0..8, x within min(10, 4 + y) of 0.

import { attackTicks, dodgePath } from '../dodge.js';

const W = {
	slam: { west: 9674, east: 9676, centre: 9678 },
	order: ['west', 'east', 'centre'],
	spots: [2220, 2221, 2222, 2223],
	every: 7,
	first: 2,
	form: { warden: 11762, charging: 11764 },
	charge: 9682,
	stagger: 9680,
	enragedIdle: 9685,
	siphon: { blue: 11772, red: 11773, tiles: [[3, 5], [0, 3], [0, 7], [-3, 5]], at: 6, bombAt: 2 },
	bomb: { proj: 2226, from: [0, -1], delay: 30, cycles: 120, sh: 350, eh: 80, slope: 20, back: 58, shadow: 1447 },
	beam: { proj: 2227, delay: 0, cycles: 90, sh: 400, eh: 20, slope: 0, every: 2 },
	staggerSpot: { id: 2156, height: 250, delay: 21 },
	nextSlam: 9,
	zebak: {
		npc: 11774,
		at: [-9, -2],
		seq: 9626,
		rockFrom: [-7, -1],
		split: [-5, 2],
		rock: { magic: 2176, ranged: 2178, delay: 30, cycles: 120, sh: 200, eh: 700, slope: 30 },
		splitSpot: { magic: 2186, ranged: 2185 },
		opened: { magic: 2181, ranged: 2187, delay: 0, cycles: 90, sh: 700, eh: 90, slope: 127 },
		splitAt: 4,
		hitAt: 8,
		switch: 15 / 68,
	},
	baba: { npc: 11775, at: [9, -2], seq: 9743, boulder: 2250, land: 6 },
	phantom: { calm: 8, enraged: 5 },
	lightning: { shadow: 1446, strike: 2197, every: 6, ticks: 3, delay: 3, bolts: [12, 10, 8] },
	collapse: { back: 45730, backWest: 45731, backEast: 45732, inner: [45726, 45728], innerEnd: 45736 },
};

// The tiles he may use: the whole floor (tools/test-recap-fights.mjs bounds the card by it).
export const WARDENS_AREA = { x0: -10, x1: 10, y0: 0, y1: 8 };

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const pick = (xs, r) => xs[Math.floor(r() * xs.length)];
const shot = (id, to, ticks, f, from) => ({
	id,
	to,
	ticks,
	...(from ? { from } : {}),
	delay: f.delay,
	cycles: f.cycles,
	startHeight: f.sh,
	endHeight: f.eh,
	slope: f.slope,
	progress: 0,
});
// The floor's tiles, without the rows that fell (counted from the back).
const floorTiles = (fallen = 0) => {
	const out = [];
	for (let y = 0; y <= 8 - fallen; y++) for (let x = -Math.min(10, 4 + y); x <= Math.min(10, 4 + y); x++) out.push([x, y]);
	return out;
};
// A slam: the seq and the ripple over every floor tile but the safe side (scene x > 0 is map west).
const slam = (steps, r, safe, at) => {
	steps.push({ at, actor: 'boss', seq: W.slam[safe] });
	for (let y = 0; y <= 8; y++) {
		const half = Math.min(10, 4 + y);
		for (let dx = -half; dx <= half; dx++) {
			if (safe === 'west' ? dx < 0 : safe === 'east' ? dx > 0 : dx === 0) continue;
			steps.push({ at, mapAnim: { id: pick(W.spots, r), at: [-dx, y], height: 0, delay: 90 + 6 * Math.max(Math.abs(dx), y) } });
		}
	}
};
// The phantoms beside her and their attacks every `every` ticks: Zebak's rocks against his prayer, Ba-Ba's boulders
// at his tile. `tileAt(t)` = his tile at the end of tick t - 1. Returns the prayer switches and the boulder tiles.
const phantoms = (steps, r, loop, every, tileAt, { zebakFrom, babaFrom }) => {
	const Z = W.zebak;
	const actors = [
		{ id: 'zebak', npc: Z.npc, at: Z.at, fit: false, face: 'me' },
		{ id: 'baba', npc: W.baba.npc, at: W.baba.at, fit: false, face: 'me' },
	];
	const prayer = [];
	let style = r() < 0.5 ? 'magic' : 'ranged';
	// The tick the last rock was read: the next switch waits for it.
	let read = -1;
	for (let a = zebakFrom; a + Z.hitAt < loop; a += every) {
		if (r() < Z.switch) style = style === 'magic' ? 'ranged' : 'magic';
		steps.push({ at: a, actor: 'zebak', seq: Z.seq });
		steps.push({ at: a, projectile: shot(Z.rock[style], Z.split, 4, Z.rock, Z.rockFrom) });
		steps.push({ at: a + Z.splitAt, mapAnim: { id: Z.splitSpot[style], at: Z.split, height: 0 } });
		steps.push({ at: a + Z.splitAt, projectile: shot(Z.opened[style], 'me', 3, Z.opened, Z.split) });
		// He prays the rock's style once he sees it and the rock before it was read, before it is read the tick before the hit.
		prayer.push([int(r, Math.max(a + 2, read + 1), a + 6), style === 'magic' ? 'magic' : 'missiles']);
		read = a + Z.hitAt - 1;
		steps.push({ at: a + Z.hitAt, actor: 'me', hit: { amount: 0 } });
	}
	const boulders = [];
	for (let a = babaFrom; a + W.baba.land < loop; a += every) {
		const tile = tileAt(a);
		steps.push({ at: a, actor: 'baba', seq: W.baba.seq });
		steps.push({ at: a, mapAnim: { id: W.baba.boulder, at: tile, height: 20, delay: 20 } });
		boulders.push({ tile, land: a + W.baba.land });
	}
	return { actors, prayer, boulders };
};

// ---- the slams, with the phantoms ----
const slamStage = (steps, r, o, K) => {
	const p = K.profileOf(o);
	const row = o.style === 'melee' ? 0 : 2;
	const tile = { west: [1, row], east: [-1, row], centre: [0, row] };
	const slams = 6;
	const loop = W.every * slams;
	// The cycle opens at a random point of west / east / centre (the game's order kept); six slams are two cycles.
	const k0 = int(r, 0, 2);
	const start = tile[W.order[(k0 + 2) % 3]];
	const path = [];
	let cur = start;
	const moves = [];
	for (let k = 0; k < slams; k++) {
		const safe = W.order[(k0 + k) % 3];
		const at = W.first + k * W.every;
		slam(steps, r, safe, at);
		// He steps over on the tick after the slam starts (the first ripple reaches the front row 3 ticks in).
		if (cur[0] !== tile[safe][0]) {
			moves.push({ at: at + 1, to: tile[safe] });
			steps.push({ at: at + 1, actor: 'me', move: { to: tile[safe], click: false } });
		}
		cur = tile[safe];
	}
	for (let t = 0; t < loop; t++) {
		const m = [...moves].reverse().find(x => x.at <= t);
		path.push(m ? m.to : start);
	}
	const tileAt = t => (t <= 0 ? start : path[Math.min(t - 1, loop - 1)]);
	const ph = phantoms(steps, r, loop, W.phantom.calm, tileAt, { zebakFrom: int(r, 0, 7), babaFrom: int(r, 0, 7) });
	// A boulder on his tile: a hit (he holds the safe tile through the slams).
	for (const b of ph.boulders) if (key(tileAt(b.land)) === key(b.tile)) steps.push({ at: b.land, actor: 'me', hit: { amount: int(r, 5, K.HIT_CAP) } });
	// His attacks 4 ticks into each slam, clear of his steps.
	for (let k = 0; k < slams; k++) K.attack(steps, r, p, W.first + k * W.every + 4, loop);
	return { loop, start, prayer: ph.prayer, actors: ph.actors };
};

// ---- a skull wave: he runs round the siphons and turns each with one melee hit ----
const skullStage = (steps, r, o, K) => {
	const p = K.profileOf(o);
	const tile = { west: [1, 0], east: [-1, 0], centre: [0, 0] };
	const before = int(r, 1, 3);
	const S = W.siphon;
	const B = W.bomb;
	// Slams from west (the rotation restarts there after a wave), then the charge a slot early.
	const start = tile.centre;
	let cur = start;
	const moves = [];
	for (let k = 0; k < before; k++) {
		const safe = W.order[k % 3];
		const at = W.first + k * W.every;
		slam(steps, r, safe, at);
		if (cur[0] !== tile[safe][0]) {
			moves.push({ at: at + 1, to: tile[safe] });
			cur = tile[safe];
		}
		K.attack(steps, r, p, at + 4, 9999);
	}
	const C = W.first + before * W.every - 1;
	steps.push({ at: C, actor: 'boss', seq: W.charge });
	steps.push({ at: C, actor: 'boss', form: W.form.charging });
	const up = C + S.at;
	for (const u of S.tiles) {
		steps.push({ at: C + S.bombAt, projectile: shot(B.proj, u, 4, B, B.from) });
		steps.push({ at: C + S.bombAt, mapAnim: { id: B.shadow, at: u, height: 0 } });
	}
	// The run: nearest siphon first, to the side of it nearest him, a swing the tick after he arrives.
	const left = S.tiles.map((u, i) => ({ u, i }));
	let t = Math.max(up, (moves.length ? moves[moves.length - 1].at : 0) + 2);
	const hits = [];
	let lastSwing = -99;
	while (left.length) {
		left.sort((a, b) => cheb(a.u, cur) - cheb(b.u, cur));
		const s = left.shift();
		const sides = [
			[s.u[0] + 1, s.u[1]],
			[s.u[0] - 1, s.u[1]],
			[s.u[0], s.u[1] + 1],
			[s.u[0], s.u[1] - 1],
		].filter(v => v[1] >= 0 && Math.abs(v[0]) <= Math.min(10, 4 + v[1]) && !S.tiles.some(w => key(w) === key(v)));
		const to = sides.reduce((a, b) => (cheb(b, cur) < cheb(a, cur) ? b : a));
		const d = cheb(to, cur);
		if (d) {
			moves.push({ at: t, to, run: d > 1 });
			t += Math.ceil(d / 2);
		}
		cur = to;
		const swing = Math.max(t, lastSwing + p.speed);
		lastSwing = swing;
		steps.push({ at: swing, actor: 'me', face: `siphon${s.i}` });
		K.attack(steps, r, { ...p, sweep: false }, swing, 9999, { foe: `siphon${s.i}`, amount: 1 });
		hits.push({ i: s.i, at: swing + p.land });
		t = swing + 2;
	}
	const H = Math.max(...hits.map(h => h.at));
	const actors = [];
	for (const h of hits) {
		const blue = `siphon${h.i}`;
		const red = `red${h.i}`;
		actors.push({ id: blue, npc: S.blue, at: S.tiles[h.i], hidden: true, fit: false, face: 'boss' });
		steps.push({ at: up, show: [blue] });
		if (h.at < H) {
			actors.push({ id: red, npc: S.red, at: S.tiles[h.i], hidden: true, fit: false, face: 'boss' });
			steps.push({ at: h.at + 1, hide: [blue], show: [red] });
			steps.push({ at: H + 1, hide: [red] });
		} else steps.push({ at: H + 1, hide: [blue] });
		// Her beam on it every 2 ticks while it stands.
		for (let b = up + 2; b <= H; b += W.beam.every) steps.push({ at: b, actor: 'boss', projectile: shot(W.beam.proj, h.at < H && b > h.at ? red : blue, 3, W.beam) });
		steps.push({ at: H + 1, projectile: shot(B.proj, B.from, 2, { ...B, delay: 0, cycles: B.back }, S.tiles[h.i]) });
	}
	steps.push({ at: H + 2, actor: 'boss', seq: W.stagger });
	steps.push({ at: H + 2, actor: 'boss', form: W.form.warden });
	steps.push({ at: H + 2, mapAnim: { id: W.staggerSpot.id, at: B.from, height: W.staggerSpot.height, delay: W.staggerSpot.delay } });
	steps.push({ at: H + 3, actor: 'boss', hit: { amount: int(r, 120, 150) } });
	// Back to the centre column before the next slam, which comes 9 ticks after the stagger: the loop's first slot.
	const back = Math.max(H + 2, t);
	moves.push({ at: back, to: start, run: cheb(cur, start) > 1 });
	const loop = H + 2 + W.nextSlam - W.first;
	for (const m of moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	return { loop, start, prayer: [], actors };
};

// ---- enraged: lightning, the fallen rows, the phantoms faster ----
const enragedStage = (steps, r, o, K) => {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const fallen = int(r, 1, 2);
	const tiles = floorTiles(fallen);
	const loop = 30;
	for (let t = int(r, 0, 1); t < loop; t += 2) steps.push({ at: t, actor: 'boss', seq: W.enragedIdle });
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 1, 3)];
	// The bursts: 3 shadow ticks every 6, the strike on the same tiles 3 ticks later; one bolt now and then on his tile.
	const L = W.lightning;
	const bursts = [];
	const first = int(r, 0, L.every - 1);
	for (let b = first; b < loop; b += L.every) for (let i = 0; i < L.ticks; i++) bursts.push({ at: b + i, n: L.bolts[i], first: i === 0 });
	const strikes = [];
	const boulders = [];
	const danger = (t, u) => strikes.some(s => s.at === t && s.tiles.has(key(u))) || boulders.some(b => b.land === t && key(b.tile) === key(u));
	const idle = (t, u) => (melee ? (u[1] === 0 && Math.abs(u[0]) <= 2 ? 0 : 0.6) : 0) + 0.05 * cheb(u, home);
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	for (const bu of bursts) {
		const me = plan.path[Math.max(0, bu.at - 1)] || home;
		const set = new Set();
		if (bu.first && r() < 61 / 246) set.add(key(me));
		while (set.size < bu.n) set.add(key(pick(tiles, r)));
		// Wrapped strikes land early next loop: the shadow and the strike both play.
		strikes.push({ at: (bu.at + L.delay) % loop, shadow: bu.at, tiles: set });
	}
	const tileAt0 = t => (t <= 0 ? home : plan.path[Math.min(t - 1, loop - 1)]);
	const ph = phantoms(steps, r, loop, W.phantom.enraged, tileAt0, { zebakFrom: int(r, 0, 4), babaFrom: int(r, 0, 4) });
	boulders.push(...ph.boulders);
	plan = dodgePath({ loop, home, tiles, danger, idle });
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 8, K.HIT_CAP) } });
	for (const s of strikes)
		for (const k of s.tiles) {
			const at = k.split(',').map(Number);
			steps.push({ at: s.shadow, mapAnim: { id: L.shadow, at, height: 0 } });
			steps.push({ at: s.at, mapAnim: { id: L.strike, at, height: 0 } });
		}
	// The fallen rows: the back row's own locs, then the inner ones (map rotations turned with the room).
	const locs = [];
	const C = W.collapse;
	for (let row = 0; row < fallen; row++) {
		const y = 8 - row;
		const h = Math.min(10, 4 + y);
		for (let x = -h; x <= h; x++) {
			const mapDx = -x;
			const l =
				row === 0
					? mapDx === -h
						? { loc: C.backWest, rotation: 1 }
						: mapDx === h
							? { loc: C.backEast, rotation: 1 }
							: { loc: C.back, rotation: 1 }
					: Math.abs(mapDx) === h
						? { loc: C.innerEnd, rotation: mapDx < 0 ? 3 : 1 }
						: (mapDx + row) % 2 === 0
							? { loc: C.inner[0], rotation: 3 }
							: { loc: C.inner[1], rotation: 0 };
			locs.push({ id: `fall${row}_${x + 10}`, loc: l.loc, at: [x, y], rotation: (l.rotation + 2) & 3, shape: 22, fit: false });
		}
	}
	const can = (t, u) => (melee ? u[1] === 0 && Math.abs(u[0]) <= 2 : true);
	for (const a of attackTicks({ path: plan.path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	return { loop, start: home, prayer: ph.prayer, actors: ph.actors, locs };
};

export function wardensFight(steps, r, o, slot, K) {
	const roll = r();
	const f =
		roll < 0.4
			? slamStage(steps, r, o, K)
			: roll < 0.65 && o.style === 'melee'
				? skullStage(steps, r, o, K)
				: roll < 0.65
					? slamStage(steps, r, o, K)
					: enragedStage(steps, r, o, K);
	f.prayer.sort((a, b) => a[0] - b[0]);
	const kept = f.prayer.filter(([at]) => at < f.loop);
	for (const [at, s] of kept) steps.push({ at, actor: 'me', overhead: s });
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= f.loop) steps.splice(i, 1);
	return {
		loop: f.loop,
		start: f.start,
		...(kept.length ? { overhead: kept[kept.length - 1][1] } : {}),
		actors: f.actors,
		...(f.locs ? { locs: f.locs } : {}),
		sceneStart: int(r, 0, Math.max(0, f.loop - 14)),
	};
}
