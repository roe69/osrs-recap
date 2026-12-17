// The Abyssal Sire on the recap's boss cards: a random stage of the fight each showing, on the game's clock (sim
// abyssal-sire/data.ts, fight.ts, docs/bosses/abyssal-sire.md; numbers there are from recordings).
//
// Phase 1, on the throne (the slot's form, 5887): it casts every 7 ticks from the throne, a spawn (4530: the spawn
// 1274 from its middle, cycles 108 -> 120 + 30 a 2 tiles, 91 -> 0, landing 1-3 tiles from the player as npc 5916) or
// a miasma pool (4531: 1275 on his tile a tick on, hurting 3 x 3 round it 2, 3 and 4 ticks after that). His Shadow
// Barrage (10092, 383 on it) disorients it on the cast tick (5888) for 46 ticks; the tentacles (5912, 9 x 9) flop 3
// ticks on (7112, then the stunned 5913) and come back up (7114) as it wakes (4528, 5887). Meanwhile he shoots a
// respiratory system (5914, 2 x 2, 50 hp; a hit at least half his max): it leaves a tick after it dies and its vent
// (5915, 7102) stands there for 7 ticks.
// Phase 2, 10 tiles south of the throne (5890, stand 4533; the stage opens with it there): an attack every 7 ticks,
// with him in reach a jab (5366, 60%), a double flick (5755, 13%), a flick (5369, 11%) or a summon (16%: a pool, 5367,
// 3 in 4, else a spawn thrown with 7095); melee lands a tick on, 40% of it through Protect from Melee (jab and flick
// 15 -> 6, double flick 66 -> 26). A spawn attacks as it lands (4522, the rock 32 from cycle 20 to 60, 25 -> 65,
// slope 10, progress 64, a splat 2 ticks on, up to 9) and he kills it (death 4521).
// Left out: the walk off the throne and phase 3 at the room's centre (18 tiles south of the throne, past the stage's
// reach for scene tiles), its explosion and the grab (it comes only at a player attacking from out of reach).
//
// Scene tiles: the chamber seen from the south: x = map x - 3110, y = 4790 - map y. The throne is rows y -6..-1; the
// phase 2 spot is the offset [0, 10] (rows 4..9, its front row y 10); the floor (the cache collision, sim
// abyssal-sire.test.ts) reaches y 5..16. The south tentacles' middles are (8, 6) and (-9, 6), the east and west
// systems' (13, 10) and (-16, 10).

import { attackTicks, dodgePath } from '../dodge.js';

const S = {
	forms: { awake: 5887, stunned: 5888, p2: 5890 },
	seq: { wake: 4528, throneSpawn: 4530, throneMiasma: 4531, jab: 5366, miasma: 5367, flick: 5369, doubleFlick: 5755, spawnThrow: 7095 },
	speed: 7,
	p2: [0, 10],
	stun: 46,
	tentacle: { active: 5912, stunned: 5913, flop: 7112, unflop: 7114, after: 3, swap: 2 },
	lung: { npc: 5914, vent: 5915, ventSeq: 7102, ventLife: 7, hp: 50 },
	pool: { spot: 1275, gfx: 1, first: 2, pulses: 3, centre: [[8, 26], [6, 17], [1, 14]], ring: [1, 8] },
	spawn: { npc: 5916, attack: 4522, death: 4521, proj: 1274, start: 108, base: 120, startHeight: 91, endHeight: 0, slope: 5, rock: { id: 32, delay: 20, cycles: 60, startHeight: 25, endHeight: 65, slope: 10, progress: 64 }, max: 9 },
	melee: { jab: 6, flick: 6, doubleFlick: 26 },
	barrage: { seq: 10092, impact: 383, land: 2 },
};
// The floor (map rows y 4774-4785 open x, sim abyssal-sire.test.ts FLOOR).
const ROWS = {
	4785: [3108, 3111],
	4784: [3104, 3114],
	4783: [3104, 3115],
	4782: [3104, 3115],
	4781: [3103, 3118],
	4780: [3097, 3120],
	4779: [3105, 3120],
	4778: [3105, 3115],
	4777: [3107, 3114],
	4776: [3107, 3113],
	4775: [3107, 3113],
	4774: [3107, 3113],
};
const key = u => `${u[0]},${u[1]}`;
const FLOOR = Object.entries(ROWS).flatMap(([my, [x0, x1]]) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i - 3110, 4790 - Number(my)]));
// The tiles the player uses (tools/test-recap-fights.mjs).
export const sireArea = { x0: -13, x1: 10, y0: 5, y1: 16 };
const TENTACLES = [
	[8, 6],
	[-9, 6],
];
const LUNGS = [
	[13, 10],
	[-16, 10],
];

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const SIDE = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
];

