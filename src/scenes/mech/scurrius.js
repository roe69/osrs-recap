// Scurrius on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim
// scurrius/data.ts, fight.ts, docs/bosses/scurrius.md; numbers there are from recordings).
//
// He acts every 4 ticks. Phase one, on the player: swipes (10693) and stomps (10698) 85 : 35. Enraged (below 30%, in
// his room's middle, where he stays): magic (10696, cast 2638, bolt 2640, impact 2641), ranged (10694, fur ball 2642,
// impact 2643), each landing 4 ticks on and read against the prayer up then, stomps, and the rat call (10706) 39 : 33
// : 68 : 20, a call only with no rat alive. A stomp drops rubble (2644, 60 cycles in) on twelve draws over the floor,
// one under the player, landing 9 ticks later on whoever stood on a tile at the end of the tick before (14-22). A call
// brings six giant rats (7223, 2 x 2) 2 ticks on, each on its own open tiles away from the room's middle; they walk at
// the player and bite (4933, up to 4; 0-1 under Protect from Melee), die on a hit of their 15 hitpoints (4935) and are
// gone 4 ticks later.
//
// Scene tiles, viewed from the west where the player comes in: x = 12 - local y, y = 36 - local x (local = map -
// (3264, 9856)); his 3 x 3 is x -1..1, y -3..-1, the floor x -7..8, y -6..9.

import { attackTicks, dodgePath } from '../dodge.js';

