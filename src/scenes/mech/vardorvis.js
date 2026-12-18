// Vardorvis on the recap's boss cards: a random stage of his (normal mode) fight each showing, on the game's clock
// (sim vardorvis/data.ts, fight.ts, docs/bosses/vardorvis.md; numbers there are from recordings).
//
// He swings every 5 ticks (10340), the splat a tick on, 0 to a quarter of his max through Protect from Melee. Axe
// sets every 13 ticks (8 once enraged, below a third): on each tile of a set a tendril (12225) rises (10364), throws
// a tick on (10365) and is replaced 3 ticks after the rise by its axe (12227), which flies 0, 2, 4, 6 and 7 tiles
// along its way on its first tick and the next four (corners diagonally, edges straight; recorded as exact moves of 30
// cycles a tick, a tile out already on the first), gone on the fifth; it hits
// whoever ended a tick in its 3 x 3 on the next tick (8-17 prayed), and the hit starts the bleed (3 at +6, +11, +16
// and 2 ticks after every tick he ran). One axe above 690 hitpoints, two (now and then three) to 350, three below.
// Below 570 a head (12226) may rise with a swing (one in three, one in two enraged, never two swings running) in the
// middle of the floor at least 2 tiles from the player and spits (2521, cycles 15 to 90, 124 -> 96, slope 8, 2552 on
// the player as it lands 3 ticks on): Protect from Missiles must be up then. Below two thirds an axe set may be his
// strangle instead, on his next swing slot (10342, held 10343, let go 10344; the swing still lands a tick on): the
// player is held (10166) from 2 ticks on until he escapes 2-3 ticks later; his next swing is 5 on if that was by +4
// (a plain swing) else 10, and the next axe set 3 ticks after the escape. He walks to a player out of reach, so the
// player keeps beside him, stepping a tile or two out for a tick only to let an axe pass (the wiki's axe skip; the
// step he would take after him then is not drawn), and is beside him again the tick before each swing. The darting
// spikes are not shown (he lands beside the player each dart and would not be back on his tile when the loop restarts).
//
// Seen from the north (where the fight starts). Map tiles as m = [1129 - map x, map y - 3419]: he is m x 0..1, rows
// -2..-1, his room m x -5..5, y -6..4; the tendrils and axes move in m. A scene stands a two-wide boss on its column 0
// alone, so a scene tile x is m x for x <= 0 and m x + 1 past him (x 1 is his west side, m x 2).

import { attackTicks, dodgePath } from '../dodge.js';

