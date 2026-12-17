// Cerberus on the recap's boss cards: a random stage of her fight each showing, on the game's clock (sim
// cerberus/data.ts, fight.ts, docs/bosses/cerberus.md; numbers there are from recordings).
//
// Her turn every 6 ticks: a plain magic shot (no seq) or ranged (4490), or a bite (4491) beside her. The triple on her
// 1st turn and every 10th after: magic +1, ranged +4, the bite +7 (at any distance), her next turn +13. Below 400 hp
// every 7th turn is a howl (4494): three Summoned Souls rise 15 tiles north of her rest tile (behind the north wall)
// and glide a tile a tick to 6 north of it; from 12 ticks on they attack west to east 2 ticks apart, a style each
// (melee 1248, magic 8529 + 100 / 101, ranged 8530 + 34), the prayer read as each attacks, then turn back north 3 ticks
// later. Below 200 hp every 5th turn is the lava spray (4493): a flame from each head (1247) at the player's tile and
// at two tiles 2-3 out, landing 30 cycles a tile from her footprint, the pool (1246) sent again on landing, +3 and
// every 2 ticks to +13, going out with 1247 on +14. A special turn is followed by her next one 8 ticks on; a due
// special is now and then (1 in 10) a plain attack.
//
// Scene tiles: x = map x - 1304, y = 1313 - map y (viewed from the south, where the player comes in); her 5 x 5 is
// x -2..2, y -5..-1, the room x -9..9, y -7..6.

import { attackTicks, dodgePath } from '../dodge.js';