const S = {
	speed: 4,
	seq: { melee: 10693, ranged: 10694, magic: 10696, stomp: 10698, call: 10706 },
	magic: { cast: 2638, proj: 2640, impact: 2641 },
	ranged: { proj: 2642, impact: 2643 },
	bolt: { land: 4, delay: 30, cycles: 120, startHeight: 200, endHeight: 100, slope: 40, progress: 0 },
	maxHit: { melee: 13, magic: 8, ranged: 7 },
	phaseOne: [
		['melee', 85],
		['stomp', 35],
	],
	enraged: [
		['magic', 39],
		['ranged', 33],
		['stomp', 68],
		['summon', 20],
	],
	rubble: { spot: 2644, delay: 60, draws: 12, lands: 9, hit: [14, 22] },
	rats: { npc: 7223, count: 6, after: 2, bite: 4933, death: 4935, gone: 4, hp: 15, max: 4 },
	floor: { x0: -7, x1: 8, y0: -6, y1: 9 },
	// The rows past this are under the camera on the stage: rubble and rats drawn there would fill the view.
	near: 5,
	// Rats never start round the room's middle (local x 33-37, y 9-14).
	hole: { x0: -2, x1: 3, y0: -1, y1: 3 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const under = ([x, y]) => Math.abs(x) <= 1 && y >= -3 && y <= -1;
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 1) || (y >= -3 && y <= -1 && Math.abs(x) === 2);
const weighted = (r, table) => {
	let n = r() * table.reduce((s, [, w]) => s + w, 0);
	for (const [name, w] of table) {
		if (n < w) return name;
		n -= w;
	}
	return table[0][0];
};

export function scurriusFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// The stage: phase one on a melee player now and then, else his enrage (he stays put, everyone at range).
	const enraged = !melee || r() < 0.5;
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -4, -2), int(r, 2, 3)];
	// His turns, every 4 ticks; a call at most once (with no rat alive), drawn early when it comes.
	// A call comes in the loop's first two turns (his rats then die before it restarts), in 60% of enraged loops.
	const call = enraged && r() < 0.6 ? int(r, 0, 1) : -1;
	const n = call >= 0 ? 13 : 10;
	const kinds = [];
	for (let i = 0; i < n; i++)
		kinds.push(
			i === call
				? 'summon'
				: weighted(
						r,
						(enraged ? S.enraged : S.phaseOne).filter(([k]) => k !== 'summon'),
					),
		);
	// A stomp whose rubble would land past the loop is a plain attack instead.
	const first = int(r, 1, 3);
	for (let i = 0; i < n; i++)
		if (kinds[i] === 'stomp' && first + i * S.speed + S.rubble.lands >= n * S.speed)
			kinds[i] = enraged ? (r() < 0.5 ? 'magic' : 'ranged') : 'melee';
	const callAt = call >= 0 ? first + call * S.speed : -1;
	const ratsIn = callAt >= 0 ? callAt + S.rats.after : -1;
	const loop = n * S.speed;

	const tiles = [];
	for (let x = S.floor.x0; x <= S.floor.x1; x++)
		for (let y = 0; y <= (melee ? 2 : 5); y++) {
			const u = [x, y];
			if (!under(u) && (!melee || Math.abs(x) <= 4)) tiles.push(u);
		}
	const falls = [];
	const danger = (t, u) => falls.some(f => t === f.land && f.tiles.has(key(u)));
	const idle = (t, u) => (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	kinds.forEach((k, i) => {
		const at = first + i * S.speed;
		if (k !== 'stomp' || at + S.rubble.lands >= loop) return;
		const me = plan.path[Math.max(0, at - 1)];
		const set = new Set([key(me)]);
		const list = [me];
		for (let d = 1; d < S.rubble.draws; d++) {
			const u = [int(r, S.floor.x0, S.floor.x1), int(r, S.floor.y0, S.near)];
			if (!set.has(key(u))) {
				set.add(key(u));
				list.push(u);
			}
		}
		falls.push({ at, land: at + S.rubble.lands, tiles: set, list });
		plan = dodgePath({ loop, home, tiles, danger, idle });
	});
	const path = plan.path;
	const tileAt = t => (t <= 0 ? home : path[Math.min(t - 1, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits)
		steps.push({ at: h, actor: 'me', hit: { amount: int(r, S.rubble.hit[0], S.rubble.hit[1]) } });

	// His prayer: Protect from Melee beside him in phase one; enraged, the style of each bolt as it is cast (read as
	// it lands 4 ticks on), now and then a tick too late.
	let pray = melee && !enraged ? 'melee' : 'magic';
	const opening = pray;
	kinds.forEach((k, i) => {
		const at = first + i * S.speed;
		if (k === 'stomp') {
			steps.push({ at, actor: 'boss', seq: S.seq.stomp });
			const f = falls.find(x => x.at === at);
			if (f)
				for (const u of f.list)
					steps.push({ at, mapAnim: { id: S.rubble.spot, at: u, height: 0, delay: S.rubble.delay } });
			return;
		}
		if (k === 'summon') {
			steps.push({ at, actor: 'boss', seq: S.seq.call });
			return;
		}
		if (k === 'melee') {
			// Stepped out of his reach to dodge rubble: he has no swipe that turn.
			if (!inMelee(tileAt(at)) || !inMelee(path[at] || home)) return;
			steps.push({ at, actor: 'boss', seq: S.seq.melee });
			steps.push({ at, actor: 'me', hit: { amount: r() < 0.7 ? 0 : int(r, 1, S.maxHit.melee) } });
			return;
		}
		const s = S[k];
		const land = at + S.bolt.land;
		steps.push({ at, actor: 'boss', seq: S.seq[k], ...(k === 'magic' ? { spot: { id: s.cast, height: 0 } } : {}) });
		steps.push({
			at,
			projectile: {
				id: s.proj,
				from: [1, -2],
				to: 'me',
				ticks: S.bolt.land,
				delay: S.bolt.delay,
				cycles: S.bolt.cycles,
				startHeight: S.bolt.startHeight,
				endHeight: S.bolt.endHeight,
				slope: S.bolt.slope,
				progress: S.bolt.progress,
			},
		});
		const want = k === 'ranged' ? 'missiles' : 'magic';
		const late = want !== pray && r() < 0.15;
		if (want !== pray) {
			steps.push({ at: at + int(r, 1, 2) + (late ? 2 : 0), actor: 'me', overhead: want });
			pray = want;
		}
		if (land >= loop) return;
		steps.push({ at: land, actor: 'me', spot: { id: s.impact, height: 100 } });
		steps.push({ at: land, actor: 'me', hit: { amount: late ? int(r, 1, S.maxHit[k]) : 0 } });
	});

	// The rats: they walk at him and bite until his attacks drop them, one an attack.
	const actors = [];
	const ratKill = new Map();
	if (ratsIn >= 0) {
		const used = new Set();
		for (let i = 0; i < S.rats.count; i++) {
			for (let tries = 0; tries < 60; tries++) {
				const u = [int(r, S.floor.x0, S.floor.x1 - 1), int(r, S.floor.y0 + 1, S.near)];
				const body = [u, [u[0] + 1, u[1]], [u[0], u[1] - 1], [u[0] + 1, u[1] - 1]];
				if (
					body.some(
						b =>
							used.has(key(b)) ||
							under(b) ||
							(b[0] >= S.hole.x0 && b[0] <= S.hole.x1 && b[1] >= S.hole.y0 && b[1] <= S.hole.y1),
					)
				)
					continue;
				if (cheb(u, home) < 3) continue;
				body.forEach(b => used.add(key(b)));
				actors.push({ id: `rat${i}`, npc: S.rats.npc, at: u, hidden: true, fit: false, face: 'me' });
				break;
			}
		}
		steps.push({ at: ratsIn, show: actors.map(a => a.id) });
	}
	// His attacks: on the boss, or a rat once they are up (nearest first), never while stepping.
	const can = (t, u) => !melee || inMelee(u);
	const ticks = attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can });
	const queue = [...actors];
	for (const a of ticks) {
		if (ratsIn >= 0 && a > ratsIn && queue.length) {
			const rat = queue.shift();
			K.attack(steps, r, p, a, loop, { foe: rat.id, amount: S.rats.hp });
			ratKill.set(rat.id, a + p.land);
			continue;
		}
		K.attack(steps, r, p, a, loop);
	}
	// A rat still up as the loop ends goes then (rare: the call comes early and he drops one an attack).
	for (const rat of queue) ratKill.set(rat.id, Infinity);
	for (const rat of actors) {
		const kill = ratKill.get(rat.id);
		// It walks to two tiles off him (its 2 x 2 then touches his tile) and bites every 4 ticks until hit.
		const stop = [home[0] + Math.sign(rat.at[0] - home[0]) * 2, home[1] + Math.sign(rat.at[1] - home[1]) * 2];
		steps.push({ at: ratsIn + 1, actor: rat.id, move: { to: stop, click: false } });
		const arrive = ratsIn + 1 + cheb(rat.at, stop);
		for (let b = Math.max(arrive, ratsIn + 2); Number.isFinite(kill) && b < kill; b += S.speed) {
			steps.push({ at: b, actor: rat.id, seq: S.rats.bite });
			steps.push({ at: b, actor: 'me', hit: { amount: int(r, 0, S.rats.max) } });
		}
		if (Number.isFinite(kill)) {
			steps.push({ at: kill, actor: rat.id, seq: S.rats.death });
			steps.push({ at: kill + S.rats.gone, hide: [rat.id] });
		}
	}
	for (const rat of queue) steps.push({ at: loop - 1, hide: [rat.id] });
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const lead = kinds.findIndex(k => k === 'summon' || k === 'stomp');
	const open = lead > 0 ? Math.max(0, first + lead * S.speed - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: opening, actors, sceneStart: open };
}
