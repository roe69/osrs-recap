// The Nightmare and Phosani's Nightmare on the recap's boss cards: a random stage of the fight each showing, on the
// game's clock (sim nightmare/ and phosani/ data.ts, fight.ts, docs/bosses/nightmare.md, phosani.md; numbers there are
// from recordings).
//
// She takes a turn every 6 ticks: magic (8595, 1764 leaving 90 cycles in, 30 more plus the tile gap, 1765 on him) or
// ranged (8596, 1766, 20 more), both hitting 4 ticks on, or her swing (8594, 2 on) at a player beside her now and then.
// He switches his protection prayer to each attack as she starts it. Specials played here, each a turn of hers:
// - grasping claws (8598): a claw (1767) on a tile of every 3 x 3 block of the floor, on his own tile in his block, up
//   4 ticks later for whoever still stands there (Phosani: his tile and others near him, a set every 5 ticks during her
//   spores);
// - husks (8605): a bolt (1781) 2 ticks on, two husks rise beside him 4 on and hold him in a trance until both fall
//   (magic husk 1776 / 1777 from 3 ticks after it rises, ranged 1778 from 5, every 4 / 6); he kills both;
// - parasite (8606): 1770 at him, infected 5 ticks on, the (weakened, he has drunk his cure) parasite bursts out 21
//   later and he kills it;
// - curse (8599): from 2 ticks on for 33 the prayer he clicks blocks the next style round (Magic stops missiles,
//   Missiles melee, Melee magic), so he clicks the one before;
// - spores (8600): a layout of spores (37738, armed 37739 5 ticks on) he keeps a tile clear of until they burst at 30.
// Not played: corpse flowers and surge (she leaves her tile), the totems and sleepwalkers (her weak and blast forms).
//
// Scene tiles (viewed from the south): x = map x - 3872, y = 9948 - map y; her 5 x 5 is x -2..2, y -5..-1.

import { attackTicks, dodgePath } from '../dodge.js';

