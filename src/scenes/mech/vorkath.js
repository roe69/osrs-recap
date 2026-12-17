// Vorkath on the recap's boss cards: a random stage of her fight each showing, on the game's clock (sim
// vorkath/data.ts, fight.ts, docs/bosses/vorkath.md; numbers there are from recordings).
//
// She attacks every 5 ticks: six standard attacks, then a special, the acid and the zombified spawn in turn. A
// standard is a shot or breath from her head (all on seq 7952; ranged 1477 / 1478, magic 1479 / 1480, dragonfire
// 393 / 1466, venomous 1470 / 1472, corrupting 1471 / 1473, which turns his prayers off as it lands), landing 60 + 5 a
// tile from her middle cycles on, or the fireball: she rears up (7960), it leaves a tick later at his tile (1481) and
// lands 4 ticks after that (1466), full on that tile, half beside it; a bite (7951) only beside her. The acid (7957):
// about 56 pools (loc 32000) land 3 ticks on, one in each 3 x 3 of the 21 x 21 round her, two a side outside it and
// one on his own tile; from 4 ticks on she sends 25 rapid shots (1482) a tick apart at the tile he stands on, each
// landing (131) the next tick; her next attack 33 ticks after the acid. The spawn: the icy breath (395, 369 on him)
// freezes him as it lands, she rears up and throws the spawn (1484) 8 tiles off him, landing 4 ticks later as npc
// 8063, which walks at him; Crumble Undead (724 / 1166 with a staff, 145 / 146 / 147) kills it, it dies 3 ticks
// after the hit (7891) as he is freed, gone 2 later; she attacks a tick after the unfreeze.
//
// Scene tiles: x = map x - 2272, y = 4061 - map y (viewed from the south, where the player is set down); her 7 x 7 is
// x -3..3, y -7..-1, her middle (0, -4).

import { attackTicks, dodgePath } from '../dodge.js';