const C = {
	seq: { ranged: 4490, bite: 4491, lava: 4493, howl: 4494 },
	magic: { proj: 1242, hit: 1243, hitH: 0, delay: 60 },
	ranged: { proj: 1245, hit: 1244, hitH: 5, delay: 30 },
	shot: { startHeight: 256, endHeight: 124, slope: 16, progress: 32 },
	triple: { magic: 1, ranged: 4, melee: 7, next: 13 },
	speed: 6,
	specialNext: 8,
	every: { triple: 10, souls: 7, lava: 5 },
	skip: 0.1,
	maxHit: 23,
	souls: {
		npc: { melee: 5869, magic: 5868, ranged: 5867 },
		seq: { magic: 8529, ranged: 8530 },
		proj: { melee: 1248, magic: 100, ranged: 34 },
		magicHit: 101,
		x: [-1, 0, 1],
		rise: -16,
		stop: -7,
		first: 12,
		gap: 2,
		leave: 3,
		damage: 30,
	},
	soulFlight: {
		melee: { delay: 0, perTile: 15, base: 0, startHeight: 100, endHeight: 100, slope: 50, progress: 50 },
		missile: { delay: 30, perTile: 10, base: 30, startHeight: 120, endHeight: 100, slope: 40, progress: 0 },
	},
	pool: { spot: 1246, out: 1247, replays: [0, 3, 5, 7, 9, 11, 13], life: 14, land: 10 },
	flame: { id: 1247, delay: 20, startHeight: 128, endHeight: 0, slope: 100, progress: 0 },
	pitch: 1700,
	frame: [
		[-5, -8],
		[5, -8],
		[-5, 4],
		[5, 4],
	],
	// The room's floor (map x 1295..1313, y 1307..1320).
	room: { x0: -9, x1: 9, y0: -7, y1: 6 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const under = ([x, y]) => Math.abs(x) <= 2 && y >= -5 && y <= -1;
// Chebyshev tiles from her footprint (0 under her).
const fromFoot = ([x, y]) => Math.max(Math.max(0, Math.abs(x) - 2), y > -1 ? y + 1 : y < -5 ? -5 - y : 0);
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 2) || (y >= -5 && y <= -1 && Math.abs(x) === 3);

// Her heads [ranged, middle, magic] for the 8-way way she faces (data.ts HEADS, offsets from her SW tile, map y north).
const HEADS = {
	S: [
		[0, 0],
		[2, 0],
		[4, 0],
	],
	SE: [
		[2, 0],
		[3, 1],
		[4, 2],
	],
	E: [
		[4, 0],
		[4, 2],
		[4, 4],
	],
	NE: [
		[4, 2],
		[3, 3],
		[2, 4],
	],
	N: [
		[0, 4],
		[2, 4],
		[4, 4],
	],
	NW: [
		[2, 4],
		[1, 3],
		[0, 2],
	],
	W: [
		[0, 4],
		[0, 2],
		[0, 0],
	],
	SW: [
		[0, 2],
		[1, 1],
		[2, 0],
	],
};
const DIRS = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
// She faces the player's tile as it was a tick before (data.ts heads); scene tiles in and out.
const heads = faced => {
	const dx = faced[0];
	const dy = -3 - faced[1];
	const dir = dx === 0 && dy === 0 ? 'S' : DIRS[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
	return HEADS[dir].map(([hx, hy]) => [hx - 2, -1 - hy]);
};

// Her turns from turn count `n0` (the one before the loop's first) at the stage's hitpoints: [{ at, kind }] from tick
// 0 until every effect is over, the loop ending where her next turn would come (so the next loop keeps her cadence).
// The first special of the loop is never skipped.
const planTurns = (r, stage, n0) => {
	const turns = [];
	let t = 0;
	let n = n0;
	let busyUntil = 0;
	let forced = false;
	for (let guard = 0; guard < 20; guard++) {
		n++;
		let kind;
		// Late in the loop she only shoots (the loop must end with every special played out).
		if (t > 24) kind = 'plain';
		else if (n % C.every.triple === 1) kind = 'triple';
		else if (n % C.every.souls === 0 && stage !== 'high' && (!forced || r() >= C.skip)) kind = 'souls';
		else if (n % C.every.lava === 0 && stage === 'low' && (!forced || r() >= C.skip)) kind = 'lava';
		else kind = 'plain';
		if (kind !== 'plain') forced = true;
		turns.push({ at: t, kind });
		const end = kind === 'souls' ? t + 30 : kind === 'lava' ? t + 22 : kind === 'triple' ? t + 12 : t + 5;
		busyUntil = Math.max(busyUntil, end);
		t += kind === 'triple' ? C.triple.next : kind === 'plain' ? C.speed : C.specialNext;
		if (t >= 36 && t > busyUntil) break;
	}
	return { turns, loop: t };
};

// The turn count before the loop: the loop opens a turn or two before a special of its stage.
const openingCount = (r, stage) => {
	const want = stage === 'high' ? 'triple' : stage === 'mid' ? 'souls' : r() < 0.5 ? 'souls' : 'lava';
	const hits = n =>
		want === 'triple'
			? n % C.every.triple === 1
			: want === 'souls'
				? n % C.every.souls === 0 && n % C.every.triple !== 1
				: n % C.every.lava === 0 && n % C.every.triple !== 1;
	const ok = [];
	for (let n = 1; n < 70; n++) for (const k of [1, 2]) if (hits(n + k)) ok.push(n);
	return ok[Math.floor(r() * ok.length)];
};

export function cerberusFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// The fight's stage (ghosts often, lava sometimes): above 400 hp, 200-400, below 200.
	const roll = r();
	const stage = roll < 0.15 ? 'high' : roll < 0.6 ? 'mid' : 'low';
	const { turns, loop } = planTurns(r, stage, openingCount(r, stage));
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -4, -2), int(r, 2, 3)];
	const tiles = [];
	for (let x = C.room.x0; x <= C.room.x1; x++)
		for (let y = 0; y <= 4; y++) {
			const u = [x, y];
			if (under(u) || Math.abs(x) > 6) continue;
			if (melee && (y > 2 || Math.abs(x) > 4)) continue;
			tiles.push(u);
		}
	// Melee keeps to her front, the others to their spot; a step costs more than standing.
	const idleOf = extra => (t, u) =>
		(melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home) + (extra ? extra(t, u) : 0);

	// The lava: three pools per spray, the first on the tile he stood on at the end of the tick before. He sees the
	// flames as they leave, so he never steps off that tile on the spray's own tick (a 1-tick flame onto a tile beside
	// her hits him: melee players take that 10 and step off).
	const sprays = turns.filter(x => x.kind === 'lava').map(x => ({ at: x.at, pools: [] }));
	const danger = (t, u) =>
		sprays.some(s =>
			s.pools.some(q => t >= q.land && t <= q.land + C.pool.life && q.tile[0] === u[0] && q.tile[1] === u[1]),
		);
	const hold = (t, u) => (sprays.some(s => s.at === t && s.pools.length && key(s.pools[0].tile) !== key(u)) ? 5000 : 0);
	let plan = dodgePath({ loop, home, tiles, danger, idle: idleOf(hold) });
	for (const s of sprays) {
		for (let pass = 0; pass < 3; pass++) {
			const at = plan.path[Math.max(0, s.at - 1)];
			if (s.pools.length && key(s.pools[0].tile) === key(at)) break;
			const targets = [at];
			for (let tries = 0; targets.length < 3 && tries < 200; tries++) {
				const u = [at[0] + int(r, -3, 3), at[1] + int(r, -3, 3)];
				if (
					cheb(u, at) < 2 ||
					fromFoot(u) < 1 ||
					u[0] < C.room.x0 ||
					u[0] > C.room.x1 ||
					u[1] < C.room.y0 ||
					u[1] > C.room.y1
				)
					continue;
				if (targets.some(v => key(v) === key(u))) continue;
				targets.push(u);
			}
			s.pools = targets.map(u => {
				const cycles = 30 * Math.max(1, fromFoot(u));
				return { tile: u, cycles, land: s.at + Math.floor(cycles / 30) };
			});
			plan = dodgePath({ loop, home, tiles, danger, idle: idleOf(hold) });
		}
	}
	const path = plan.path;
	const tileAt = t => (t <= 0 ? home : path[Math.min(t - 1, loop - 1)]);
	const faced = t => tileAt(t - 1);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: C.pool.land } });

	// His prayer: Protect from Magic camped (she shoots magic half the time, players sit on it), switched for the
	// triple's ranged and bite and for each soul, a tick before the attack that reads it; now and then a tick late.
	const prayers = []; // [tick, style] from the plan
	const prayerAt = t => {
		let cur = 'magic';
		for (const [at, s] of prayers) if (at <= t) cur = s;
		return cur;
	};
	// While souls are out their prayers come first (they hit 30): her triple then goes unprayed.
	const soulWindows = turns
		.filter(x => x.kind === 'souls')
		.map(x => [x.at + C.souls.first - 2, x.at + C.souls.first + 2 * C.souls.gap + 1]);
	const switchFor = (t, style, back, soul = false) => {
		const late = r() < 0.12;
		if (!soul && soulWindows.some(([a, b]) => t >= a && t <= b + 1)) return true;
		prayers.push([t - (late ? 0 : 1), style]);
		if (back !== undefined) prayers.push([back, 'magic']);
		return late;
	};
	const hits = []; // her hits on him, filled after the prayers are known: [tick read, land, style]
	const shot = (t, magic) => {
		const s = magic ? C.magic : C.ranged;
		const [rh, , mh] = heads(faced(t));
		const from = magic ? mh : rh;
		const to = tileAt(t);
		const cycles = s.delay + 30 * Math.max(1, cheb(from, to));
		if (!magic) steps.push({ at: t, actor: 'boss', seq: C.seq.ranged });
		steps.push({
			at: t,
			projectile: { id: s.proj, from, to: 'me', ticks: Math.ceil(cycles / 30), delay: s.delay, cycles, ...C.shot },
		});
		const land = t + Math.floor(cycles / 30);
		// A shot late in the loop lands early in the next (its flight carries over the wrap).
		steps.push({ at: land % loop, actor: 'me', spot: { id: s.hit, height: s.hitH } });
		hits.push([t, land, magic ? 'magic' : 'missiles']);
	};
	const bite = t => {
		steps.push({ at: t, actor: 'boss', seq: C.seq.bite });
		hits.push([t, t, 'melee']);
	};
	const souls = [];
	for (const turn of turns) {
		const t = turn.at;
		if (turn.kind === 'triple') {
			shot(t + C.triple.magic, true);
			switchFor(t + C.triple.ranged, 'missiles');
			shot(t + C.triple.ranged, false);
			switchFor(t + C.triple.melee, 'melee', t + C.triple.melee + 1);
			bite(t + C.triple.melee);
		} else if (turn.kind === 'souls') {
			steps.push({ at: t, actor: 'boss', seq: C.seq.howl });
			const order = K.shuffled(['melee', 'magic', 'ranged'], r);
			order.forEach((style, i) =>
				souls.push({
					id: `soul${souls.length}`,
					style,
					x: C.souls.x[i],
					h: t,
					attack: t + C.souls.first + C.souls.gap * i,
				}),
			);
		} else if (turn.kind === 'lava') {
			steps.push({ at: t, actor: 'boss', seq: C.seq.lava });
			const s = sprays.find(x => x.at === t);
			const hs = heads(faced(t));
			s.pools.forEach((q, i) => {
				steps.push({
					at: t,
					projectile: {
						id: C.flame.id,
						from: hs[i],
						to: q.tile,
						ticks: Math.ceil(q.cycles / 30),
						delay: C.flame.delay,
						cycles: q.cycles,
						startHeight: C.flame.startHeight,
						endHeight: C.flame.endHeight,
						slope: C.flame.slope,
						progress: C.flame.progress,
					},
				});
				for (const k of C.pool.replays)
					if (q.land + k < loop) steps.push({ at: q.land + k, mapAnim: { id: C.pool.spot, at: q.tile, height: 0 } });
				if (q.land + C.pool.life < loop)
					steps.push({ at: q.land + C.pool.life, mapAnim: { id: C.pool.out, at: q.tile, height: 0 } });
			});
		} else {
			const t0 = t;
			const canBite = inMelee(tileAt(t0));
			const k = int(r, 0, canBite ? 2 : 1);
			if (k === 2) bite(t0);
			else shot(t0, k === 0);
		}
	}
	// The souls: each prayed as it attacks (the drain then, no splat), the prayer back on magic after the last.
	const actors = [];
	const lastOf = new Map();
	for (const s of souls) lastOf.set(s.h, Math.max(lastOf.get(s.h) ?? 0, s.attack));
	for (const s of souls) {
		const S = C.souls;
		actors.push({ id: s.id, npc: S.npc[s.style], at: [s.x, S.rise], hidden: true, fit: false });
		steps.push({ at: s.h, show: [s.id] });
		steps.push({ at: s.h + 1, actor: s.id, move: { to: [s.x, S.stop], click: false } });
		const late = switchFor(
			s.attack,
			s.style === 'ranged' ? 'missiles' : s.style,
			s.attack === lastOf.get(s.h) ? s.attack + 1 : undefined,
			true,
		);
		steps.push({ at: s.attack, actor: s.id, face: 'me' });
		if (S.seq[s.style]) steps.push({ at: s.attack, actor: s.id, seq: S.seq[s.style] });
		const f = s.style === 'melee' ? C.soulFlight.melee : C.soulFlight.missile;
		const cycles = f.base + f.perTile * cheb([s.x, S.stop], tileAt(s.attack));
		steps.push({
			at: s.attack,
			actor: s.id,
			projectile: {
				id: S.proj[s.style],
				to: 'me',
				ticks: Math.ceil(cycles / 30),
				...(f.delay ? { delay: f.delay } : {}),
				cycles,
				startHeight: f.startHeight,
				endHeight: f.endHeight,
				slope: f.slope,
				progress: f.progress,
			},
		});
		const land = s.attack + Math.max(1, Math.floor(cycles / 30));
		if (s.style === 'magic') steps.push({ at: land, actor: 'me', spot: { id: S.magicHit, height: 100 }, by: s.id });
		if (late) steps.push({ at: land, actor: 'me', hit: { amount: S.damage }, by: s.id });
		steps.push({ at: s.attack + S.leave, actor: s.id, move: { to: [s.x, S.rise], click: false } });
		steps.push({ at: s.attack + S.leave + (S.stop - S.rise) + 1, hide: [s.id] });
	}
	// Her hits, prayed or not by the prayer up as each was read.
	for (const [read, land, style] of hits) {
		const amount = prayerAt(read) === style ? 0 : r() < 0.25 ? 0 : int(r, 1, Math.min(C.maxHit, K.HIT_CAP));
		steps.push({ at: land % loop, actor: 'me', hit: { amount } });
	}
	let last = 'magic';
	for (const [t, s] of prayers.sort((a, b) => a[0] - b[0])) {
		if (s === last || t >= loop) continue;
		steps.push({ at: t, actor: 'me', overhead: s });
		last = s;
	}
	// His attacks: between his steps, in reach when in melee.
	const can = (t, u) => !melee || inMelee(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can }))
		K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	// The card is up a few seconds: it opens a little before the loop's first special.
	const lead = turns.find(x => x.kind !== 'plain');
	const open = !lead ? 0 : lead.kind === 'souls' ? lead.at + int(r, 3, 5) : Math.max(0, lead.at - int(r, 1, 2));
	// Looked down on from the south so the souls show over her as they come in from the north wall.
	return { loop, start: home, overhead: 'magic', actors, sceneStart: open % loop, pitch: C.pitch, frame: C.frame };
}

// Ticks of the planner and the tiles it uses, for tools/test-recap-cerberus.mjs.
export const __cerberus = { C, heads, fromFoot, inMelee, planTurns };
