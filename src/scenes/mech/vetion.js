// Vet'ion and Calvar'ion on the recap's boss cards: a random stage of the fight each showing, on the game's clock (sim
// vetion/data.ts, fight.ts, docs/bosses/vetion.md; numbers there are from recordings).
//
// He attacks every 6 ticks. Lightning: a sword swing (9971, 2348 on him) or a staff cast (9969, 2344), both 30 cycles
// in, the swing more likely the closer the player stands; five bolts (2346) strike at once, one on or beside the tile
// the player ended the tick before on and four anywhere in the room, and each hits whoever is in its 3 x 3 three
// ticks later (prayer does nothing). The shield bash (9973, 60 cycles in), only with the player within a tile of him
// (70 of 364 such turns): shadows (1446) on the twelve tiles of the side or corner he faces the player from, dust
// (2184, 2 cycles in on the inner row, 4 on the outer) as it lands 3 ticks later. At half hp his first turn calls two
// hounds (9975), the next attack 6 ticks on: Skeleton Hellhounds (6613, Calvar'ion's 12107, 2 x 2) a few tiles off,
// biting (11756) every 4 ticks from 1-3 ticks in, 30 hitpoints, death 11754, gone 5 ticks later; while one lives
// every hit on him is a 0. His enraged form (another npc) is left out: a scene cannot change the ring boss.
//
// Scene tiles: his 3 x 3 is x -1..1, y -3..-1; the room (map local x 0-18, rows 1-15 round him at local 8..10, 7..9)
// runs 8 tiles either side of him and 5 rows in front; bolts land on x -8..8, y -6..4.

import { attackTicks, dodgePath } from '../dodge.js';

const T = {
	speed: 6,
	seq: { sword: 9971, staff: 9969, bash: 9973, call: 9975 },
	spot: { sword: 2348, staff: 2344, bolt: 2346, shadow: 1446, dust: 2184 },
	castDelay: 30,
	lands: 3,
	// Share of swings by his footprint distance to the player: 0, 1, 2, further.
	swordShare: [36 / 39, 184 / 254, 16 / 41, 4 / 24],
	bashShare: 70 / 364,
	bolts: { free: 4, x0: -8, x1: 8, y0: -6, y1: 4 },
	direct: { 'npc:6611': [19, 22], 'npc:11993': [12, 22] },
	bash: { 'npc:6611': [22, 22], 'npc:11993': [12, 17], inner: 2, outer: 4 },
	hound: { npc: { 'npc:6611': 6613, 'npc:11993': 12107 }, bite: 11756, death: 11754, gone: 5, hp: 30, every: 4, max: { 'npc:6611': 22, 'npc:11993': 16 } },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const under = ([x, y]) => Math.abs(x) <= 1 && y >= -3 && y <= -1;
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 1) || (y >= -3 && y <= -1 && Math.abs(x) === 2);
// Tiles from his footprint to u (0 = beside it).
const gap = ([x, y]) => Math.max(Math.max(0, Math.abs(x) - 1), y > -1 ? y : y < -3 ? -3 - y : 0) - 1;

// The bash's twelve tiles toward the player (fight data bashArea): his face angle from his middle (0, -2), an octant;
// a side is 5 tiles one out and 7 two out, a corner the 4 x 4 block on it less his own tiles.
const bashArea = p => {
	const o = (Math.round((Math.atan2(p[0], p[1] + 2) * 180) / Math.PI / 45) + 8) % 8;
	const dir = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]][o];
	const out = [];
	if (dir[0] === 0 || dir[1] === 0) {
		for (const [depth, w] of [[1, 2], [2, 3]])
			for (let a = -w; a <= w; a++) {
				if (dir[1] > 0) out.push([a, depth - 1]);
				else if (dir[1] < 0) out.push([a, -3 - depth]);
				else out.push([dir[0] * (1 + depth), a - 2]);
			}
	} else {
		const xs = dir[0] > 0 ? [0, 3] : [-3, 0];
		const ys = dir[1] > 0 ? [-2, 1] : [-5, -2];
		for (let x = xs[0]; x <= xs[1]; x++) for (let y = ys[0]; y <= ys[1]; y++) if (!under([x, y])) out.push([x, y]);
	}
	return out;
};

