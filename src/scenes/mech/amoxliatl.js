// Amoxliatl on the recap's boss cards: a random stage of her fight each showing, on the game's clock (sim
// amoxliatl/data.ts, fight.ts, docs/bosses/amoxliatl.md; numbers there are from recordings).
//
// Her standard attack every 8 ticks (11530): a magic hit on the tick (0 through Protect from Magic) and the spike
// graphic (2942) on the tile the player stood on, seven of the eight round it and a share of the floor 2-6 out (never
// a pool); 3 ticks on the spikes rise (6-15 on whoever ended the tick before on one) and an icy pool (loc 54279)
// forms on the tile he stood on as she attacked, hurting 6-10 each tick he ends on it from 3 ticks after. After 2-4
// standard attacks a special, Icicle Crash and Unstable Ice in turn. Icicle Crash (11531, 8 after the attack before):
// his prayers go off, her shard (2936, cycles 50 to 150, slope 128, progress 83, 448 -> 0) lands 5 ticks on (2935,
// 0 with Protect from Magic back up: players click it again 1-4 ticks after), her next attack 9 after. Unstable Ice
// (11533, 9 after the attack before): 1-4 shards (cycles 50 to 90, slope 255) at tiles an even number of tiles from
// him on each axis, at most 4 out, the blocks (13688) up 3 ticks on (11536), her next attack 7 after; left alone she
// shatters them (11534, on her attack turn 12 after they land) and they burst 2 ticks later (11035) into pools on
// every floor tile within 2 steps, healing her 16-25 each; her next attack 6 after the shatter. She steps after a
// player 3 or more tiles from her, so he keeps within 2 of her, dodging the spikes and keeping off the pools.
// Not shown: breaking the blocks (every player leaves them to burst here).
//
// Scene tiles, seen from the east (where the way in is): x = map y - 4511, y = map x - 1365; her 3 x 3 is x -1..1,
// y -3..-1, and the octagon platform is |x| <= 6, |y| <= 6, |x| + |y| <= 8 round (0, 0).

import { attackTicks, dodgePath } from '../dodge.js';