const M = {
	gap: 6,
	seq: { magic: 8595, ranged: 8596, melee: 8594, claws: 8598, husks: 8605, parasite: 8606, curse: 8599, spores: 8600 },
	shot: { magic: { proj: 1764, impact: 1765, land: 30 }, ranged: { proj: 1766, land: 20 }, delay: 90, startHeight: 344, endHeight: 124, slope: 14, progress: 96 },
	hit: { magic: 4, ranged: 4, melee: 2 },
	next: { claws: 9, husks: 6, parasite: 6, curse: 6, spores: 6 },
	claw: { spot: 1767, up: 4, block: { x: 3862, y: 9941, size: 3 }, runEvery: 5, runSets: 6 },
	husk: {
		npc: { nightmare: { magic: 9454, ranged: 9455 }, phosani: { magic: 9466, ranged: 9467 } },
		bolt: { id: 1781, delay: 0, cycles: 60, startHeight: 316, endHeight: 124, slope: 6, progress: 0 },
		boltAt: 2,
		rise: 4,
		first: { magic: 3, ranged: 5 },
		every: { nightmare: 4, phosani: 6 },
		seq: { rise: 8567, magic: 8565, ranged: 8564, death: 8566 },
		shot: {
			magic: { id: 1776, impact: 1777, delay: 60, cycles: 67, startHeight: 108, endHeight: 104, slope: 2, progress: 20 },
			ranged: { id: 1778, delay: 46, cycles: 60, startHeight: 92, endHeight: 104, slope: 0, progress: 20 },
		},
		hp: 20,
		gone: 2,
	},
	parasite: {
		npc: { nightmare: 9453, phosani: 9469 },
		flight: { id: 1770, delay: 10, cycles: 90, startHeight: 316, endHeight: 124, slope: 6, progress: 0 },
		infect: 5,
		burst: 21,
		damage: { nightmare: [5, 6], phosani: [3, 10] },
		hp: { nightmare: 40, phosani: 55 },
		seq: { rise: 8561, death: 8559 },
		gone: 2,
	},
	curse: { start: 2, lasts: 33 },
	spores: {
		loc: { growing: 37738, armed: 37739 },
		planted: 1,
		armed: 5,
		end: 30,
		clawsAfter: 6,
		layouts: [
			[[3863, 9951], [3866, 9948], [3866, 9954], [3869, 9945], [3869, 9957], [3870, 9949], [3870, 9953], [3872, 9942], [3872, 9960], [3874, 9949], [3874, 9953], [3875, 9945], [3875, 9957], [3878, 9948], [3878, 9954], [3881, 9951]],
			[[3864, 9951], [3867, 9946], [3867, 9956], [3869, 9951], [3872, 9943], [3872, 9948], [3872, 9954], [3872, 9959], [3875, 9951], [3877, 9946], [3877, 9956], [3880, 9951]],
			[[3864, 9946], [3864, 9956], [3866, 9951], [3867, 9943], [3867, 9959], [3868, 9947], [3868, 9955], [3872, 9945], [3872, 9951], [3872, 9957], [3876, 9947], [3876, 9955], [3877, 9943], [3877, 9959], [3878, 9951], [3880, 9946], [3880, 9956]],
			[[3864, 9947], [3864, 9955], [3866, 9951], [3868, 9943], [3868, 9959], [3869, 9948], [3869, 9954], [3872, 9945], [3872, 9951], [3872, 9957], [3875, 9948], [3875, 9954], [3876, 9943], [3876, 9959], [3878, 9951], [3880, 9947], [3880, 9955]],
		],
	},
	melee: { nightmare: 18 / 196, phosani: 0.06 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const scene = ([x, y]) => [x - 3872, 9948 - y];
const map = ([x, y]) => [x + 3872, 9948 - y];
// The dream's floor (nightmare/data.ts onFloor), in map tiles.
const onFloor = ([x, y]) =>
	(y >= 9945 && y <= 9957 && x >= 3863 && x <= 3881) ||
	(y >= 9942 && y <= 9960 && x >= 3866 && x <= 3878) ||
	((y === 9941 || y === 9961) && x >= 3870 && x <= 3874);
const under = ([x, y]) => Math.abs(x) <= 2 && y >= -5 && y <= -1;
const inReach = ([x, y]) => y === 0 && Math.abs(x) <= 2;
const PRAY = { magic: 'magic', ranged: 'missiles', melee: 'melee' };
// Cursed: the prayer to click so it stops `style` (her curse moves each one round a place).
const CURSED = { magic: 'melee', ranged: 'magic', melee: 'missiles' };

export function nightmareFight(steps, r, o, slot, K) {
	const who = slot === 'phosani' ? 'phosani' : 'nightmare';
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// A scythe's sweep lands only once on a one-tile husk or parasite.
	const one = { ...p, sweep: false };
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 2, 3)];
	const tiles = [];
	for (let x = -8; x <= 8; x++) for (let y = 0; y <= 4; y++) if (onFloor(map([x, y]))) tiles.push([x, y]);
	// The stage: one special of the fight, claws on another turn now and then.
	const pool = who === 'phosani' ? ['husks', 'parasite', 'spores', 'curse'] : ['husks', 'parasite', 'curse', 'spores'];
	const special = pool[Math.floor(r() * pool.length)];
	const lasts = {
		husks: M.husk.rise + 4 + 2 * p.speed + p.land + M.husk.gone,
		parasite: M.parasite.infect + M.parasite.burst + 2 * p.speed + p.land + M.parasite.gone,
		curse: M.curse.start + M.curse.lasts,
		spores: M.spores.end + 1,
	}[special];
	const first = int(r, 1, 3);
	const turns = [{ at: first, kind: 'attack' }];
	let t = first + M.gap;
	turns.push({ at: t, kind: special });
	const specialAt = t;
	t += M.next[special];
	while (t - first < specialAt + lasts + 2 || turns.length < 6) {
		turns.push({ at: t, kind: 'attack' });
		t += M.gap;
	}
	const loop = t - first;
	// Claws on one turn clear of the special (never the turn after it), half the time; Phosani's spores bring a run.
	const free = turns.map((x, i) => i).filter(i => turns[i].kind === 'attack' && i !== 2 && i > 0 && turns[i].at + M.claw.up + 1 < loop && (special === 'curse' || turns[i].at > specialAt + lasts));
	if (special !== 'husks' && special !== 'spores' && r() < 0.6 && free.length) turns[free[Math.floor(r() * free.length)]].kind = 'claws';

	// The walk: off claw portals and spores, held in a husk trance.
	const fixed = new Map();
	const portals = [];
	const spores = [];
	const danger = (k, u) =>
		portals.some(c => k === c.hit && c.tiles.has(key(u))) || spores.some(s => k > s.armed && k <= s.end && s.tiles.some(v => cheb(v, u) <= 1));
	const idle = (k, u) => {
		const f = fixed.get(k);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee ? (inReach(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	const tileAt = k => (k <= 0 ? home : plan.path[Math.min(k - 1, loop - 1)]);
	const clawSet = (at, run) => {
		const me = tileAt(at);
		const set = new Set();
		if (who === 'phosani') {
			set.add(key(me));
			for (const u of tiles) if (key(u) !== key(me) && r() < (cheb(u, me) <= 2 ? 0.4 : 0.09)) set.add(key(u));
		} else {
			const B = M.claw.block;
			const [mx, my] = map(me);
			for (let bx = B.x; bx <= 3881; bx += B.size)
				for (let by = B.y; by <= 9961; by += B.size) {
					const inBlock = mx >= bx && mx < bx + B.size && my >= by && my < by + B.size;
					const floor = [];
					for (let x = bx; x < bx + B.size; x++) for (let y = by; y < by + B.size; y++) if (onFloor([x, y])) floor.push([x, y]);
					const q = inBlock ? [mx, my] : floor[Math.floor(r() * floor.length)];
					if (q && !under(scene(q))) set.add(key(scene(q)));
				}
		}
		fixed.set(at - 1, me);
		portals.push({ at, hit: at + M.claw.up, tiles: set, run });
		plan = dodgePath({ loop, home, tiles, danger, idle });
	};
	let sporeSet = null;
	for (const tn of turns) {
		if (tn.kind === 'claws') clawSet(tn.at);
		if (tn.kind === 'husks') {
			const me = tileAt(tn.at);
			tn.tile = me;
			for (let k = tn.at - 1; k < tn.at + lasts && k < loop; k++) fixed.set(k, me);
			plan = dodgePath({ loop, home, tiles, danger, idle });
		}
		if (tn.kind === 'parasite') {
			const me = tileAt(tn.at + M.parasite.infect + M.parasite.burst);
			tn.tile = me;
			for (let k = tn.at + M.parasite.infect + M.parasite.burst - 1; k < tn.at + lasts && k < loop; k++) fixed.set(k, me);
			plan = dodgePath({ loop, home, tiles, danger, idle });
		}
		if (tn.kind === 'spores') {
			const lay = M.spores.layouts[Math.floor(r() * M.spores.layouts.length)].map(scene);
			sporeSet = { at: tn.at, armed: tn.at + M.spores.armed, end: tn.at + M.spores.end, tiles: lay };
			spores.push(sporeSet);
			plan = dodgePath({ loop, home, tiles, danger, idle });
			// Phosani brings a run of claws with them, a set every 5 ticks.
			if (who === 'phosani') for (let i = 0; i < M.claw.runSets; i++) {
				const at = tn.at + M.spores.clawsAfter + i * M.claw.runEvery;
				if (at + M.claw.up < loop) clawSet(at, true);
			}
		}
	}
	const path = plan.path;
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	const hitTicks = new Set();
	const hitMe = (k, amount, by) => {
		if (k >= loop || hitTicks.has(k)) return;
		hitTicks.add(k);
		steps.push({ at: k, actor: 'me', hit: { amount }, ...(by ? { by } : {}) });
	};
	for (const h of plan.hits) hitMe(h, int(r, 20, K.HIT_CAP));

	const cursed = special === 'curse' ? [specialAt + M.curse.start, specialAt + M.curse.start + M.curse.lasts] : null;
	const isCursed = k => cursed && k >= cursed[0] && k < cursed[1];
	const actors = [];
	const locs = [];
	const skip = new Set();
	const overheads = [];
	let firstStyle = null;
	for (const tn of turns) {
		const at = tileAt(tn.at);
		if (tn.kind === 'attack') {
			const style = melee && inReach(at) && r() < M.melee[who] * 3 ? 'melee' : r() < 0.5 ? 'magic' : 'ranged';
			firstStyle ??= style;
			steps.push({ at: tn.at, actor: 'boss', seq: M.seq[style] });
			const land = tn.at + M.hit[style];
			// His prayer follows her animation: up the tick after she starts it.
			overheads.push([tn.at + 1, isCursed(tn.at + 1) ? CURSED[style] : PRAY[style]]);
			if (style !== 'melee') {
				const S = M.shot[style];
				const cycles = M.shot.delay + S.land + Math.max(1, cheb(at, [0, -3]) - 2);
				steps.push({ at: tn.at, actor: 'boss', projectile: { id: S.proj, to: 'me', ticks: Math.ceil(cycles / 30), delay: M.shot.delay, cycles, startHeight: M.shot.startHeight, endHeight: M.shot.endHeight, slope: M.shot.slope, progress: M.shot.progress } });
				if (S.impact && land < loop) steps.push({ at: land, actor: 'me', spot: { id: S.impact, height: 0 } });
			}
			// Blocked by the right prayer (the Nightmare lets a fifth through).
			hitMe(land, who === 'phosani' ? 0 : r() < 0.4 ? 0 : int(r, 1, 6));
			continue;
		}
		if (tn.kind === 'claws' || tn.kind === 'curse') steps.push({ at: tn.at, actor: 'boss', seq: M.seq[tn.kind] });
		if (tn.kind === 'husks') {
			const H = M.husk;
			steps.push({ at: tn.at, actor: 'boss', seq: M.seq.husks });
			steps.push({ at: tn.at + H.boltAt, actor: 'boss', projectile: { ticks: 2, ...H.bolt, to: 'me' } });
			const sides = K.shuffled(
				[[-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1]].map(([dx, dy]) => [tn.tile[0] + dx, tn.tile[1] + dy]).filter(u => !under(u) && u[1] >= -1 && onFloor(map(u))),
				r,
			).slice(0, 2);
			const rise = tn.at + H.rise;
			const kills = [rise + 1, rise + 1 + p.speed];
			['magic', 'ranged'].forEach((style, i) => {
				const id = `husk${i}`;
				actors.push({ id, npc: H.npc[who][style], at: sides[i], hidden: true, fit: false, face: 'me' });
				steps.push({ at: rise, show: [id] });
				steps.push({ at: rise, actor: id, seq: H.seq.rise });
				const dead = kills[i] + p.land;
				for (let k = rise + H.first[style]; k + 2 < dead; k += H.every[who]) {
					const S = H.shot[style];
					steps.push({ at: k, actor: id, seq: H.seq[style] });
					steps.push({ at: k, actor: id, projectile: { ticks: Math.ceil(S.cycles / 30), to: 'me', ...S, impact: undefined } });
					if (S.impact) steps.push({ at: k + 2, actor: 'me', spot: { id: S.impact, height: 0 } });
					hitMe(k + 2, int(r, 0, 9), id);
				}
				steps.push({ at: kills[i], actor: 'me', face: id });
				K.attack(steps, r, one, kills[i], loop, { foe: id, amount: H.hp });
				steps.push({ at: dead, actor: id, seq: H.seq.death });
				steps.push({ at: dead + H.gone, hide: [id] });
			});
			steps.push({ at: kills[1] + p.land + 1, actor: 'me', face: 'boss' });
			for (let k = tn.at - p.speed + 1; k <= kills[1] + p.land; k++) skip.add(k);
		}
		if (tn.kind === 'parasite') {
			const P = M.parasite;
			steps.push({ at: tn.at, actor: 'boss', seq: M.seq.parasite });
			steps.push({ at: tn.at, actor: 'boss', projectile: { ticks: 3, ...P.flight, to: 'me' } });
			const out = tn.at + P.infect + P.burst;
			const spot = [[-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => [tn.tile[0] + dx, tn.tile[1] + dy]).find(u => !under(u) && u[1] >= 0 && onFloor(map(u)));
			actors.push({ id: 'parasite', npc: P.npc[who], at: spot, hidden: true, fit: false, face: 'me' });
			steps.push({ at: out, show: ['parasite'] });
			steps.push({ at: out, actor: 'parasite', seq: P.seq.rise });
			hitMe(out, int(r, P.damage[who][0], P.damage[who][1]), 'parasite');
			const kills = [out + 1, out + 1 + p.speed];
			const parts = [Math.floor(P.hp[who] / 2), P.hp[who] - Math.floor(P.hp[who] / 2)];
			steps.push({ at: kills[0], actor: 'me', face: 'parasite' });
			kills.forEach((k, i) => K.attack(steps, r, one, k, loop, { foe: 'parasite', amount: parts[i] }));
			const dead = kills[1] + p.land;
			steps.push({ at: dead, actor: 'parasite', seq: P.seq.death });
			steps.push({ at: dead + P.gone, hide: ['parasite'] });
			steps.push({ at: dead + 1, actor: 'me', face: 'boss' });
			for (let k = out - p.speed + 1; k <= dead; k++) skip.add(k);
		}
		if (tn.kind === 'spores') {
			const S = M.spores;
			steps.push({ at: tn.at, actor: 'boss', seq: M.seq.spores });
			const grow = [];
			const armed = [];
			sporeSet.tiles.forEach((u, i) => {
				grow.push(`grow${i}`);
				armed.push(`spore${i}`);
				locs.push({ id: `grow${i}`, loc: S.loc.growing, at: u, rotation: 0, hidden: true, fit: false });
				locs.push({ id: `spore${i}`, loc: S.loc.armed, at: u, rotation: 0, hidden: true, fit: false });
			});
			steps.push({ at: tn.at + S.planted, show: grow });
			steps.push({ at: tn.at + S.armed, hide: grow });
			steps.push({ at: tn.at + S.armed, show: armed });
			steps.push({ at: Math.min(loop - 1, tn.at + S.end), hide: armed });
		}
	}
	for (const c of portals) {
		steps.push(...[...c.tiles].map(k => ({ at: c.at, mapAnim: { id: M.claw.spot, at: k.split(',').map(Number), height: 0 } })));
		if (c.run && c.at === Math.min(...portals.filter(x => x.run).map(x => x.at))) steps.push({ at: c.at, actor: 'boss', seq: M.seq.claws });
	}
	// The prayer he holds when the loop opens is the one he ends it on.
	const last = overheads.length ? overheads[overheads.length - 1][1] : PRAY[firstStyle || 'magic'];
	for (const [k, s] of overheads) if (k < loop) steps.push({ at: k, actor: 'me', overhead: s });
	const can = (k, u) => !melee || inReach(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can, skip })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const open = Math.max(0, specialAt - int(r, 2, 4));
	return { loop, start: home, overhead: last, actors, locs, sceneStart: open };
}
