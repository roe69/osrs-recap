// The Great Olm on the recap's boss cards: a random stage of the fight each showing, on the game's clock (sim olm/
// data.ts, fight.ts, docs/bosses/olm.md; numbers there are from recordings).
//
// The head's clock is a 4-tick grid of slots (olm.md 4): even slots attack (an orb, magic 1339 / ranged 1340, attack
// seq by facing), odd slots turn the head to the zone the player is in (front within 5 tiles of its middle, else his
// side: turn seqs 7339-7344) and hold the claw specials. Every head seq goes back to the facing's idle 2 ticks on, as
// the fight re-sends it (a scene seq plays once, so the idle is sent every 2 ticks: its 60 cycles); the head loc never
// rotates. Orbs leave the front of the head (the game's source tile, two tiles to its side when it faces left /
// right) 32 cycles in, ending 46 + 5 a tile, the splat (end - 1) / 30 ticks on; a fifth of them change style, and he
// switches his prayer to the new one once he sees it. Its phase specials come no sooner than its 4th attack: a sphere
// (1341 / 1343 / 1345, ending 180: impact +6, the hit +7) that he prays against, an acid spray (1354 to 7-15 tiles,
// pools 30032 for 14-15 ticks), crystal bombs (1357 to 1-2 tiles, loc 29766, bursting 40 ten ticks on, hurting within
// 3 tiles) or falling crystals (11 drops every 2 ticks, 1352 from 1000 up onto the tile he stood on, 1353 two ticks
// on). The left claw's specials on an odd slot: a crystal burst (30033 under him, 30034 3 ticks on, shattering with
// 1338 a tick later) or lightning (4-5 bolts, 1356, down distinct rows a tile a tick). He walks off every one.
// Not played: the claw's teleport swap, fire walls and deep burn, the head's fall and its crystal rain (the danger card
// shows that), the claw signs (scene seqs play on the head loc only).
//
// Scene tiles: the head's 5 x 5 at x -2..2, y -5..-1 (x toward the Olm's left), the claws 5 tiles to either side; the
// chamber in front of it from row 0, the game's projectile source row.

import { attackTicks, dodgePath } from '../dodge.js';