export function vetionFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -4, 3), int(r, 2, 3)];
	// The stage: lightning and bashes above half hp, or the hound call below it.
	const hounds = r() < 0.5;
	const n = hounds ? 7 : 5;
	const first = int(r, 1, 3);
	const loop = n * T.speed;
	// The call is his first turn, so both hounds are down before the loop restarts.
	const callAt = hounds ? first : -1;
	const turns = Array.from({ length: n }, (_, i) => ({ at: first + i * T.speed, kind: first + i * T.speed === callAt ? 'call' : 'cast' }));

	const tiles = [];
	for (let x = -7; x <= 7; x++) for (let y = 0; y <= (melee ? 2 : 4); y++) tiles.push([x, y]);
	// The hounds: where they stand once they reach him (beside him, one each side), from 2 ticks after the call.
	const houndSet = [];
	if (hounds) {
		for (const side of [-1, 1]) {
			const stop = [home[0] + side * 2, home[1] + (melee ? 1 : 0)];
			let at;
			do at = [stop[0] + side * int(r, 1, 2), stop[1] + int(r, 0, 2)];
			while (under(at));
			houndSet.push({ id: `hound${houndSet.length}`, at, stop });
		}
	}
	const blocked = (k, u) =>
		callAt >= 0 && k > callAt && houndSet.some(h => Math.abs(u[0] - h.stop[0]) <= 1 && u[1] >= h.stop[1] - 1 && u[1] <= h.stop[1] + 1);
	const pinned = new Map();
	const idle = (k, u) => (blocked(k, u) || (pinned.has(k) && key(pinned.get(k)) !== key(u)) ? 1e5 : 0) + (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	// His turns, planned with the walk: each strike's tiles from where the player then stands.
	const strikes = [];
	const danger = (k, u) => strikes.some(s => k === s.land && s.tiles.some(t => cheb(t, u) <= s.reach));
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	let bashes = 0;
	for (const turn of turns) {
		if (turn.kind === 'call') continue;
		const land = turn.at + T.lands;
		if (land >= loop - 2) {
			turn.kind = 'skip';
			continue;
		}
		const me = plan.path[Math.max(0, turn.at - 1)] || home;
		const meNow = plan.path[turn.at] || home;
		if (melee && gap(me) <= 0 && gap(meNow) <= 0 && bashes < 2 && r() < T.bashShare * 1.6) {
			bashes++;
			turn.kind = 'bash';
			strikes.push({ at: turn.at, land, tiles: bashArea(meNow), reach: 0, kind: 'bash' });
		} else {
			const bolts = [[me[0] + int(r, -1, 1), me[1] + int(r, -1, 1)]];
			while (bolts.length < 1 + T.bolts.free) bolts.push([int(r, T.bolts.x0, T.bolts.x1), int(r, T.bolts.y0, T.bolts.y1)]);
			turn.sword = r() < T.swordShare[Math.min(3, Math.max(0, gap(me)))];
			strikes.push({ at: turn.at, land, tiles: bolts, reach: 1, kind: 'bolts' });
		}
		// The walk up to this turn is what the strike was aimed at: later strikes only change what comes after it.
		for (let k = 0; k <= turn.at; k++) pinned.set(k, plan.path[k]);
		plan = dodgePath({ loop, home, tiles, danger, idle });
	}
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) {
		const s = strikes.find(x => x.land === h);
		const [lo, hi] = s.kind === 'bash' ? T.bash[slot] ?? T.bash['npc:6611'] : T.direct[slot] ?? T.direct['npc:6611'];
		steps.push({ at: h, actor: 'me', hit: { amount: int(r, lo, hi) } });
	}
	for (const turn of turns) {
		const at = turn.at;
		if (turn.kind === 'call') {
			steps.push({ at, actor: 'boss', seq: T.seq.call });
			continue;
		}
		const s = strikes.find(x => x.at === at);
		if (!s) continue;
		if (s.kind === 'bash') {
			steps.push({ at, actor: 'boss', seq: T.seq.bash });
			for (const u of s.tiles) {
				steps.push({ at, mapAnim: { id: T.spot.shadow, at: u, height: 0 } });
				const inner = gap(u) <= 0;
				steps.push({ at: s.land, mapAnim: { id: T.spot.dust, at: u, height: 0, delay: inner ? T.bash.inner : T.bash.outer } });
			}
			continue;
		}
		steps.push({ at, actor: 'boss', seq: turn.sword ? T.seq.sword : T.seq.staff, spot: { id: turn.sword ? T.spot.sword : T.spot.staff, height: 0 } });
		for (const u of s.tiles) steps.push({ at, mapAnim: { id: T.spot.bolt, at: u, height: 0 } });
	}

	// The hounds: shown with the call, walk to his sides, bite every 4 ticks; he kills them (two hits each) before he
	// goes back to Vet'ion, whose hits are 0s while one lives.
	const actors = houndSet.map(h => ({ id: h.id, npc: T.hound.npc[slot] ?? T.hound.npc['npc:6611'], at: h.at, hidden: true, fit: false, face: 'me' }));
	const can = (k, u) => !melee || inMelee(u);
	const ticks = attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can });
	const left = houndSet.map(h => ({ ...h, hp: T.hound.hp, dead: -1 }));
	for (const a of ticks) {
		const h = callAt >= 0 && a > callAt + 2 ? left.find(x => x.dead < 0) : null;
		if (h && a + p.land + T.hound.gone < loop - 1) {
			const amount = Math.min(h.hp, int(r, 15, 30));
			h.hp -= amount;
			K.attack(steps, r, p, a, loop, { foe: h.id, amount });
			if (!h.hp) h.dead = a + p.land;
			continue;
		}
		const live = callAt >= 0 && a + p.land >= callAt && left.some(x => x.dead < 0 || a + p.land <= x.dead);
		K.attack(steps, r, p, a, loop, live ? { amount: 0 } : {});
	}
	if (callAt >= 0) {
		steps.push({ at: callAt, show: actors.map(a => a.id) });
		for (const h of left) {
			steps.push({ at: callAt + 1, actor: h.id, move: { to: h.stop, click: false } });
			const arrive = callAt + 1 + cheb(h.at, h.stop);
			const end = h.dead >= 0 ? h.dead : loop - 1;
			for (let b = Math.max(arrive, callAt + int(r, 1, 3)); b < end; b += T.hound.every) {
				if (cheb(path[b] || home, h.stop) > 2) continue;
				steps.push({ at: b, actor: h.id, seq: T.hound.bite });
				steps.push({ at: b, actor: 'me', hit: { amount: r() < 0.6 ? 0 : int(r, 1, T.hound.max[slot] ?? 22) } });
			}
			if (h.dead >= 0) {
				steps.push({ at: h.dead, actor: h.id, seq: T.hound.death });
				steps.push({ at: h.dead + T.hound.gone, hide: [h.id] });
			} else steps.push({ at: loop - 1, hide: [h.id] });
		}
	}
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const lead = callAt >= 0 ? callAt : (strikes.find(s => s.kind === 'bash') || strikes[0])?.at ?? 0;
	return { loop, start: home, overhead: 'melee', actors, sceneStart: Math.max(0, lead - int(r, 1, 2)) };
}
