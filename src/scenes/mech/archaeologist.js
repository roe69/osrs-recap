// The Crazy and Deranged archaeologists on the recap's boss cards: a random stretch of the fight each showing, on the
// game's clock (sim crazy-archaeologist/ and deranged-archaeologist/ data.ts, fight.ts, docs/bosses/*.md; the
// Deranged archaeologist's recordings: 120 specials, 942 throws).
//
// He throws a book (3353, 1259, cycle 41 to 46 + 5 a tile, 163 -> 146, slope 15, progress 11; impact 305) every 3
// ticks, or punches (423) a player next to him. His special, 1 in 3 turns and never within 25 ticks of the last: he
// throws three special books (1260) at once, launched at 41 / 43 / 45 and landing at 120 / 122 / 124, one on the
// player's tile and two in a square of 2-4 tiles round it; all three explode 4 ticks after the throw (157 at height
// 75, 2 cycles in), hitting whoever ended the tick before in a book's 3 x 3. The centre book then splits into two more
// (cycles 0 -> 120 / 122, 10 -> 10, from the centre tile) that explode 4 ticks later. The player walks clear of both.
//
// Scene tiles: he stands on (0, -1); his rooms (Crazy: the Forgotten Cemetery, Deranged: Fossil Island's swamp) run
// past every tile used here.

import { attackTicks, dodgePath } from '../dodge.js';

const A = {
	speed: 3,
	seq: { throw: 3353, punch: 423 },
	book: { proj: 1259, impact: 305, start: 41, base: 46, perTile: 5, sh: 163, eh: 146, slope: 15, progress: 11 },
	special: {
		proj: 1260,
		lands: 4,
		first: [[41, 120], [43, 122], [45, 124]],
		burst: [[0, 120], [0, 122]],
		throwH: [163, 10],
		burstH: [10, 10],
		slope: 40,
		progress: 11,
		radii: [[2, 306], [3, 93], [4, 75]],
	},
	explosion: { spot: 157, height: 75, delay: 2 },
	max: { 'npc:6618': 14, 'npc:7806': 22 },
	area: { x0: -6, x1: 6, y0: -3, y1: 4 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const BOSS = [0, -1];
const inMelee = ([x, y]) => (y === 0 && x === 0) || (y === -1 && Math.abs(x) === 1);
const weighted = (r, rows) => {
	let n = r() * rows.reduce((s, [, w]) => s + w, 0);
	for (const [k, w] of rows) {
		if (n < w) return k;
		n -= w;
	}
	return rows[0][0];
};
// `n` tiles round `c` (fight data spread): a square of radius 2-4, never the centre, never twice, on the floor used.
const spread = (r, c, n) => {
	const out = [];
	for (let tries = 0; out.length < n && tries < 200; tries++) {
		const rad = weighted(r, A.special.radii);
		const u = [c[0] + int(r, -rad, rad), c[1] + int(r, -rad, rad)];
		if (key(u) === key(c) || key(u) === key(BOSS) || out.some(v => key(v) === key(u))) continue;
		if (u[0] < A.area.x0 || u[0] > A.area.x1 || u[1] < A.area.y0 || u[1] > A.area.y1) continue;
		out.push(u);
	}
	return out;
};

export function archaeologistFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [0, 0] : [int(r, -4, 4), int(r, 2, 3)];
	const n = 10;
	const first = int(r, 1, 2);
	const loop = n * A.speed;
	// One special a loop (its cooldown is 25 ticks), early enough for the split's books to land inside it.
	const sp = int(r, 1, 3);
	const at0 = first + sp * A.speed;
	const tiles = [];
	for (let x = -6; x <= 6; x++) for (let y = melee ? 0 : 1; y <= 4; y++) tiles.push([x, y]);
	const idle = (k, u) => (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	const pre = dodgePath({ loop, home, tiles, danger: () => false, idle });
	const centre = pre.path[at0 - 1] || home;
	const books = [centre, ...spread(r, centre, 2)];
	const split = spread(r, centre, 2);
	const wave1 = at0 + A.special.lands;
	const wave2 = wave1 + A.special.lands;
	const danger = (k, u) => (k === wave1 && books.some(b => cheb(b, u) <= 1)) || (k === wave2 && split.some(b => cheb(b, u) <= 1));
	const pinned = new Map(Array.from({ length: at0 + 1 }, (_, k) => [k, pre.path[k]]));
	const plan = dodgePath({ loop, home, tiles, danger, idle: (k, u) => (pinned.has(k) && key(pinned.get(k)) !== key(u) ? 1e5 : 0) + idle(k, u) });
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	const max = A.max[slot] ?? A.max['npc:6618'];
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 1, max) } });

	const S = A.special;
	for (let i = 0; i < n; i++) {
		const at = first + i * A.speed;
		const me = tileAt(at);
		if (i === sp) {
			steps.push({ at, actor: 'boss', seq: A.seq.throw });
			books.forEach((u, j) => {
				const [d, c] = S.first[j];
				steps.push({ at, actor: 'boss', projectile: { id: S.proj, to: u, ticks: Math.ceil(c / 30), delay: d, cycles: c, startHeight: S.throwH[0], endHeight: S.throwH[1], slope: S.slope, progress: S.progress } });
				steps.push({ at: wave1, mapAnim: { id: A.explosion.spot, at: u, height: A.explosion.height, delay: A.explosion.delay } });
			});
			split.forEach((u, j) => {
				const [d, c] = S.burst[j];
				steps.push({ at: wave1, projectile: { id: S.proj, from: centre, to: u, ticks: Math.ceil(c / 30), delay: d, cycles: c, startHeight: S.burstH[0], endHeight: S.burstH[1], slope: S.slope, progress: S.progress } });
				if (wave2 < loop) steps.push({ at: wave2, mapAnim: { id: A.explosion.spot, at: u, height: A.explosion.height, delay: A.explosion.delay } });
			});
			continue;
		}
		if (melee && inMelee(me) && inMelee(path[at] || home)) {
			steps.push({ at, actor: 'boss', seq: A.seq.punch });
			steps.push({ at, actor: 'me', hit: { amount: 0 } });
			continue;
		}
		const f = A.book;
		const cycles = f.base + f.perTile * cheb(BOSS, me);
		const l = at + 1 + Math.floor((3 + cheb(BOSS, me)) / 6);
		steps.push({ at, actor: 'boss', seq: A.seq.throw });
		steps.push({ at, actor: 'boss', projectile: { id: f.proj, to: 'me', ticks: Math.max(l - at, Math.ceil(cycles / 30)), delay: f.start, cycles, startHeight: f.sh, endHeight: f.eh, slope: f.slope, progress: f.progress } });
		if (l >= loop) continue;
		steps.push({ at: l, actor: 'me', spot: { id: f.impact, height: 0 } });
		steps.push({ at: l, actor: 'me', hit: { amount: 0 } });
	}
	const can = (k, u) => !melee || inMelee(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	return { loop, start: home, overhead: melee ? 'melee' : 'missiles', actors: [], sceneStart: Math.max(0, at0 - int(r, 1, 2)) };
}