const O = {
	slot: 4,
	attack: { F: 7345, L: 7347, R: 7346 },
	idle: { F: 7336, L: 7338, R: 7337 },
	turn: { FL: 7341, LF: 7342, FR: 7339, RF: 7340, LR: 7343, RL: 7344 },
	idleTicks: 2,
	// The game's source tiles (sim olm SOURCE): the head's front row, 2 tiles to the side it faces.
	source: { F: [0, 0], L: [2, 0], R: [-2, 0] },
	height: { F: 340, L: 355, R: 360 },
	orb: { magic: 1339, ranged: 1340, delay: 32, base: 46, perTile: 5, endHeight: 160, slope: 5, progress: 0 },
	switchOdds: 0.2,
	sphere: { magic: [1341, 1342], ranged: [1343, 1344], melee: [1345, 1346], cycles: 180, impact: 6, hit: 7 },
	acid: { proj: 1354, loc: 30032, count: [7, 15], last: [14, 15], base: 46, perTile: 10 },
	bomb: { proj: 1357, loc: 29766, count: [1, 2], explode: 10, spot: 40, height: 40, radius: 3, base: 46, perTile: 10 },
	falling: { proj: 1352, shatter: 1353, drops: 11, every: 2, land: 2, cycles: 60, startHeight: 1000, slope: 10, progress: 64 },
	burst: { small: 30033, large: 30034, grow: 3, shatter: 1338 },
	lightning: { spot: 1356, bolts: [4, 5] },
	loop: 48,
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
// Distances for the specials' flights count from the head's front source tile.
const HEAD = [0, 0];
const under = ([x, y]) => Math.abs(x) <= 2 && y >= -5 && y <= -1;
const inReach = ([x, y]) => y === 0 && Math.abs(x) <= 2;
// The zone pick (olm.md 4): the front while within 5 tiles of the head's middle, else the side he is on.
const facing = ([x]) => (x > 5 ? 'L' : x < -5 ? 'R' : 'F');
const PRAY = { magic: 'magic', ranged: 'missiles', melee: 'melee' };

export function olmFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = O.loop;
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 2, 3)];
	const tiles = [];
	for (let x = -8; x <= 8; x++) for (let y = 0; y <= 4; y++) tiles.push([x, y]);
	// The stage: one head special and one claw special, on head turns clear of each other.
	const headSpecial = ['sphere', 'acid', 'bomb', 'falling'][Math.floor(r() * 4)];
	const clawSpecial = ['burst', 'lightning'][Math.floor(r() * 2)];
	const first = int(r, 1, O.slot);
	// Even slots: the head's attacks. Odd slots: its turns and the claw's special, clear of the head special.
	const turns = [];
	for (let t = first; t < loop; t += 2 * O.slot) turns.push({ at: t, kind: 'orb' });
	// The 4th attack, or a sphere on the 5th (its hit is in 7 ticks): a bomb or pool on the 5th would outlast the loop.
	const hs = headSpecial === 'sphere' ? int(r, 3, 4) : 3;
	turns[hs].kind = headSpecial;
	const hsAt = turns[hs].at;
	const odd = turns.map(tn => tn.at + O.slot).filter(t => t < loop);
	const after = odd.filter(t => t >= hsAt + (headSpecial === 'falling' ? 26 : 8) && t <= loop - 6);
	const pool = after.length ? after : odd.filter(t => t + 20 <= hsAt);
	const claws = pool.length ? [{ at: pool[Math.floor(r() * pool.length)], kind: clawSpecial }] : [];

	const fixed = new Map();
	const hazards = [];
	const danger = (k, u) => under(u) || hazards.some(h => h.hurts(k, u));
	const idle = (k, u) => {
		const f = fixed.get(k);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee ? (inReach(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	const tileAt = k => (k <= 0 ? home : plan.path[Math.min(k - 1, loop - 1)]);
	const replan = () => (plan = dodgePath({ loop, home, tiles, danger, idle }));
	const ev = {};
	for (const tn of [...turns, ...claws].sort((a, b) => a.at - b.at)) {
		const T = tn.at;
		if (tn.kind === 'acid') {
			const me = tileAt(T);
			const pools = K.shuffled(tiles.filter(u => key(u) !== key(me) && cheb(u, me) <= 6), r).slice(0, int(r, ...O.acid.count));
			ev.acid = pools.map(u => {
				const end = O.acid.base + O.acid.perTile * cheb(HEAD, u);
				const on = T + Math.ceil(end / 30);
				return { at: u, end, on, off: Math.min(loop - 1, on + int(r, ...O.acid.last)) };
			});
			for (const a of ev.acid) hazards.push({ hurts: (k, u) => k > a.on && k <= a.off && key(u) === key(a.at) });
			replan();
		} else if (tn.kind === 'bomb') {
			const me = tileAt(T);
			ev.bomb = K.shuffled(tiles.filter(u => cheb(u, me) <= 2), r)
				.slice(0, int(r, ...O.bomb.count))
				.map(u => ({ at: u, end: O.bomb.base + O.bomb.perTile * cheb(HEAD, u), boom: T + O.bomb.explode }));
			for (const b of ev.bomb) hazards.push({ hurts: (k, u) => k === b.boom && cheb(u, b.at) <= O.bomb.radius });
			replan();
		} else if (tn.kind === 'falling') {
			ev.falling = [];
			const from = T + int(r, 1, 2);
			for (let i = 0; i < O.falling.drops; i++) {
				const at = from + i * O.falling.every;
				if (at + O.falling.land >= loop) break;
				const me = tileAt(at);
				fixed.set(at - 1, me);
				const drop = { at, tile: me, land: at + O.falling.land };
				ev.falling.push(drop);
				hazards.push({ hurts: (k, u) => k === drop.land && key(u) === key(drop.tile) });
				replan();
			}
		} else if (tn.kind === 'burst') {
			const me = tileAt(T);
			fixed.set(T - 1, me);
			ev.burst = { at: T, tile: me };
			hazards.push({ hurts: (k, u) => k === T + O.burst.grow && key(u) === key(me) });
			replan();
		} else if (tn.kind === 'lightning') {
			// Bolts down distinct rows from one end of the chamber, a tile a tick (two on the first).
			const rows = K.shuffled([0, 1, 2, 3, 4], r).slice(0, int(r, ...O.lightning.bolts));
			const dir = r() < 0.5 ? 1 : -1;
			ev.lightning = rows.map(y => {
				const path = [];
				for (let i = 0; i <= 18; i++) {
					const x = dir * (-9 + i + 1);
					path.push({ at: T + (i === 0 ? 0 : i), tile: [x, y] });
				}
				return path.filter(s => Math.abs(s.tile[0]) <= 9);
			});
			for (const bolt of ev.lightning) for (const s of bolt) hazards.push({ hurts: (k, u) => k === s.at && key(u) === key(s.tile) });
			replan();
		}
	}
	const path = plan.path;
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	const hitTicks = new Set();
	const hitMe = (k, amount) => {
		if (k >= loop || hitTicks.has(k)) return;
		hitTicks.add(k);
		steps.push({ at: k, actor: 'me', hit: { amount } });
	};
	for (const h of plan.hits) hitMe(h, int(r, 15, K.HIT_CAP));

	// The head's turns. His prayer follows its orbs (up the tick after it changes style) and its spheres.
	let style = r() < 0.5 ? 'magic' : 'ranged';
	const startStyle = style;
	const lastOrb = [...turns].reverse().find(x => x.kind === 'orb');
	const startPrayer = PRAY[style];
	const overheads = [];
	const locs = [];
	let prev = null;
	// The head's seqs: each attack faces the zone he is in, each odd slot turns it toward the next attack's (round the
	// loop, so it opens on the facing it ends on), and the facing's idle fills every 2 ticks between.
	const face = turns.map(tn => facing(tileAt(tn.at)));
	const head = [];
	turns.forEach((tn, i) => {
		const next = face[(i + 1) % face.length];
		head.push({ at: tn.at, seq: O.attack[face[i]], f: face[i] });
		if (next !== face[i]) head.push({ at: (tn.at + O.slot) % loop, seq: O.turn[face[i] + next], f: next });
	});
	head.sort((a, b) => a.at - b.at);
	head.forEach((h, i) => {
		const gap = (head[(i + 1) % head.length].at - h.at + loop) % loop || loop;
		steps.push({ at: h.at, actor: 'boss', seq: h.seq });
		for (let d = O.idleTicks; d < gap; d += O.idleTicks) steps.push({ at: (h.at + d) % loop, actor: 'boss', seq: O.idle[h.f] });
	});
	for (const [i, tn] of turns.entries()) {
		const T = tn.at;
		const me = tileAt(T);
		const f = face[i];
		const from = O.source[f];
		const shot = (id, to, cycles, endHeight, ticks) =>
			steps.push({ at: T, projectile: { id, from, to, ticks: ticks ?? Math.ceil(cycles / 30), delay: O.orb.delay, cycles, startHeight: O.height[f], endHeight, slope: O.orb.slope, progress: O.orb.progress } });
		if (tn.kind === 'orb') {
			// The last orb of the loop is back in the style the loop opens with.
			const last = tn === lastOrb;
			if (last ? style !== startStyle : prev !== 'sphere' && r() < O.switchOdds) {
				style = style === 'magic' ? 'ranged' : 'magic';
				overheads.push([T + 1, PRAY[style]]);
			}
			const cycles = O.orb.base + O.orb.perTile * cheb(from, me);
			shot(O.orb[style], 'me', cycles, O.orb.endHeight);
			// The first orb of a new style lands before he can answer it: its hit comes through.
			const fresh = overheads.length && overheads[overheads.length - 1][0] === T + 1;
			hitMe(T + Math.floor((cycles - 1) / 30), fresh ? int(r, 8, K.HIT_CAP) : r() < 0.4 ? 0 : int(r, 1, 7));
		}
		if (tn.kind === 'sphere') {
			const s = ['magic', 'ranged', 'melee'][int(r, 0, 2)];
			shot(O.sphere[s][0], 'me', O.sphere.cycles, O.orb.endHeight);
			overheads.push([T + O.sphere.impact, PRAY[s]]);
			if (T + O.sphere.impact < loop) steps.push({ at: T + O.sphere.impact, actor: 'me', spot: { id: O.sphere[s][1], height: 64 } });
			hitMe(T + O.sphere.hit, 0);
			overheads.push([T + O.sphere.hit + 1, PRAY[style]]);
		}
		if (tn.kind === 'acid')
			ev.acid.forEach((a, i) => {
				const id = `acid${i}`;
				shot(O.acid.proj, a.at, a.end, 0);
				locs.push({ id, loc: O.acid.loc, at: a.at, shape: 22, rotation: 0, hidden: true, fit: false });
				steps.push({ at: a.on, show: [id] });
				steps.push({ at: a.off, hide: [id] });
			});
		if (tn.kind === 'bomb')
			ev.bomb.forEach((b, i) => {
				const id = `bomb${i}`;
				shot(O.bomb.proj, b.at, b.end, 0);
				locs.push({ id, loc: O.bomb.loc, at: b.at, rotation: 0, hidden: true, fit: false });
				steps.push({ at: T + Math.ceil(b.end / 30), show: [id] });
				steps.push({ at: b.boom, hide: [id] });
				steps.push({ at: b.boom, mapAnim: { id: O.bomb.spot, at: b.at, height: O.bomb.height } });
			});
		if (tn.kind === 'falling')
			for (const d of ev.falling) {
				const F = O.falling;
				const [dx, dy] = [
					[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1],
				][int(r, 0, 7)];
				steps.push({ at: d.at, projectile: { id: F.proj, from: [d.tile[0] + dx, d.tile[1] + dy], to: d.tile, ticks: F.land, delay: 0, cycles: F.cycles, startHeight: F.startHeight, endHeight: 0, slope: F.slope, progress: F.progress } });
				steps.push({ at: d.land, mapAnim: { id: F.shatter, at: d.tile, height: 10 } });
			}
		prev = tn.kind;
	}
	// The claw's special on its odd slot (its sign seq is a claw loc's: not drawn).
	for (const tn of claws) {
		const T = tn.at;
		if (tn.kind === 'burst') {
			const B = O.burst;
			locs.push({ id: 'burstS', loc: B.small, at: ev.burst.tile, rotation: 0, hidden: true, fit: false });
			locs.push({ id: 'burstL', loc: B.large, at: ev.burst.tile, rotation: 0, hidden: true, fit: false });
			steps.push({ at: T, show: ['burstS'] });
			steps.push({ at: T + B.grow, hide: ['burstS'] });
			steps.push({ at: T + B.grow, show: ['burstL'] });
			steps.push({ at: T + B.grow + 1, hide: ['burstL'] });
			steps.push({ at: T + B.grow + 1, mapAnim: { id: B.shatter, at: ev.burst.tile, height: 0 } });
		}
		if (tn.kind === 'lightning') for (const bolt of ev.lightning) for (const s of bolt) if (s.at < loop) steps.push({ at: s.at, mapAnim: { id: O.lightning.spot, at: s.tile, height: 0 } });
	}
	// The loop opens on the prayer it ends on.

	for (const [k, s] of overheads) if (k < loop) steps.push({ at: k, actor: 'me', overhead: s });
	const can = (k, u) => !melee || inReach(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const open = Math.max(0, turns[hs].at - int(r, 2, 3));
	return { loop, start: home, overhead: startPrayer, locs, sceneStart: open };
}