const A = {
	speed: 8,
	seq: { attack: 11530, point: 11531, summon: 11533, shatter: 11534, iceSpawn: 11536, iceBurst: 11035 },
	npc: { ice: 13688 },
	loc: { pool: 54279 },
	spot: { spikes: 2942, shard: 2936, impact: 2935 },
	spikeDelay: 3,
	rings: [1, 7 / 8, 0.23, 0.23, 0.33, 0.32, 0.34],
	poolActive: 3,
	icicle: { land: 5, next: 9, cycles: 150, delay: 50, slope: 128, progress: 83, sh: 448, eh: 0 },
	unstable: { late: 1, next: 7, lands: 3, cycles: 90, delay: 50, slope: 255, progress: 83, sh: 448, eh: 0, shatter: 12, burst: 14, gone: 15, after: 6 },
	dmg: { spike: [6, 15], pool: [6, 10], heal: [16, 25] },
};
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const key = u => `${u[0]},${u[1]}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const onPlatform = ([x, y]) => Math.abs(x) <= 6 && Math.abs(y) <= 6 && Math.abs(x) + Math.abs(y) <= 8;
const onHer = ([x, y]) => Math.abs(x) <= 1 && y >= -3 && y <= -1;
// Within 2 of her body (she walks after a player further off) and on the platform's near side.
const TILES = [];
for (let y = -2; y <= 1; y++) for (let x = -3; x <= 3; x++) if (!onHer([x, y])) TILES.push([x, y]);
const reach = ([x, y]) => (y === 0 && Math.abs(x) <= 1) || (Math.abs(x) === 2 && y >= -2 && y <= -1);

export function amoxliatlFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// Her turns: a standard attacks, Icicle Crash, b standard attacks, Unstable Ice (the shatter on her turn after it).
	const a = int(r, 2, 4);
	const b = int(r, 2, 4);
	const turns = [];
	let t = 0;
	for (let i = 0; i < a; i++, t += A.speed) turns.push({ at: t, kind: 'std' });
	turns.push({ at: t, kind: 'icicle' });
	t += A.icicle.next;
	for (let i = 0; i < b; i++, t += A.speed) turns.push({ at: t, kind: 'std' });
	t += A.unstable.late;
	const U = t;
	turns.push({ at: U, kind: 'unstable' });
	turns.push({ at: U + A.unstable.next, kind: 'std' });
	turns.push({ at: U + A.unstable.lands + A.unstable.shatter, kind: 'shatter' });
	const loop = U + A.unstable.lands + A.unstable.shatter + A.unstable.after;
	// The loop opens at a drawn turn of the cycle (one that keeps the blocks' life inside the loop).
	const wrap = x => ((x % loop) + loop) % loop;
	const life = A.unstable.lands + A.unstable.gone;
	const starts = turns.filter(u => wrap(U - u.at + 1) + life < loop);
	const shift = starts[int(r, 0, starts.length - 1)].at;
	for (const u of turns) u.at = wrap(u.at - shift + 1);
	turns.sort((x, y) => x.at - y.at);
	const stdTicks = turns.filter(u => u.kind === 'std').map(u => u.at);
	const home = melee ? [int(r, -1, 1), 0] : [r() < 0.5 ? -3 : 3, int(r, 0, 1)];
	// Pools from earlier in the fight (where he stood then), standing all loop: 2-6, off his home.
	const old = new Map();
	const near = K.shuffled(
		TILES.filter(u => !same(u, home) && cheb(u, home) >= 1),
		r,
	).slice(0, int(r, 2, 6));
	for (const u of near) old.set(key(u), -99);
	// Pools by tile: the tick each formed (planned with the spikes in order, as he meets them).
	const pools = new Map(old);
	const spikesOf = new Map();
	const poolDanger = (x, u) => {
		const f = pools.get(key(u));
		return f !== undefined && (f < 0 || (x >= f + A.poolActive && f <= x));
	};
	const danger = (x, u) => {
		if (poolDanger(x, u)) return true;
		for (const [T, tiles] of spikesOf) if (x === wrap(T + A.spikeDelay) && tiles.has(key(u))) return true;
		return false;
	};
	const idle = (x, u) => (melee ? (reach(u) ? 0 : 1) : same(u, home) ? 0 : 1);
	let plan = dodgePath({ loop, home, tiles: TILES, danger, idle });
	// Each standard attack in turn: spikes round where he stood, the pool where he stood (no pool on a pool).
	for (const T of stdTicks) {
		const at = plan.path[wrap(T - 1)];
		const tiles = new Set();
		for (let dx = -6; dx <= 6; dx++)
			for (let dy = -6; dy <= 6; dy++) {
				const u = [at[0] + dx, at[1] + dy];
				const ring = cheb(u, at);
				if (!onPlatform(u) || pools.has(key(u))) continue;
				if (ring === 0 || ring >= 2 ? r() < A.rings[ring] : true) tiles.add(key(u));
			}
		// One of the eight round him stays clear.
		const round = [...tiles].filter(k => cheb(k.split(',').map(Number), at) === 1);
		if (round.length) tiles.delete(round[int(r, 0, round.length - 1)]);
		spikesOf.set(T, tiles);
		if (!pools.has(key(at))) pools.set(key(at), wrap(T + A.spikeDelay));
		plan = dodgePath({ loop, home, tiles: TILES, danger, idle });
	}
	// Unstable Ice: blocks round where he stands as she summons (he stays there), their bursts' pools on every floor
	// tile within 2 steps of each.
	const ice = turns.find(u => u.kind === 'unstable');
	const iceAt = plan.path[ice.at];
	const spots = [];
	for (const dx of [-4, -2, 0, 2, 4])
		for (const dy of [-4, -2, 0, 2, 4]) {
			const v = [iceAt[0] + dx, iceAt[1] + dy];
			if ((dx || dy) && onPlatform(v) && !onHer(v)) spots.push(v);
		}
	const blocks = K.shuffled(spots, r).slice(0, int(r, 1, 4));
	const burstAt = wrap(ice.at + A.unstable.lands + A.unstable.burst);
	for (const v of blocks)
		for (let dx = -2; dx <= 2; dx++)
			for (let dy = -2; dy <= 2; dy++) {
				const w = [v[0] + dx, v[1] + dy];
				if (Math.abs(dx) + Math.abs(dy) > 2 || !onPlatform(w) || onHer(w) || pools.has(key(w))) continue;
				pools.set(key(w), burstAt);
			}
	// No spike on a pool standing as she attacks (the bursts' pools included).
	for (const [T, tiles] of spikesOf)
		for (const k of [...tiles]) {
			const f = pools.get(k);
			if (f !== undefined && (f < 0 || f <= T)) tiles.delete(k);
		}
	const fixed = danger;
	plan = dodgePath({ loop, home, tiles: TILES, danger: (x, u) => fixed(x, u) || (x === wrap(ice.at + 1) && !same(u, iceAt)), idle });
	const path = plan.path;
	const pos = x => path[wrap(x)];
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });

	const actors = [];
	const locs = [];
	let poolN = 0;
	const addPool = (u, from) => {
		const id = `pool${poolN++}`;
		locs.push({ id, loc: A.loc.pool, at: u, rotation: int(r, 0, 3), fit: false, ...(from >= 0 ? { hidden: true } : {}) });
		if (from >= 0) steps.push({ at: from, show: [id] });
	};
	for (const [k, f] of pools) addPool(k.split(',').map(Number), f);
	let overhead = 'magic';
	const prayerSteps = [];
	for (const u of turns) {
		const T = u.at;
		if (u.kind === 'std') {
			steps.push({ at: T, actor: 'boss', seq: A.seq.attack });
			steps.push({ at: T, actor: 'me', hit: { amount: 0 } });
			for (const k of spikesOf.get(T)) steps.push({ at: T, mapAnim: { id: A.spot.spikes, at: k.split(',').map(Number), height: 0 } });
			const land = wrap(T + A.spikeDelay);
			if (spikesOf.get(T).has(key(pos(land - 1)))) steps.push({ at: land, actor: 'me', hit: { amount: int(r, ...A.dmg.spike) } });
			continue;
		}
		if (u.kind === 'icicle') {
			const c = A.icicle;
			steps.push({ at: T, actor: 'boss', seq: A.seq.point });
			steps.push({
				at: T,
				actor: 'boss',
				projectile: { id: A.spot.shard, to: 'me', ticks: Math.ceil(c.cycles / 30), delay: c.delay, cycles: c.cycles, startHeight: c.sh, endHeight: c.eh, slope: c.slope, progress: c.progress },
			});
			prayerSteps.push({ at: T, actor: 'me', overhead: null });
			prayerSteps.push({ at: wrap(T + int(r, 1, 4)), actor: 'me', overhead: 'magic' });
			steps.push({ at: wrap(T + c.land), actor: 'me', spot: { id: A.spot.impact, height: 0 } });
			steps.push({ at: wrap(T + c.land), actor: 'me', hit: { amount: 0 } });
			continue;
		}
		if (u.kind === 'unstable') {
			const c = A.unstable;
			steps.push({ at: T, actor: 'boss', seq: A.seq.summon });
			blocks.forEach((v, i) => {
				const id = `ice${i}`;
				steps.push({
					at: T,
					actor: 'boss',
					projectile: { id: A.spot.shard, to: v, ticks: Math.ceil(c.cycles / 30), delay: c.delay, cycles: c.cycles, startHeight: c.sh, endHeight: c.eh, slope: c.slope, progress: c.progress },
				});
				steps.push({ at: T, mapAnim: { id: A.spot.impact, at: v, height: 0, delay: c.cycles } });
				actors.push({ id, npc: A.npc.ice, at: v, hidden: true, fit: false });
				steps.push({ at: wrap(T + c.lands), show: [id] });
				steps.push({ at: wrap(T + c.lands), actor: id, seq: A.seq.iceSpawn });
				steps.push({ at: wrap(T + c.lands + c.burst), actor: id, seq: A.seq.iceBurst });
				steps.push({ at: wrap(T + c.lands + c.gone), hide: [id] });
				steps.push({ at: wrap(T + c.lands + c.burst), actor: 'boss', hit: { amount: int(r, ...A.dmg.heal), kind: 'heal' } });
			});
			continue;
		}
		// The shatter takes her turn.
		steps.push({ at: T, actor: 'boss', seq: A.seq.shatter });
	}
	// Pool damage: each tick he ends on a pool 3 or more ticks old, on the next tick.
	for (let x = 0; x < loop; x++) if (poolDanger(x, pos(x - 1))) steps.push({ at: x, actor: 'me', hit: { amount: int(r, ...A.dmg.pool) } });
	steps.push(...prayerSteps);
	const can = (x, u) => !melee || reach(u);
	for (const s of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, p.speed - 1), can })) K.attack(steps, r, p, s, loop);
	// The prayer the loop ends on (the last switch in time) is the one it opens on.
	const last = [...prayerSteps].sort((x, y) => x.at - y.at).pop();
	if (last) overhead = last.overhead || overhead;
	const special = turns.find(u => u.kind === 'icicle' || u.kind === 'unstable');
	return { loop, start: home, overhead, actors, locs, sceneStart: Math.max(0, special.at - int(r, 2, 3)) };
}
