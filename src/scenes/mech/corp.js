// The Corporeal Beast on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim
// corporeal-beast/data.ts, fight.ts, docs/bosses/corporeal-beast.md; numbers there are from recordings).
//
// He attacks every 4 ticks: in melee reach a claw (1682 / 1683, the splat on its tick) 40%, else one of his three
// spells (1680 high 316, 1681 drain 314, 1679 the splash 315), each from the inner 3 x 3 of his 5 x 5, launched 21
// cycles in and ending 21 + 10 a tile out, the splat floor(end / 30) ticks on. The splash lands on the tile the player
// stood on: a splash there (1836), six splits from it to tiles 1-3 out (launch 10, end 31 + 10 a tile, a splash each
// as it ends); its own 3 x 3 hits a tick after it lands, a split's 3 x 3 on landing + 2 + floor(end / 30), so he
// steps off. Below half his hitpoints a hit or an attack now and then throws the dark energy core (319, from his
// tile, end 105: the core, npc 320, stands there 2 ticks on) in place of an attack; every 2 ticks it siphons a player
// in its 3 x 3 or jumps at him (1689 on it, 319 launched 30 in, end 105 within 6 tiles, the core gone the next tick and
// back 3 ticks after the launch on his tile). A ranged or magic player shoots it down once it has jumped (25 hp), and
// it goes 3 ticks after the killing hit.
//
// Scene tiles: his 5 x 5 is x -2..2, y -5..-1, the inner 3 x 3 x -1..1, y -4..-2; the player in front (y 0..4).

import { attackTicks, dodgePath } from '../dodge.js';

