// The Chaos Fanatic on the recap's boss cards: a random stretch of his fight each showing, on the game's clock (sim
// chaos-fanatic/data.ts, fight.ts, docs/bosses/chaos-fanatic.md; the wiki's numbers, most of the flights UNVERIFIED
// there for want of a recorded kill).
//
// He casts (811) every 2 ticks: 10 in 15 the red bolt (554, cycle 55 to 84 + 5 a tile, 168 -> 120, slope 11,
// progress 32; impact 305 on the player), blocked by Protect from Magic; 4 in 15 the explosion: three green orbs
// (551, cycle 55 to 115 + 5 a tile, slope 39) on the player's tile and two beside it in an L, bursting as they land
// (552 on the centre, 157 on the others), up to 31 to a player still on one, then 12 bolts before the next; 1 in 15
// the disarm, an orb at the player that puts his weapon in his inventory as it lands. The player steps off the
// explosion and wields his weapon again.
//
// Scene tiles: he stands on (0, -1); open ground all round.

import { attackTicks, dodgePath } from '../dodge.js';

const F = {
	speed: 2,
	seq: 811,
	bolt: { proj: 554, impact: 305, start: 55, base: 84, perTile: 5, sh: 168, eh: 120, slope: 11, progress: 32 },
	orb: { proj: 551, start: 55, base: 115, perTile: 5, sh: 168, eh: 120, slope: 39, progress: 32 },
	burst: { centre: 552, outer: 157 },
	ls: [
		[[1, 0], [0, 1]],
		[[0, -1], [1, 0]],
		[[-1, 0], [0, -1]],
		[[-1, 0], [0, 1]],
	],
	cooldown: 12,
	hit: [10, 22],
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const BOSS = [0, -1];
const inMelee = ([x, y]) => (y === 0 && x === 0) || (y === -1 && Math.abs(x) === 1);
const land = (f, at, from, to) => at + Math.max(1, Math.floor((f.base + f.perTile * cheb(from, to)) / 30));

export function chaosFanaticFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [0, 0] : [int(r, -4, 4), int(r, 2, 3)];
	const n = 14;
	const first = int(r, 1, 2);
	const loop = n * F.speed;
	// One explosion a loop (its cooldown is 12 casts), drawn early; a disarm now and then.
	const boom = int(r, 1, 4);
	const disarm = r() < 0.5 ? int(r, boom + 3, n - 4) : -1;
	const kinds = Array.from({ length: n }, (_, i) => (i === boom ? 'explosion' : i === disarm ? 'disarm' : 'bolt'));

	const tiles = [];
	for (let x = -6; x <= 6; x++) for (let y = melee ? 0 : 1; y <= (melee ? 2 : 4); y++) if (key([x, y]) !== key(BOSS)) tiles.push([x, y]);
	const idle = (k, u) => (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	let plan = dodgePath({ loop, home, tiles, danger: () => false, idle });
	// The explosion: on the tile he stood on at the cast and two beside it, bursting as they land.
	const at0 = first + boom * F.speed;
	const centre = plan.path[at0 - 1] || home;
	const turn = F.ls[int(r, 0, 3)];
	const blast = [centre, ...turn.map(([dx, dy]) => [centre[0] + dx, centre[1] + dy])].filter(u => key(u) !== key(BOSS));
	const boomLand = land(F.orb, at0, BOSS, centre);
	const danger = (k, u) => k === boomLand && blast.some(b => key(b) === key(u));
	const pinned = new Map(Array.from({ length: at0 + 1 }, (_, k) => [k, plan.path[k]]));
	const idle2 = (k, u) => (pinned.has(k) && key(pinned.get(k)) !== key(u) ? 1e5 : 0) + idle(k, u);
	plan = dodgePath({ loop, home, tiles, danger, idle: idle2 });
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, F.hit[0], F.hit[1]) } });

	const unarmed = new Set();
	const worn = Object.values(o.slots).filter(Boolean);
	const bare = Object.entries(o.slots).filter(([s, v]) => v && s !== 'weapon').map(([, v]) => v);
	kinds.forEach((k, i) => {
		const at = first + i * F.speed;
		steps.push({ at, actor: 'boss', seq: F.seq });
		if (k === 'explosion') {
			for (const u of blast) {
				const cycles = F.orb.base + F.orb.perTile * cheb(BOSS, centre);
				steps.push({
					at,
					actor: 'boss',
					projectile: { id: F.orb.proj, to: u, ticks: Math.ceil(cycles / 30), delay: F.orb.start, cycles, startHeight: F.orb.sh, endHeight: F.orb.eh, slope: F.orb.slope, progress: F.orb.progress },
				});
				if (boomLand < loop) steps.push({ at: boomLand, mapAnim: { id: key(u) === key(centre) ? F.burst.centre : F.burst.outer, at: u, height: 0 } });
			}
			return;
		}
		const f = k === 'bolt' ? F.bolt : F.orb;
		const me = tileAt(at);
		const cycles = f.base + f.perTile * cheb(BOSS, me);
		const l = land(f, at, BOSS, me);
		steps.push({
			at,
			actor: 'boss',
			projectile: { id: f === F.bolt ? F.bolt.proj : F.orb.proj, to: 'me', ticks: Math.ceil(cycles / 30), delay: f.start, cycles, startHeight: f.sh, endHeight: f.eh, slope: f.slope, progress: f.progress },
		});
		if (l >= loop) return;
		if (k === 'bolt') {
			steps.push({ at: l, actor: 'me', spot: { id: F.bolt.impact, height: 0 } });
			steps.push({ at: l, actor: 'me', hit: { amount: 0 } });
			return;
		}
		if (l + 3 < loop && o.slots.weapon) {
			const back = l + int(r, 1, 3);
			steps.push({ at: l, actor: 'me', wear: bare });
			steps.push({ at: back, actor: 'me', wear: worn });
			for (let t = l; t <= back; t++) unarmed.add(t);
		}
	});
	const can = (k, u) => !melee || inMelee(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can, skip: unarmed })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	return { loop, start: home, overhead: 'magic', actors: [], sceneStart: Math.max(0, at0 - int(r, 1, 2)) };
}