const V = {
	speed: 5,
	seq: { melee: 10340, strangle: 10342, held: 10343, free: 10344, tendrilRise: 10364, tendrilThrow: 10365, player: 10166 },
	npc: { tendril: 12225, head: 12226, axe: 12227 },
	launch: 3,
	axePath: [0, 2, 4, 6, 7],
	head: { proj: 2521, impact: 2552, impactH: 124, delay: 15, cycles: 90, sh: 124, eh: 96, slope: 8, progress: 0, land: 3, life: 3 },
	axeHit: [8, 17],
	bleed: { amount: 3, base: [6, 11, 16], afterRun: 2, last: 16 },
	strangle: { open: 2, escape: [2, 3], nextSet: 3 },
};
// The tendrils' tiles (their 3 x 3's middle, map SW + 1) and the way each axe flies, in m.
const TENDRILS = [
	{ at: [5, 4], d: [-1, -1] },
	{ at: [0, 4], d: [0, -1] },
	{ at: [-5, 4], d: [1, -1] },
	{ at: [5, -1], d: [-1, 0] },
	{ at: [-5, -1], d: [1, 0] },
	{ at: [5, -6], d: [-1, 1] },
	{ at: [0, -6], d: [0, 1] },
	{ at: [-5, -6], d: [1, 1] },
];
// Stages of the fight by his hitpoints.
const STAGES = [
	{ hp: 700, axes: () => 1, heads: 0, strangle: false, every: 13 },
	{ hp: 600, axes: r => 2 + (r() < 4 / 27 ? 1 : 0), heads: 0, strangle: false, every: 13 },
	{ hp: 520, axes: r => 2 + (r() < 4 / 27 ? 1 : 0), heads: 1 / 3, strangle: false, every: 13 },
	{ hp: 400, axes: r => 2 + (r() < 4 / 27 ? 1 : 0), heads: 1 / 3, strangle: true, every: 13 },
	{ hp: 300, axes: () => 3, heads: 1 / 3, strangle: true, every: 13 },
	{ hp: 180, axes: () => 3, heads: 1 / 2, strangle: true, every: 8 },
];
// Beside him: in front, and both sides of his two rows.
const BESIDE = [
	[0, 0],
	[1, -1],
	[-1, -1],
	[1, -2],
	[-1, -2],
];
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const beside = u => BESIDE.some(b => same(b, u));
// Where he may stand: beside him, or a tile or two out for a tick to let an axe pass (the wiki's axe skip).
const TILES = [];
for (let y = -2; y <= 1; y++) for (let x = -2; x <= 2; x++) if (!(x === 0 && y < 0)) TILES.push([x, y]);
// A tick away from his side costs as much as a few steps: he leaves only to dodge and comes straight back.
const AWAY = 6;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
// Scene tile <-> m (above).
const toM = u => [u[0] >= 1 ? u[0] + 1 : u[0], u[1]];
const toScene = m => [m[0] >= 1 ? m[0] - 1 : m[0], m[1]];
// A run's middle tile (diagonal first, as the client walks it) must not be him (column 0, rows -2 and -1).
const pass = (a, b) => {
	const mid = [a[0] + Math.sign(b[0] - a[0]), a[1] + Math.sign(b[1] - a[1])];
	return cheb(a, b) < 2 || !(mid[0] === 0 && mid[1] >= -2 && mid[1] <= -1);
};