export function sireFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// Phase 1 is fought with spells and a bow (the systems are out of melee reach); a melee player gets phase 2.
	const stage = melee || r() < 0.5 ? 'p2' : 'p1';
	const hazards = new Map();
	const fixed = new Map();
	const noShot = new Set();
	const blocked = new Map(); // tile key -> [from, to] ticks a spawn stands there
	const actors = [];
	let loop;
	const hurt = (t, u) => {
		const k = ((t % loop) + loop) % loop;
		if (!hazards.has(k)) hazards.set(k, new Set());
		hazards.get(k).add(key(u));
	};
	const floorSet = new Set(FLOOR.map(key));

	const front = [-2, -1, 0, 1, 2].map(x => [x, 10]);
	const home = stage === 'p2' ? (melee ? pick(r, front) : pick(r, FLOOR.filter(u => u[1] >= 11 && u[1] <= 12 && Math.abs(u[0]) <= 2))) : pick(r, FLOOR.filter(u => u[1] === 10 && Math.abs(u[0]) <= 2));
	const casts = []; // [tick, kind]
	let barrage = -1;
	if (stage === 'p2') {
		loop = S.speed * 6;
		const a0 = int(r, 1, 6);
		const kinds = Array.from({ length: 6 }, () => {
			const roll = r() * 100;
			return roll < 13 ? 'doubleFlick' : roll < 24 ? 'flick' : roll < 40 ? (r() < 0.75 ? 'pool' : 'spawn') : 'jab';
		});
		if (!kinds.some(k => k === 'pool' || k === 'spawn')) kinds[int(r, 1, 4)] = r() < 0.75 ? 'pool' : 'spawn';
		// (Not the last slot: its pool or spawn would still be running as the loop restarts with him on his tile.)
		if (kinds[5] === 'pool' || kinds[5] === 'spawn') kinds[5] = 'jab';
		// (A summon the turn after a spawn would land while he is still killing it; he stands for that.)
		for (let i = 1; i < 6; i++) if (kinds[i - 1] === 'spawn' && (kinds[i] === 'pool' || kinds[i] === 'spawn')) kinds[i] = 'jab';
		kinds.forEach((k, i) => casts.push([a0 + i * S.speed, k]));
		steps.push({ at: 0, actor: 'boss', form: S.forms.p2 });
		steps.push({ at: 0, actor: 'boss', move: { to: S.p2, exact: 30 } });
	} else {
		// Phase 1: a throne cast or two, his Barrage, the disorientation and the wake.
		barrage = int(r, 19, 22);
		loop = barrage + S.stun + int(r, 8, 10);
		casts.push([int(r, 2, 4), pick(r, ['pool', 'spawn'])]);
		casts.push([barrage + S.stun + 1, 'pool']);
	}
	const tileOf = plan => t => plan[((t % loop) + loop) % loop];

	const idle = (t, u) => {
		const f = fixed.get(t);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		const b = blocked.get(key(u));
		if (b && t >= b[0] && t <= b[1]) return 1e4;
		if (stage === 'p2' && melee) return front.some(f2 => key(f2) === key(u)) ? 0 : 1;
		return 0.15 * cheb(u, home);
	};
	const danger = (t, u) => hazards.get(t)?.has(key(u)) === true;
	const planOnce = () => dodgePath({ loop, home, tiles: FLOOR, danger, idle });

	// Phase 1: he stands to cast the Barrage, then shoots the east system from beside the room's east wall.
	let lungDies = -1;
	if (stage === 'p1') {
		for (const k of [barrage - 1, barrage, barrage + 1]) fixed.set(k, home);
		for (const k of [barrage - 1, barrage, barrage + 1, barrage + 2]) noShot.add(k);
		const spot = pick(r, [
			[9, 11],
			[10, 11],
			[10, 10],
		]);
		const shot1 = barrage + 8;
		const shot2 = shot1 + p.speed;
		for (let k = shot1 - 1; k <= shot2 + 1; k++) fixed.set(k, spot);
		for (let k = barrage + 3; k <= shot2 + p.speed; k++) noShot.add(k);
		steps.push({ at: barrage, actor: 'me', seq: S.barrage.seq });
		steps.push({ at: barrage + S.barrage.land, actor: 'boss', by: 'me', spot: { id: S.barrage.impact, height: 0 } });
		steps.push({ at: barrage + S.barrage.land, actor: 'boss', by: 'me', hit: { amount: int(r, 10, 30) } });
		steps.push({ at: barrage, actor: 'boss', form: S.forms.stunned });
		steps.push({ at: barrage + S.stun, actor: 'boss', form: S.forms.awake, seq: S.seq.wake });
		// The east system: two hits of at least half his max kill it.
		actors.push({ id: 'lung0', npc: S.lung.npc, at: LUNGS[0], fit: false, anyTile: true });
		actors.push({ id: 'lung1', npc: S.lung.npc, at: LUNGS[1], fit: false, anyTile: true });
		actors.push({ id: 'vent', npc: S.lung.vent, at: LUNGS[0], hidden: true, fit: false, anyTile: true });
		const first = int(r, 20, 30);
		for (const [t, amount] of [
			[shot1, first],
			[shot2, S.lung.hp - first],
		]) {
			steps.push({ at: t, actor: 'me', face: 'lung0' });
			K.attack(steps, r, p, t, loop, { foe: 'lung0', amount });
		}
		lungDies = shot2 + p.land;
		steps.push({ at: lungDies + 1, hide: ['lung0'] });
		steps.push({ at: lungDies + 2, show: ['vent'] });
		steps.push({ at: lungDies + 2, actor: 'vent', seq: S.lung.ventSeq });
		steps.push({ at: lungDies + 2 + S.lung.ventLife, hide: ['vent'] });
		steps.push({ at: shot2 + p.speed, actor: 'me', face: 'boss' });
		// The south tentacles flop and come back up with it.
		TENTACLES.forEach((at, i) => {
			const T = S.tentacle;
			actors.push({ id: `tent${i}`, npc: T.active, at, fit: false, anyTile: true, face: 'me' });
			actors.push({ id: `tentS${i}`, npc: T.stunned, at, hidden: true, fit: false, anyTile: true });
			steps.push({ at: barrage + T.after, actor: `tent${i}`, seq: T.flop });
			steps.push({ at: barrage + T.after + T.swap, hide: [`tent${i}`], show: [`tentS${i}`] });
			steps.push({ at: barrage + S.stun, actor: `tentS${i}`, seq: T.unflop });
			steps.push({ at: barrage + S.stun + T.swap, hide: [`tentS${i}`], show: [`tent${i}`] });
		});
	} else {
		TENTACLES.forEach((at, i) => actors.push({ id: `tent${i}`, npc: S.tentacle.stunned, at, fit: false, anyTile: true }));
	}

	// The pools first (they hurt where he stood), then the spawns (they land beside where he stands).
	let plan = planOnce().path;
	for (const [t, kind] of casts.filter(c => c[1] === 'pool')) {
		const tile = tileOf(plan)(t - 1);
		fixed.set((t - 1 + loop) % loop, tile);
		steps.push({ at: t % loop, actor: 'boss', seq: stage === 'p2' ? S.seq.miasma : S.seq.throneMiasma });
		const gfx = t + S.pool.gfx;
		steps.push({ at: gfx % loop, mapAnim: { id: S.pool.spot, at: tile, height: 0 } });
		for (let k = 0; k < S.pool.pulses; k++) for (const u of FLOOR.filter(v => cheb(v, tile) <= 1)) hurt(gfx + S.pool.first + k, u);
		plan = planOnce().path;
	}
	casts
		.filter(c => c[1] === 'spawn')
		.forEach(([t, kind], i) => {
			const id = `spawn${i}`;
			const his = tileOf(plan)(t - 1);
			const land = pick(
				r,
				SIDE.map(([dx, dy]) => [his[0] + dx, his[1] + dy]).filter(u => floorSet.has(key(u))),
			);
			const mid = stage === 'p2' ? [S.p2[0], S.p2[1] - 3.5] : [0, -3.5];
			const d = Math.max(1, Math.round(cheb(land, mid)));
			const end = S.spawn.base + 30 * Math.ceil(d / 2);
			const add = t + Math.floor(end / 30);
			const kill = add + 1;
			steps.push({ at: t % loop, actor: 'boss', seq: stage === 'p2' ? S.seq.spawnThrow : S.seq.throneSpawn });
			steps.push({ at: t % loop, actor: 'boss', projectile: { id: S.spawn.proj, to: land, ticks: Math.ceil(end / 30), delay: S.spawn.start, cycles: end, startHeight: S.spawn.startHeight, endHeight: S.spawn.endHeight, slope: S.spawn.slope, progress: 0 } });
			actors.push({ id, npc: S.spawn.npc, at: land, hidden: true, fit: false, face: 'me' });
			steps.push({ at: add % loop, show: [id] });
			// It throws its rock as it lands; he turns and kills it (one hit takes its 15).
			const R = S.spawn.rock;
			steps.push({ at: add % loop, actor: id, seq: S.spawn.attack, projectile: { id: R.id, to: 'me', ticks: 2, delay: R.delay, cycles: R.cycles, startHeight: R.startHeight, endHeight: R.endHeight, slope: R.slope, progress: R.progress } });
			steps.push({ at: (add + 2) % loop, actor: 'me', hit: { amount: int(r, 0, S.spawn.max) } });
			for (let k = t - 1; k <= kill + 1; k++) fixed.set(k % loop, his);
			for (let k = t; k <= kill + p.speed; k++) noShot.add(k % loop);
			blocked.set(key(land), [t, kill + p.land + 2]);
			steps.push({ at: kill % loop, actor: 'me', face: id });
			K.attack(steps, r, p, kill % loop, loop, { foe: id, amount: int(r, 15, 30) });
			steps.push({ at: (kill + p.land) % loop, actor: id, seq: S.spawn.death });
			steps.push({ at: (kill + p.land + 2) % loop, hide: [id] });
			steps.push({ at: (kill + p.speed) % loop, actor: 'me', face: 'boss' });
		});
	const final = dodgePath({ loop, home, tiles: FLOOR, danger, idle });
	for (const m of final.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of final.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 1, 14) } });

	// Phase 2's melee: a splat a tick on, under Protect from Melee (held all fight).
	for (const [t, kind] of casts) {
		if (kind === 'pool' || kind === 'spawn') continue;
		steps.push({ at: t % loop, actor: 'boss', seq: S.seq[kind] });
		steps.push({ at: (t + 1) % loop, actor: 'me', hit: { amount: int(r, 0, S.melee[kind]) } });
	}
	// His attacks on the Sire (in phase 1 only while it is awake and he is out of the way: none).
	const reach = (t, u) => (stage === 'p2' ? !melee || front.some(f => key(f) === key(u)) : false);
	const can = (t, u) => reach(t, u) && !noShot.has(t) && !noShot.has(t + 1);
	for (const a of attackTicks({ path: final.path, moves: final.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	for (const s of steps) if (s.at >= loop) s.at %= loop;
	const open = stage === 'p1' ? int(r, barrage - 4, barrage + 1) : int(r, 0, 6);
	return { loop, start: home, overhead: 'melee', actors, sceneStart: open };
}