const V = {
	speed: 5,
	seq: { breath: 7952, melee: 7951, rear: 7960, acid: 7957 },
	shot: { delay: 30, startHeight: 142, endHeight: 124, slope: 14, progress: 128 },
	standards: {
		ranged: { proj: 1477, impact: 1478 },
		magic: { proj: 1479, impact: 1480 },
		dragonfire: { proj: 393, impact: 1466 },
		venom: { proj: 1470, impact: 1472 },
		prayer: { proj: 1471, impact: 1473 },
	},
	// Recorded mix of her non-melee standard attacks (data.ts ATTACK_MIX); a bite 16% of her turns beside her.
	mix: [
		['ranged', 822],
		['magic', 723],
		['dragonfire', 437],
		['venom', 343],
		['prayer', 254],
		['fireball', 378],
	],
	meleeShare: 0.16,
	fireball: {
		proj: 1481,
		impact: 1466,
		leave: 1,
		land: 4,
		flight: { delay: 0, cycles: 120, startHeight: 340, endHeight: 38, slope: 46, progress: 128 },
	},
	acid: {
		proj: 1483,
		loc: 32000,
		land: 3,
		firstShot: 4,
		shots: 25,
		next: 33,
		flight: { delay: 32, cycles: 90, startHeight: 340, endHeight: 0, slope: 46, progress: 128 },
		rapid: { proj: 1482, impact: 131, delay: 0, cycles: 30, startHeight: 138, endHeight: 30, slope: 22, progress: 128 },
		// The 7 x 7 grid of 3 x 3 cells from map (2262, 4055), and the edge pools 4 / 14 (+0..2) along each side.
		grid: { x0: -10, y0: 6, cells: 7, size: 3, near: 4, far: 14, spread: 3 },
	},
	spawn: {
		ice: 395,
		frozen: 369,
		proj: 1484,
		npc: 8063,
		land: 4,
		distance: 8,
		flight: { delay: 32, cycles: 120, startHeight: 340, endHeight: 0, slope: 46, progress: 128 },
		death: 7891,
		unfreeze: 3,
		remove: 5,
		hp: 38,
	},
	crumble: { seq: 724, staffSeq: 1166, cast: 145, proj: 146, impact: 147 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const under = ([x, y]) => Math.abs(x) <= 3 && y >= -7 && y <= -1;
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 3) || (y >= -7 && y <= -1 && Math.abs(x) === 4);
const beside = u =>
	!under(u) && Math.max(Math.max(0, Math.abs(u[0]) - 3), u[1] > -1 ? u[1] + 1 : u[1] < -7 ? -7 - u[1] : 0) <= 1;
const MID = [0, -4];
// Her head: two tiles from her middle toward the target, rounded (data.ts headTile).
const head = to => {
	const dx = to[0] - MID[0];
	const dy = to[1] - MID[1];
	const len = Math.hypot(dx, dy) || 1;
	return [MID[0] + Math.round((2 * dx) / len), MID[1] + Math.round((2 * dy) / len)];
};
const weighted = r => {
	let n = r() * V.mix.reduce((s, [, w]) => s + w, 0);
	for (const [name, w] of V.mix) {
		if (n < w) return name;
		n -= w;
	}
	return V.mix[0][0];
};

// The acid's pools (fight.ts poolTiles): one a cell but the middle one, two a side outside, and his own tile.
const acidPools = (r, me) => {
	const g = V.acid.grid;
	const out = new Map();
	const take = u => !under(u) && !out.has(key(u)) && out.set(key(u), u);
	for (let cx = 0; cx < g.cells; cx++)
		for (let cy = 0; cy < g.cells; cy++) {
			if (cx === g.cells >> 1 && cy === g.cells >> 1) continue;
			const c = [];
			for (let dx = 0; dx < g.size; dx++)
				for (let dy = 0; dy < g.size; dy++) c.push([g.x0 + cx * g.size + dx, g.y0 - (cy * g.size + dy)]);
			const free = c.filter(u => !under(u));
			if (free.length) take(free[Math.floor(r() * free.length)]);
		}
	const span = g.cells * g.size;
	const along = first => first + int(r, 0, g.spread - 1);
	for (const u of [
		[g.x0 + along(g.near), g.y0 + 1],
		[g.x0 + along(g.far), g.y0 + 1],
		[g.x0 + along(g.near), g.y0 - span],
		[g.x0 + along(g.far), g.y0 - span],
		[g.x0 - 1, g.y0 - along(g.near)],
		[g.x0 - 1, g.y0 - along(g.far)],
		[g.x0 + span, g.y0 - along(g.near)],
		[g.x0 + span, g.y0 - along(g.far)],
	])
		take(u);
	take(me);
	return [...out.values()];
};

export function vorkathFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -3, 3), 0] : [int(r, -4, 3), int(r, 2, 3)];
	// The stage: the acid or the spawn as her special (in turn in the game, so either), now and then only standards.
	const roll = r();
	const special = roll < 0.42 ? 'acid' : roll < 0.84 ? 'spawn' : null;
	const before = int(r, 1, 3);
	const after = int(r, 2, 3);
	// Her turns: [{ at, kind }] at her 5-tick pace, the special's own gap after it.
	const kinds = [];
	for (let i = 0; i < before; i++) kinds.push('std');
	if (special) kinds.push(special);
	for (let i = 0; i < (special ? after : 4); i++) kinds.push('std');
	// The standards drawn from her recorded mix; a loop with none gets a fireball now and then (show it).
	const std = kinds.map(k => (k === 'std' ? weighted(r) : k));
	if (!std.includes('fireball') && r() < 0.5) {
		const i = std.findIndex((k, j) => k !== 'acid' && k !== 'spawn' && j !== std.length - 1);
		if (i >= 0) std[i] = 'fireball';
	}
	const S = special ? before * V.speed : -1;
	// The spawn: the breath lands 2-3 ticks on (distance), the spawn 4 later; he casts on it the tick after it lands.
	const iceLand = S >= 0 ? S + Math.floor((60 + 5 * cheb(home, MID)) / 30) : -1;
	const spawnAt = iceLand + V.spawn.land;
	const cast = spawnAt + 1;
	const castFlight = 3;
	const kill = cast + castFlight;
	const freed = kill + V.spawn.unfreeze;
	const turns = [];
	let t = 0;
	for (const k of std) {
		turns.push({ at: t, kind: k });
		t += k === 'acid' ? V.acid.next : k === 'spawn' ? freed + 1 - t : V.speed;
	}
	const loop = t;

	// The acid: pools from S + 3 to S + 33; he walks a clear lane beside his tile, a tile every tick through the 25
	// rapid shots (each aimed at the tile he stood on), then back home as the pools go.
	const tiles = [];
	for (let x = -8; x <= 8; x++) for (let y = 0; y <= (melee ? 2 : 4); y++) tiles.push([x, y]);
	const tileSet = new Set(tiles.map(key));
	const fixed = new Map(); // tick -> tile he must be on at the end of it (the acid walk, the freeze)
	let pools = [];
	if (special === 'acid') {
		for (let tries = 0; tries < 12; tries++) {
			pools = acidPools(r, home);
			const taken = new Set(pools.map(key));
			const lanes = [];
			for (const y of [home[1] - 1, home[1] + 1, home[1]])
				for (let x0 = home[0] - 4; x0 <= home[0]; x0++) {
					const lane = [0, 1, 2, 3, 4].map(i => [x0 + i, y]);
					if (lane.every(u => !taken.has(key(u)) && tileSet.has(key(u))) && lane.some(u => cheb(u, home) === 1))
						lanes.push(lane);
				}
			if (!lanes.length && tries < 11) continue;
			const lane = lanes.length
				? lanes[Math.floor(r() * lanes.length)]
				: [0, 1, 2, 3, 4].map(i => [home[0] - 2 + i, home[1] === 4 ? 3 : home[1] + 1]);
			if (!lanes.length) pools = pools.filter(u => !lane.some(v => key(v) === key(u)));
			// Step onto the lane tile beside home, then along it and back, ending beside home again.
			let i = lane.findIndex(u => cheb(u, home) === 1);
			let dir = i < 2 ? 1 : -1;
			const end = S + V.acid.firstShot + V.acid.shots; // the last shot is read on end - 1
			for (let k = S + 1; k <= end; k++) {
				if (k > S + 1) {
					if (i + dir < 0 || i + dir >= lane.length) dir = -dir;
					i += dir;
				}
				fixed.set(k, lane[i]);
			}
			const back = lane.findIndex(u => cheb(u, home) === 1);
			for (let k = end + 1; k < S + V.acid.next; k++) {
				if (i !== back) i += Math.sign(back - i);
				fixed.set(k, lane[i]);
			}
			break;
		}
	}
	// He stands on his tile from the breath on, so its flight (from his distance) lands on iceLand.
	if (special === 'spawn') for (let k = S; k < freed; k++) fixed.set(k, home);

	// The fireballs: his tile a tick after she rears up, landing 4 ticks later (he is 2 tiles off it by then).
	const bombs = [];
	const danger = (k, u) => bombs.some(b => k === b.land && cheb(b.tile, u) <= 1);
	const idle = (k, u) => {
		const f = fixed.get(k);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	for (const turn of turns.filter(x => x.kind === 'fireball')) {
		const tile = plan.path[turn.at] || home;
		bombs.push({ at: turn.at, tile, land: turn.at + V.fireball.leave + V.fireball.land });
		plan = dodgePath({ loop, home, tiles, danger, idle });
	}
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 20, K.HIT_CAP) } });

	// Protect from Magic camped (data: what players pray there); the corrupting breath turns it off as it lands.
	const overheads = [];
	let spawnActor = null;
	for (const turn of turns) {
		const at = turn.at;
		const k = turn.kind;
		if (k === 'fireball') {
			steps.push({ at, actor: 'boss', seq: V.seq.rear });
			const b = bombs.find(x => x.at === at);
			steps.push({
				at: at + V.fireball.leave,
				projectile: { id: V.fireball.proj, from: head(b.tile), to: b.tile, ticks: 4, ...V.fireball.flight },
			});
			if (b.land < loop) steps.push({ at: b.land, mapAnim: { id: V.fireball.impact, at: b.tile, height: 38 } });
			continue;
		}
		if (k === 'acid') {
			steps.push({ at, actor: 'boss', seq: V.seq.acid });
			const from = head(tileAt(at));
			const A = V.acid;
			pools.forEach((u, i) => steps.push({ at, projectile: { id: A.proj, from, to: u, ticks: 3, ...A.flight } }));
			const ids = pools.map((u, i) => `acid${i}`);
			steps.push({ at: at + A.land, show: ids });
			steps.push({ at: at + A.next - 1, hide: ids });
			for (let s = 0; s < A.shots; s++) {
				const k2 = at + A.firstShot + s;
				const tile = tileAt(k2);
				const f = A.rapid;
				steps.push({
					at: k2,
					projectile: {
						id: f.proj,
						from: head(tile),
						to: tile,
						ticks: 1,
						delay: f.delay,
						cycles: f.cycles,
						startHeight: f.startHeight,
						endHeight: f.endHeight,
						slope: f.slope,
						progress: f.progress,
					},
				});
				steps.push({ at: k2 + 1, mapAnim: { id: f.impact, at: tile, height: 30 } });
			}
			continue;
		}
		if (k === 'spawn') {
			const Sp = V.spawn;
			const d = cheb(tileAt(at), MID);
			const cycles = 60 + 5 * d;
			steps.push({ at, actor: 'boss', seq: V.seq.breath });
			steps.push({
				at,
				actor: 'boss',
				projectile: { id: Sp.ice, to: 'me', ticks: Math.ceil(cycles / 30), ...V.shot, cycles },
			});
			// The freeze spot goes out with the breath, delayed to its end cycle (vorkath.md).
			steps.push({
				at: at + Math.floor(cycles / 30),
				actor: 'me',
				spot: { id: Sp.frozen, height: 0, ...(cycles % 30 ? { delay: cycles % 30 } : {}) },
			});
			steps.push({ at: iceLand, actor: 'boss', seq: V.seq.rear });
			// The spawn's tile: 8 off him, a straight walk to him clear of her, on the open side of the room.
			const ring = [];
			for (let dx = -Sp.distance; dx <= Sp.distance; dx++)
				for (let dy = -Sp.distance; dy <= Sp.distance; dy++) {
					if (Math.max(Math.abs(dx), Math.abs(dy)) !== Sp.distance) continue;
					const u = [home[0] + dx, home[1] + dy];
					if (Math.abs(u[0]) > 10 || u[1] < -2 || u[1] > 8) continue;
					let c = [...u];
					let clear = true;
					while (key(c) !== key(home)) {
						c = [c[0] + Math.sign(home[0] - c[0]), c[1] + Math.sign(home[1] - c[1])];
						if (under(c)) clear = false;
					}
					if (clear && !under(u)) ring.push(u);
				}
			const land = ring[Math.floor(r() * ring.length)];
			steps.push({
				at: iceLand,
				projectile: { id: Sp.proj, from: head(home), to: land, ticks: Sp.land, ...Sp.flight },
			});
			// It walks at him from the tick after it lands until the cast kills it.
			let c = [...land];
			for (let k2 = spawnAt + 1; k2 <= kill; k2++)
				c = [c[0] + Math.sign(home[0] - c[0]), c[1] + Math.sign(home[1] - c[1])];
			steps.push({ at: spawnAt, show: ['spawn'] });
			steps.push({ at: spawnAt + 1, actor: 'spawn', move: { to: c, click: false } });
			spawnActor = { id: 'spawn', npc: Sp.npc, at: land, hidden: true, fit: false, face: 'me' };
			// Crumble Undead: it always kills the spawn.
			const C = V.crumble;
			steps.push({ at: cast, actor: 'me', face: 'spawn' });
			steps.push({
				at: cast,
				actor: 'me',
				seq: o.style === 'magic' ? C.staffSeq : C.seq,
				spot: { id: C.cast, height: 92 },
			});
			steps.push({
				at: cast,
				actor: 'me',
				projectile: { id: C.proj, to: 'spawn', ticks: castFlight, startHeight: 172, endHeight: 124 },
			});
			steps.push({ at: kill, actor: 'spawn', by: 'me', spot: { id: C.impact, height: 124 } });
			steps.push({ at: kill, actor: 'spawn', by: 'me', hit: { amount: Sp.hp } });
			steps.push({ at: kill + Sp.unfreeze, actor: 'spawn', seq: Sp.death });
			steps.push({ at: kill + Sp.remove, hide: ['spawn'] });
			steps.push({ at: kill + Sp.unfreeze, actor: 'me', face: 'boss' });
			continue;
		}
		// A standard: a bite beside her now and then, else a shot or breath at him.
		if (beside(tileAt(at)) && r() < V.meleeShare) {
			steps.push({ at, actor: 'boss', seq: V.seq.melee });
			steps.push({ at, actor: 'me', hit: { amount: r() < 0.3 ? 0 : int(r, 1, K.HIT_CAP) } });
			continue;
		}
		const s = V.standards[k];
		const d = cheb(tileAt(at), MID);
		const cycles = 60 + 5 * d;
		const land = at + Math.max(1, Math.floor(cycles / 30));
		steps.push({ at, actor: 'boss', seq: V.seq.breath });
		steps.push({
			at,
			projectile: { id: s.proj, from: head(tileAt(at)), to: 'me', ticks: Math.ceil(cycles / 30), ...V.shot, cycles },
		});
		if (land >= loop) continue;
		steps.push({ at: land, actor: 'me', spot: { id: s.impact, height: 124 } });
		// Magic and the breaths under Protect from Magic (and an antifire): small; ranged hits through.
		const amount = k === 'ranged' ? (r() < 0.25 ? 0 : int(r, 1, K.HIT_CAP)) : k === 'magic' ? 0 : int(r, 0, 9);
		steps.push({ at: land, actor: 'me', hit: { amount } });
		if (k === 'prayer') {
			overheads.push([land, null]);
			overheads.push([land + int(r, 1, 2), 'magic']);
		}
	}
	for (const [at, s] of overheads) if (at < loop) steps.push({ at, actor: 'me', overhead: s });
	const locs = pools.map((u, i) => ({
		id: `acid${i}`,
		loc: V.acid.loc,
		at: u,
		rotation: int(r, 0, 3),
		hidden: true,
		fit: false,
	}));
	// His attacks between his steps, never while frozen or walking the acid, in reach when in melee.
	const busy = new Set(fixed.keys());
	const can = (k, u) => !busy.has(k) && !busy.has(k + 1) && (!melee || inMelee(u));
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can }))
		K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const open = S >= 0 ? Math.max(0, S - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: 'magic', actors: spawnActor ? [spawnActor] : [], locs, sceneStart: open };
}