const C = {
	speed: 4,
	seq: { high: 1680, drain: 1681, aoe: 1679, claws: [1682, 1683], coreJump: 1689 },
	spot: { high: 316, drain: 314, aoe: 315, splash: 1836, core: 319 },
	magic: { delay: 21, base: 21, perTile: 10, startHeight: 190, endHeight: 124, slope: 10, progress: 127 },
	split: { delay: 10, base: 31, perTile: 10, slope: 30, progress: 0, count: 6, radius: 3 },
	core: {
		npc: 320,
		throw: { delay: 0, cycles: 105, land: 2, startHeight: 190, endHeight: 0, slope: 5, progress: 127 },
		jump: { delay: 30, cycles: 105, land: 3, startHeight: 100, endHeight: 0, slope: 15, progress: 0 },
		beat: 2,
		hp: 25,
		gone: 3,
		siphon: [5, 10],
	},
	meleeShare: 0.4,
	loop: 40,
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const source = u => [clamp(u[0], -1, 1), clamp(u[1], -4, -2)];
const inReach = ([x, y]) => y === 0 && Math.abs(x) <= 2;
// A core flight: the projectile runs its whole end cycle (the core itself stands on its tile before it ends).
const flightOf = ({ land, ...f }) => ({ ...f, ticks: Math.ceil(f.cycles / 30) });

export function corpFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = C.loop;
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 2, 3)];
	const tiles = [];
	for (let x = -7; x <= 7; x++) for (let y = 0; y <= 4; y++) tiles.push([x, y]);
	// The stage: above half his hitpoints only his attacks; below it (a ranged or magic player, who shoots the core)
	// a core thrown on one of his turns.
	const low = !melee && r() < 0.6;
	const first = int(r, 1, C.speed);
	const turns = [];
	for (let t = first; t < loop; t += C.speed) turns.push({ at: t });
	const coreTurn = low ? int(r, 1, Math.min(3, turns.length - 5)) : -1;
	if (coreTurn >= 0) turns[coreTurn].kind = 'core';
	// The splash at least once a loop (half his spells out of reach), drawn per turn.
	for (const tn of turns) if (!tn.kind) tn.kind = 'spell';

	// Plan the walk round the splashes: a splash aims at his tile on the cast tick, so plan, add its tiles, plan again.
	const splashes = [];
	const danger = (t, u) =>
		splashes.some(s => (t === s.hit && cheb(u, s.at) <= 1) || s.splits.some(x => t === x.hit && cheb(u, x.at) <= 1)) ||
		(core && core.dodge.some(d => t === d.hit && cheb(u, d.at) <= 1));
	let core = null;
	// Tiles already aimed at (a splash, the core's jump) stay where they were when a later replan moves the walk.
	const fixed = new Map();
	const idle = (t, u) => {
		const f = fixed.get(t);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee ? (inReach(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	const tileAt = t => (t <= 0 ? home : plan.path[Math.min(t - 1, loop - 1)]);
	for (const tn of turns) {
		if (tn.kind === 'core') {
			// Thrown onto an open tile 2-3 from him, jumping at him on its first beat; he steps 2 tiles off its landing.
			const at0 = tileAt(tn.at);
			const near = tiles.filter(u => cheb(u, at0) >= 2 && cheb(u, at0) <= 3);
			const c0 = near[Math.floor(r() * near.length)];
			const shown = tn.at + C.core.throw.land;
			const beat = shown + int(r, 1, 2);
			core = { at: tn.at, c0, shown, beat, dodge: [] };
			// Out of its 3 x 3 on every beat until it jumps.
			for (let k = shown + 1; k <= beat; k++) core.dodge.push({ hit: k, at: c0 });
			plan = dodgePath({ loop, home, tiles, danger, idle });
			const target = tileAt(beat);
			core.target = target;
			fixed.set(beat - 1, target);
			core.back = beat + C.core.jump.land;
			// He walks 2 tiles off the tile it jumps at (out of its 3 x 3 before it lands back) and stands there,
			// shooting it as it lands, until it is dead.
			const away = K.shuffled(tiles.filter(u => cheb(u, target) === 2 && cheb(u, c0) >= 2), r)[0];
			for (let k = beat + 1; k <= core.back + p.land + 1; k++) fixed.set(k, away);
			plan = dodgePath({ loop, home, tiles, danger, idle });
			continue;
		}
		const inr = melee && inReach(tileAt(tn.at));
		const roll = r();
		const kind = inr && roll < C.meleeShare ? 'melee' : ['high', 'drain', 'aoe'][Math.floor(((inr ? roll - C.meleeShare : roll) / (inr ? 1 - C.meleeShare : 1)) * 3) % 3];
		tn.kind = kind;
		if (kind !== 'aoe') continue;
		const at = tileAt(tn.at);
		const end = C.magic.base + C.magic.perTile * Math.max(1, cheb(source(at), at));
		const land = tn.at + Math.floor(end / 30);
		const ring = [];
		for (let dx = -C.split.radius; dx <= C.split.radius; dx++)
			for (let dy = -C.split.radius; dy <= C.split.radius; dy++) if (dx || dy) ring.push([at[0] + dx, at[1] + dy]);
		const splits = K.shuffled(ring, r)
			.filter(u => u[1] >= -1)
			.slice(0, C.split.count)
			.map(u => {
				const se = C.split.base + C.split.perTile * cheb(u, at);
				return { at: u, end: se, hit: land + 2 + Math.floor(se / 30) };
			});
		splashes.push({ cast: tn.at, at, end, land, hit: land + 1, splits });
		const held = fixed.get(tn.at - 1);
		if (tn.at > 0) fixed.set(tn.at - 1, at);
		const next = dodgePath({ loop, home, tiles, danger, idle });
		// One he could not walk clear of (a tile held for the core, another splash) is a plain spell instead.
		if (next.hits.length > plan.hits.length) {
			splashes.pop();
			if (held) fixed.set(tn.at - 1, held);
			else fixed.delete(tn.at - 1);
			tn.kind = 'high';
			continue;
		}
		plan = next;
	}
	const path = plan.path;
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 10, K.HIT_CAP) } });

	// His turns. Protect from Magic is up all fight (what players pray there): a third off every spell.
	const busyHit = new Set(plan.hits);
	const hitMe = (t, amount) => {
		if (t >= loop || busyHit.has(t)) return;
		busyHit.add(t);
		steps.push({ at: t, actor: 'me', hit: { amount } });
	};
	for (const tn of turns) {
		const at = tileAt(tn.at);
		// A claw only at a player still in reach once the walk is final (else that turn is a spell).
		if (tn.kind === 'melee' && !inReach(at)) tn.kind = 'high';
		if (tn.kind === 'melee') {
			steps.push({ at: tn.at, actor: 'boss', seq: C.seq.claws[int(r, 0, 1)] });
			hitMe(tn.at, r() < 0.3 ? 0 : int(r, 1, K.HIT_CAP));
			continue;
		}
		if (tn.kind === 'core') {
			const T = C.core.throw;
			steps.push({ at: tn.at, projectile: { id: C.spot.core, from: [clamp(core.c0[0], -2, 2), -1], to: core.c0, ...flightOf(T) } });
			continue;
		}
		const s = splashes.find(x => x.cast === tn.at);
		const end = s ? s.end : C.magic.base + C.magic.perTile * Math.max(1, cheb(source(at), at));
		const land = tn.at + Math.floor(end / 30);
		steps.push({ at: tn.at, actor: 'boss', seq: C.seq[tn.kind] });
		const M = C.magic;
		const flight = { delay: M.delay, cycles: end, startHeight: M.startHeight, slope: M.slope, progress: M.progress };
		if (!s) {
			steps.push({ at: tn.at, projectile: { id: C.spot[tn.kind], from: source(at), to: 'me', ticks: Math.ceil(end / 30), ...flight, endHeight: M.endHeight } });
			hitMe(land, r() < 0.2 ? 0 : int(r, 1, K.HIT_CAP));
			continue;
		}
		steps.push({ at: tn.at, projectile: { id: C.spot.aoe, from: source(at), to: s.at, ticks: Math.ceil(end / 30), ...flight, endHeight: 0 } });
		if (land >= loop) continue;
		steps.push({ at: land, mapAnim: { id: C.spot.splash, at: s.at, height: 0 } });
		for (const x of s.splits) {
			const S = C.split;
			steps.push({ at: land, projectile: { id: C.spot.aoe, from: s.at, to: x.at, ticks: Math.ceil(x.end / 30), delay: S.delay, cycles: x.end, startHeight: 0, endHeight: 0, slope: S.slope, progress: S.progress } });
			steps.push({ at: land, mapAnim: { id: C.spot.splash, at: x.at, height: 0, delay: x.end } });
		}
	}

	// The core: lands, jumps at him on its first beat, lands back on that tile, and he shoots it down.
	const actors = [];
	const skip = new Set();
	if (core) {
		const J = C.core.jump;
		actors.push({ id: 'core0', npc: C.core.npc, at: core.c0, hidden: true, fit: false });
		actors.push({ id: 'core1', npc: C.core.npc, at: core.target, hidden: true, fit: false });
		steps.push({ at: core.shown, show: ['core0'] });
		steps.push({ at: core.beat, actor: 'core0', seq: C.seq.coreJump });
		steps.push({ at: core.beat, projectile: { id: C.spot.core, from: core.c0, to: core.target, ...flightOf(J) } });
		steps.push({ at: core.beat + 1, hide: ['core0'] });
		steps.push({ at: core.back, show: ['core1'] });
		// His shot at it the tick it is back (he stood still the tick before), the kill as it lands; it goes 3 later.
		const shotAt = core.back;
		steps.push({ at: shotAt, actor: 'me', face: 'core1' });
		K.attack(steps, r, p, shotAt, loop, { foe: 'core1', amount: C.core.hp });
		const dead = shotAt + p.land;
		steps.push({ at: dead + C.core.gone, hide: ['core1'] });
		steps.push({ at: dead + 1, actor: 'me', face: 'boss' });
		for (let t = shotAt - p.speed + 1; t < shotAt + p.speed; t++) skip.add(t);
		// No siphon: he is 2 tiles off it from the tick it lands back until it dies.
	}
	const can = (t, u) => !melee || inReach(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can, skip })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const firstBig = turns.find(tn => tn.kind === 'aoe' || tn.kind === 'core');
	const open = firstBig ? Math.max(0, firstBig.at - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: 'magic', actors, sceneStart: open };
}
