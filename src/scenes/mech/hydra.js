// The Alchemical Hydra on the recap's boss cards: its first, serpentine form (the one on the stage) at a random
// stretch each showing, on the game's clock (sim hydra/data.ts, fight.ts, docs/bosses/hydra.md; numbers there are
// from three recorded kills).
//
// It attacks every 6 ticks, three of a style, then the other; its heads sway back (9111) 3 ticks after the third. A
// basic attack (8235 ranged / 8236 magic) sends a projectile from each of its two heads (1663 / 1662, start 30, end
// 40 + 5 a tile from its south-west tile, heights 120 and 140 to 64), each a splat of up to 17 floor(end / 30) ticks
// on, read against the prayer up on the attack tick. Its special (the fourth attack, then every tenth) is the poison
// (8234): five blobs (1644, start 30, end 60 + 10 a tile, heights 160 -> 124, the splash 1645 as each ends) on the
// player's tile and four tiles within 4 of it, each landing floor(end / 30) ticks on (a landing graphic, 0-7 to a
// player within a tile of it) and leaving a pool a tick later that hurts for 13 ticks. The player steps clear of
// every blob before it lands and off the pools. Its shield takes three quarters off his hits in this form. The room's
// three chemical vents (34568 red, 34569 green, 34570 blue) erupt together every 8 ticks: hydra_geyser (8279, 160
// cycles) sent once, then hydra_geyser_off (8280) 5 ticks later, on the room's own clock (sim arena loc seqs).
//
// Scene tiles, viewed from the west where the player comes in: x = 10267 - map y, y = 1363 - map x (its south-west map
// tile (1364, 10265)); its 6 x 6 is about x -3..2, y -6..-1, the south-west tile at x 2, y -1.

import { dodgePath } from '../dodge.js';

