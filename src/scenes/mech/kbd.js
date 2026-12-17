// The King Black Dragon on the recap's boss cards: a random stretch of his fight each showing, on the game's clock (sim
// kbd/data.ts, fight.ts, docs/bosses/kbd.md; numbers there are from a 12-kill recording).
//
// He attacks every 4 ticks. Beside him (a side tile, never a corner) a third of his turns are melee, the swing 80 or
// the headbutt 91 (40 : 11), landing on the swing tick; every other turn is a breath: fiery (81, 393) half the time,
// else toxic (83, 394), shocking (84, 396) or icy (82, 395) evenly, flying from his head (his middle plus 2 toward the
// target on each axis) from cycle 51 to 46 + 10 a tile, 172 -> 124, slope 15, progress 127. The fiery breath's splat
// shows on the breath tick, a special's the tick after. The player camps Protect from Magic on a super antifire (the
// recording): fire 0, the specials 1-15, his melee through it. (The icy breath's freeze and the shocking drain show nothing on screen.)
//
// Scene tiles: his 5 x 5 is x -2..2, y -5..-1, his middle (0, -3); the lair runs well past what is used here.

import { attackTicks } from '../dodge.js';

const D = {
	speed: 4,
	melee: { seqs: [[80, 40], [91, 11]], share: 51 / 155, max: 19 },
	breaths: {
		fire: { seq: 81, proj: 393, weight: 50 },
		toxic: { seq: 83, proj: 394, weight: 15 },
		shock: { seq: 84, proj: 396, weight: 13 },
		icy: { seq: 82, proj: 395, weight: 16 },
	},
	flight: { delay: 51, base: 46, perTile: 10, sh: 172, eh: 124, slope: 15, progress: 127 },
	special: [1, 15],
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const MID = [0, -3];
const head = to => [MID[0] + 2 * Math.sign(to[0] - MID[0]), MID[1] + 2 * Math.sign(to[1] - MID[1])];
const weighted = (r, rows) => {
	let n = r() * rows.reduce((s, [, w]) => s + w, 0);
	for (const [k, w] of rows) {
		if (n < w) return k;
		n -= w;
	}
	return rows[0][0];
};

export function kbdFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// He never walks in to melee: a melee player is on a side tile of his front, the others breathed at from range.
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -4, 4), int(r, 2, 4)];
	const n = 8;
	const first = int(r, 1, 3);
	const loop = n * D.speed;
	// His turns, drawn as the game draws them; a loop with fewer than two kinds of special breath draws again (the
	// card is up for about three of his turns, and the specials are what it is there to show).
	let kinds;
	do
		kinds = Array.from({ length: n }, () =>
			melee && r() < D.melee.share ? 'melee' : weighted(r, Object.entries(D.breaths).map(([k, b]) => [k, b.weight])),
		);
	while (new Set(kinds.filter(k => k !== 'melee' && k !== 'fire')).size < 2);
	kinds.forEach((k, i) => {
		const at = first + i * D.speed;
		if (k === 'melee') {
			steps.push({ at, actor: 'boss', seq: weighted(r, D.melee.seqs) });
			steps.push({ at, actor: 'me', hit: { amount: r() < 0.3 ? 0 : int(r, 1, D.melee.max) } });
			return;
		}
		const b = D.breaths[k];
		const from = head(home);
		const cycles = D.flight.base + D.flight.perTile * cheb(from, home);
		steps.push({ at, actor: 'boss', seq: b.seq });
		steps.push({
			at,
			projectile: { id: b.proj, from, to: 'me', ticks: Math.ceil(cycles / 30), delay: D.flight.delay, cycles, startHeight: D.flight.sh, endHeight: D.flight.eh, slope: D.flight.slope, progress: D.flight.progress },
		});
		const land = k === 'fire' ? at : at + 1;
		if (land >= loop) return;
		const amount = k === 'fire' ? 0 : int(r, D.special[0], D.special[1]);
		steps.push({ at: land, actor: 'me', hit: { amount } });
	});
	// He stands and swings or casts from his tile all fight.
	const path = Array.from({ length: loop }, () => home);
	for (const a of attackTicks({ path, moves: [], speed: p.speed, start: int(r, 0, 2) })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const special = kinds.findIndex(k => k !== 'melee' && k !== 'fire');
	return { loop, start: home, overhead: 'magic', actors: [], sceneStart: Math.max(0, first + special * D.speed - int(r, 1, 2)) };
}