export function vardorvisFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const stage = STAGES[int(r, 0, STAGES.length - 1)];
	const every = stage.every;
	// His clock: axe sets from tick 0, swings every 5; a strangle in place of the set after the last one.
	const strangle = stage.strangle && r() < 0.6;
	let loop;
	let m0;
	let sets;
	let E = -1;
	let X = -1;
	if (!strangle) {
		loop = every * 5;
		m0 = int(r, 0, V.speed - 1);
		sets = [0, 1, 2, 3, 4].map(k => k * every);
	} else {
		const n = int(r, 3, 4);
		const esc = int(r, 2 + V.strangle.open, 3 + V.strangle.open);
		sets = Array.from({ length: n }, (_, k) => k * every);
		// The swing phase that brings the next set (escape + 3) round to tick 0 on a whole number of swings.
		m0 = (((-esc - V.strangle.nextSet) % 5) + 5) % 5;
		const due = sets[n - 1] + every;
		E = due + ((((m0 - due) % 5) + 5) % 5);
		X = E + esc;
		loop = X + V.strangle.nextSet;
	}
	const wrap = t => ((t % loop) + loop) % loop;
	const melees = [];
	for (let t = m0; t < loop; t += V.speed) {
		// A slow escape (after +4) skips the swing at +5.
		if (strangle && t === E + 5 && X > E + 4) continue;
		melees.push(t);
	}
	const plainAt = strangle && X === E + 4 ? E + 5 : -1;
	// The axes of each set: their tendrils, launch tick and tile each tick of the flight.
	const axes = [];
	for (const R of sets) {
		const pick = K.shuffled(TENDRILS.map((_, i) => i), r).slice(0, stage.axes(r));
		for (const i of pick) {
			const tdr = TENDRILS[i];
			const S = R + V.launch;
			const path = V.axePath.map(k => [tdr.at[0] + tdr.d[0] * (2 + k), tdr.at[1] + tdr.d[1] * (2 + k)]);
			axes.push({ R, S, i, path });
		}
	}
	// Now and then the player misjudges one axe (it may still miss him): what starts a bleed.
	const careless = r() < 0.35 ? axes[int(r, 0, axes.length - 1)] : null;
	const axeDanger = (a, t, u) => a.path.some((c, k) => t === wrap(a.S + k + 1) && cheb(c, toM(u)) <= 1);
	let hold = null;
	// Beside him at the end of the tick before each swing (he would walk to him, not swing).
	const swingSet = new Set(melees);
	const danger = (t, u) => {
		if (hold && t >= E + V.strangle.open && t <= X && !same(u, hold)) return true;
		if (swingSet.has(t) && !beside(u)) return true;
		return axes.some(a => a !== careless && axeDanger(a, t, u));
	};
	const home = [0, 0];
	const idle = (t, u) => (same(u, home) ? 0 : 1) + (beside(u) ? 0 : AWAY);
	let plan = dodgePath({ loop, home, tiles: TILES, danger, idle, pass });
	// Held where the strangle caught him (the end of the tick before it opens).
	if (strangle) {
		hold = plan.path[E + V.strangle.open - 1];
		plan = dodgePath({ loop, home, tiles: TILES, danger, idle, pass });
	}
	const at = t => plan.path[wrap(t)];
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	const ran = new Set(plan.moves.filter(m => m.run).map(m => m.at));

	const actors = TENDRILS.map((tdr, i) => ({ id: `tendril${i}`, npc: V.npc.tendril, at: toScene(tdr.at), hidden: true, fit: false }));
	for (const R of sets)
		for (const i of new Set(axes.filter(a => a.R === R).map(a => a.i))) {
			steps.push({ at: R, show: [`tendril${i}`] });
			steps.push({ at: R, actor: `tendril${i}`, seq: V.seq.tendrilRise });
			steps.push({ at: R + 1, actor: `tendril${i}`, seq: V.seq.tendrilThrow });
			steps.push({ at: R + V.launch, hide: [`tendril${i}`] });
		}
	let bleedFrom = -1;
	axes.forEach((a, n) => {
		const id = `axe${n}`;
		// As the game moves it: each tick an exact move in a straight line (a tile out already on the tick it appears),
		// spinning on its stand seq all the while. An exact move turns nobody, so a step while still hidden, the tick
		// before, turns it its way.
		const d = TENDRILS[a.i].d;
		const back = [a.path[0][0] - d[0], a.path[0][1] - d[1]];
		actors.push({ id, npc: V.npc.axe, at: toScene(back), hidden: true, fit: false });
		steps.push({ at: a.S - 1, actor: id, move: { to: toScene(a.path[0]), click: false } });
		steps.push({ at: a.S, show: [id] });
		steps.push({ at: a.S, actor: id, move: { to: toScene([a.path[0][0] + d[0], a.path[0][1] + d[1]]), exact: 30, click: false } });
		for (let k = 1; k < a.path.length; k++) steps.push({ at: a.S + k, actor: id, move: { to: toScene(a.path[k]), exact: 30, click: false } });
		steps.push({ at: wrap(a.S + a.path.length), hide: [id] });
		// One hit an axe, on the first tick he ended in its 3 x 3.
		const k = a.path.findIndex((c, j) => cheb(c, toM(at(a.S + j))) <= 1);
		if (k >= 0) {
			const t = wrap(a.S + k + 1);
			steps.push({ at: t, actor: 'me', hit: { amount: int(r, ...V.axeHit) } });
			if (bleedFrom < 0) bleedFrom = t;
		}
	});
	// The bleed: from the first axe hit of the loop, not restarted by a later one.
	if (bleedFrom >= 0) {
		const ticks = new Set(V.bleed.base.map(d => bleedFrom + d));
		for (let d = 0; d <= V.bleed.last - V.bleed.afterRun; d++) if (ran.has(wrap(bleedFrom + d))) ticks.add(bleedFrom + d + V.bleed.afterRun);
		for (const t of [...ticks].sort((a, b) => a - b)) if (t - bleedFrom <= V.bleed.last) steps.push({ at: wrap(t), actor: 'me', hit: { amount: V.bleed.amount } });
	}
	// His swings, the heads riding some of them, and the strangle.
	let lastHead = -99;
	let heads = 0;
	melees.forEach((t, j) => {
		const amount = int(r, 0, Math.floor((32 + Math.floor((11 * (700 - stage.hp)) / 700)) / 4));
		if (t === E) {
			steps.push({ at: t, actor: 'boss', seq: V.seq.strangle });
			steps.push({ at: t + 1, actor: 'boss', seq: V.seq.held });
			steps.push({ at: t + 1, actor: 'me', hit: { amount } });
			for (let h = E + V.strangle.open; h < X; h++) steps.push({ at: h, actor: 'me', seq: V.seq.player });
			steps.push({ at: X, actor: 'boss', seq: V.seq.free });
			return;
		}
		steps.push({ at: t, actor: 'boss', seq: V.seq.melee });
		steps.push({ at: wrap(t + 1), actor: 'me', hit: { amount } });
		// A head: not on the plain swing after a quick escape, never two swings running, landing inside the loop.
		// At most 5 a loop (the scene's actors are limited).
		if (!stage.heads || heads >= 5 || t === plainAt || j - lastHead < 2 || t + V.head.land + 2 >= loop || r() >= stage.heads) return;
		heads++;
		const me = at(t);
		const spots = [];
		for (let x = -2; x <= 2; x++)
			for (let y = -3; y <= 1; y++) {
				const u = [x, y];
				// Off him, 2 or more from the player, and on no tile he steps on while it is up.
				if (x === 0 && y >= -2 && y <= -1) continue;
				if (cheb(u, me) < 2 || [0, 1, 2, 3].some(d => same(at(t + d), u))) continue;
				spots.push(u);
			}
		if (!spots.length) return;
		const tile = spots[int(r, 0, spots.length - 1)];
		const id = `head${j}`;
		const h = V.head;
		lastHead = j;
		actors.push({ id, npc: V.npc.head, at: tile, hidden: true, fit: false, face: 'me' });
		steps.push({ at: t, show: [id] });
		steps.push({
			at: t,
			actor: id,
			projectile: { id: h.proj, to: 'me', ticks: Math.ceil(h.cycles / 30), delay: h.delay, cycles: h.cycles, startHeight: h.sh, endHeight: h.eh, slope: h.slope, progress: h.progress },
		});
		steps.push({ at: t + h.land, actor: 'me', spot: { id: h.impact, height: h.impactH } });
		steps.push({ at: t + h.life, hide: [id] });
		// Missiles up a tick after his swing lands, melee back before the next one does.
		steps.push({ at: t + 2, actor: 'me', overhead: 'missiles' });
		steps.push({ at: t + h.land + 1, actor: 'me', overhead: 'melee' });
	});
	// His own swings: standing beside him, not while held.
	const heldTicks = new Set();
	if (strangle) for (let h = E + V.strangle.open; h < X; h++) heldTicks.add(h);
	for (const a of attackTicks({ path: plan.path, moves: plan.moves, speed: p.speed, start: int(r, 0, p.speed - 1), skip: heldTicks, can: (t, u) => beside(u) })) K.attack(steps, r, p, a, loop);
	// The card opens a couple of ticks before a head, a strangle or else an axe set.
	const risen = steps.filter(s => s.show && s.show[0]?.startsWith('head')).map(s => s.at);
	const lead = strangle ? E : risen.length ? risen[0] : sets[1];
	return { loop, start: home, overhead: 'melee', actors, sceneStart: Math.max(0, lead - int(r, 2, 4)) };
}