const H = {
	speed: 6,
	seq: { ranged: 8235, magic: 8236, special: 8234, sway: 9111 },
	shot: { ranged: 1663, magic: 1662, delay: 30, base: 40, perTile: 5, startHeights: [120, 140], endHeight: 64, progress: [64, 0], max: 17 },
	poison: { id: 1644, splash: 1645, delay: 30, base: 60, perTile: 10, startHeight: 160, endHeight: 124, landing: [1646, 1647, 1648, 1649, 1650, 1651, 1652, 1653], landed: [1654, 1655, 1656, 1657, 1658, 1659, 1660, 1661], pool: 13, splashMax: 7, poolDamage: [2, 7] },
	sw: [2, -1],
	vents: { locs: [34568, 34569, 34570], every: 8, on: 5, erupt: 8279, off: 8280 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const under = ([x, y]) => x >= -3 && x <= 2 && y >= -6 && y <= -1;
const beside = ([x, y]) => (y === 0 && Math.abs(x) <= 2) || (y >= -6 && y <= -1 && (x === -4 || x === 3));
const prot = s => (s === 'ranged' ? 'missiles' : 'magic');

export function hydraFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = 48;
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 2, 4)];
	// Its attacks: three a style, the run starting part way through; the poison on one of the first few.
	const first = int(r, 0, 5);
	const into = int(r, 0, 2);
	const style0 = r() < 0.5 ? 'ranged' : 'magic';
	const n = Math.floor((loop - first + H.speed - 1) / H.speed);
	const specialAt = r() < 0.8 ? int(r, 0, 2) : -1;
	const turns = [];
	let style = style0;
	let k = into;
	for (let i = 0; i < n; i++) {
		if (i === specialAt) {
			turns.push({ at: first + i * H.speed, kind: 'poison' });
			continue;
		}
		turns.push({ at: first + i * H.speed, kind: style, third: k === 2 });
		k++;
		if (k === 3) {
			k = 0;
			style = style === 'ranged' ? 'magic' : 'ranged';
		}
	}
	// The poison's blobs: his tile and four within 4 of it, each landing by its distance from the launching head.
	const blobs = [];
	const poison = turns.find(t => t.kind === 'poison');
	if (poison) {
		const taken = new Set([key(home)]);
		blobs.push(home);
		while (blobs.length < 5) {
			const u = [home[0] + int(r, -4, 4), home[1] + int(r, -4, 4)];
			if (taken.has(key(u)) || under(u) || Math.abs(u[0]) > 9 || u[1] > 6) continue;
			taken.add(key(u));
			blobs.push(u);
		}
	}
	const landOf = u => poison.at + Math.max(1, Math.floor((H.poison.base + H.poison.perTile * cheb(H.sw, u)) / 30));
	const tiles = [];
	for (let x = -8; x <= 8; x++) for (let y = -2; y <= 4; y++) if (!under([x, y]) && (!melee || beside([x, y]) || y >= 0)) tiles.push([x, y]);
	const danger = (t, u) =>
		blobs.some(b => {
			const L = landOf(b);
			return (t === L && cheb(u, b) <= 1) || (t > L && t <= L + H.poison.pool && key(u) === key(b));
		});
	const idle = (t, u) => (melee && !beside(u) ? 0.6 : 0) + 0.12 * cheb(u, home);
	const plan = poison ? dodgePath({ loop, home, tiles, danger, idle }) : { path: Array(loop).fill(home), moves: [], hits: [] };
	const path = plan.path;
	const tileAt = t => (t <= 0 ? home : path[Math.min(t - 1, loop - 1)]);
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, H.poison.poolDamage[0], H.poison.poolDamage[1]), kind: 'poison' } });

	// His prayer: the style of each attack, switched as its heads sway after the third.
	let pray = into === 0 ? style0 : style0;
	const opening = pray;
	for (const turn of turns) {
		const t = turn.at;
		if (turn.kind === 'poison') {
			const P = H.poison;
			steps.push({ at: t, actor: 'boss', seq: H.seq.special });
			blobs.forEach((b, i) => {
				const end = P.base + P.perTile * cheb(H.sw, b);
				const L = landOf(b);
				const angle = int(r, 0, 7);
				steps.push({ at: t, actor: 'boss', projectile: { id: P.id, to: b, ticks: Math.ceil(end / 30), delay: P.delay, cycles: end, startHeight: P.startHeight, endHeight: P.endHeight, slope: 0, progress: 0 } });
				steps.push({ at: t, mapAnim: { id: P.splash, at: b, height: 0, delay: end } });
				steps.push({ at: L, mapAnim: { id: P.landing[angle], at: b, height: 0 } });
				steps.push({ at: L + 1, mapAnim: { id: P.landed[angle], at: b, height: 0 } });
			});
			continue;
		}
		const s = turn.kind;
		const d = cheb(H.sw, tileAt(t));
		const end = H.shot.base + H.shot.perTile * d;
		steps.push({ at: t, actor: 'boss', seq: H.seq[s] });
		for (let h = 0; h < 2; h++) {
			steps.push({ at: t, actor: 'boss', projectile: { id: H.shot[s], to: 'me', ticks: Math.ceil(end / 30), delay: H.shot.delay, cycles: end, startHeight: H.shot.startHeights[h], endHeight: H.shot.endHeight, slope: 16, progress: H.shot.progress[h] } });
			if (t + Math.max(1, Math.floor(end / 30)) < loop) steps.push({ at: t + Math.max(1, Math.floor(end / 30)), actor: 'me', hit: { amount: s === pray ? 0 : int(r, 0, H.shot.max) } });
		}
		if (turn.third) {
			if (t + 3 < loop) steps.push({ at: t + 3, actor: 'boss', seq: H.seq.sway });
			const next = s === 'ranged' ? 'magic' : 'ranged';
			if (t + 4 < loop) steps.push({ at: t + 4, actor: 'me', overhead: prot(next) });
			pray = next;
		}
	}
	// His attacks between his steps; the shield takes three quarters off each.
	const stepping = new Set(plan.moves.flatMap(m => [m.at, m.at - 1]));
	let last = -99;
	for (let t = int(r, 0, p.speed - 1); t < loop; t++) {
		if (t - last < p.speed || stepping.has(t) || (melee && !beside(tileAt(t + 1)))) continue;
		K.attack(steps, r, p, t, loop, { amount: Math.floor(int(r, 0, p.hit[1]) / 4) });
		last = t;
	}
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const open = poison ? Math.max(0, poison.at - int(r, 1, 3)) : int(r, 0, 10);
	const V = H.vents;
	// Where the vents' clock stands, from draws already made (a new draw would move the loot ring's).
	const ventAt = (first * 3 + into * 5) % V.every;
	const arenaLocs = V.locs.map(loc => ({
		loc,
		anims: [
			{ seq: V.erupt, ticks: V.on, once: true },
			{ seq: V.off, ticks: V.every - V.on, once: true },
		],
		animStart: ventAt,
	}));
	return { loop, start: home, overhead: prot(opening), sceneStart: open, arenaLocs };
}
