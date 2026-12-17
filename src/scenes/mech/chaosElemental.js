// The Chaos Elemental on the recap's boss cards: a random stretch of his fight each showing, on the game's clock (sim
// chaos-elemental/data.ts, fight.ts, docs/bosses/chaos-elemental.md; numbers there are from two recordings).
//
// He casts (3149) every 4 ticks, one of three orbs: the gfx on him (320 up), the orb flying from cycle 40 to 30 + 10 a
// tile from his middle to the player's tile, 320 -> 128, angle 16, progress 64, landing floor(end / 30) ticks on, its
// impact on the player (128 up), hit or miss. Discord (556, 557, 558): magic, ranged or crush, blocked by the matching
// prayer (players camp Protect from Magic). Madness (550, 551, 552): no damage; on landing the player's weapon goes to
// his inventory and he wields it again a tick or three later. Confusion (553, 554, 555): no damage; the player is
// sent a short way further from him and walks back. Weights 6 / 2 / 1 (the recordings: 9 / 2 / 0 of 11).
//
// Scene tiles: his 3 x 3 is x -1..1, y -3..-1, his middle (0, -2); open ground all round.

import { attackTicks, dodgePath } from '../dodge.js';

const E = {
	speed: 4,
	seq: 3149,
	orbs: {
		discord: { cast: 556, proj: 557, impact: 558, weight: 6 },
		madness: { cast: 550, proj: 551, impact: 552, weight: 2 },
		confusion: { cast: 553, proj: 554, impact: 555, weight: 1 },
	},
	flight: { delay: 40, base: 30, perTile: 10, sh: 320, eh: 128, slope: 16, progress: 64 },
	castH: 320,
	impactH: 128,
	discordStyles: [['magic', 2], ['ranged', 1], ['melee', 1]],
	max: 22,
	sent: 2,
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const MID = [0, -2];
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 1) || (y >= -3 && y <= -1 && Math.abs(x) === 2);
const weighted = (r, rows) => {
	let n = r() * rows.reduce((s, [, w]) => s + w, 0);
	for (const [k, w] of rows) {
		if (n < w) return k;
		n -= w;
	}
	return rows[0][0];
};

export function chaosElementalFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -4, 4), int(r, 2, 2)];
	const n = 8;
	const first = int(r, 1, 3);
	const loop = n * E.speed;
	// His casts as the game draws them; one of the two specials is in every loop (the card is up for ~3 casts).
	let kinds;
	do kinds = Array.from({ length: n }, () => weighted(r, Object.entries(E.orbs).map(([k, v]) => [k, v.weight])));
	while (!kinds.slice(0, n - 2).some(k => k !== 'discord'));
	// Confusion sends him two tiles further from the elemental (back, or sideways at the back row) as it lands.
	const tiles = [];
	for (let x = -7; x <= 7; x++) for (let y = 0; y <= 4; y++) tiles.push([x, y]);
	const fixed = new Map();
	const sends = [];
	const idle = (k, u) => {
		const f = fixed.get(k);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger: () => false, idle });
	const landOf = (at, from) => at + Math.floor((E.flight.base + E.flight.perTile * cheb(MID, from)) / 30);
	kinds.forEach((k, i) => {
		const at = first + i * E.speed;
		if (k !== 'confusion') return;
		const land = landOf(at, plan.path[at - 1] || home);
		if (land + 4 >= loop) {
			kinds[i] = 'discord';
			return;
		}
		const was = plan.path[land - 1] || home;
		const to = was[1] + E.sent <= 4 ? [was[0], was[1] + E.sent] : [was[0] + (was[0] > 0 ? -E.sent : E.sent), was[1]];
		for (let k2 = at; k2 < land; k2++) fixed.set(k2, plan.path[k2] || home);
		fixed.set(land, to);
		sends.push(land);
		plan = dodgePath({ loop, home, tiles, danger: () => false, idle });
	});
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves) {
		const sent = sends.includes(m.at);
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run || sent ? { run: true } : {}), ...(sent ? { exact: 1 } : {}) } });
	}
	// Madness: the weapon off as it lands, back in hand a tick or three later; he cannot attack meanwhile.
	const unarmed = new Set();
	const worn = Object.values(o.slots).filter(Boolean);
	const bare = Object.entries(o.slots).filter(([s, v]) => v && s !== 'weapon').map(([, v]) => v);
	kinds.forEach((k, i) => {
		const at = first + i * E.speed;
		const orb = E.orbs[k];
		const from = tileAt(at);
		const cycles = E.flight.base + E.flight.perTile * cheb(MID, from);
		const land = at + Math.floor(cycles / 30);
		steps.push({ at, actor: 'boss', seq: E.seq, spot: { id: orb.cast, height: E.castH } });
		steps.push({
			at,
			actor: 'boss',
			projectile: { id: orb.proj, to: 'me', ticks: Math.ceil(cycles / 30), delay: E.flight.delay, cycles, startHeight: E.flight.sh, endHeight: E.flight.eh, slope: E.flight.slope, progress: E.flight.progress },
		});
		if (land >= loop) return;
		steps.push({ at: land, actor: 'me', spot: { id: orb.impact, height: E.impactH } });
		if (k === 'discord') {
			const style = weighted(r, E.discordStyles);
			steps.push({ at: land, actor: 'me', hit: { amount: style === 'magic' || r() < 0.3 ? 0 : int(r, 1, E.max) } });
			return;
		}
		if (k === 'madness' && o.slots.weapon && land + 3 < loop) {
			const back = land + int(r, 1, 3);
			steps.push({ at: land, actor: 'me', wear: bare });
			steps.push({ at: back, actor: 'me', wear: worn });
			for (let t = land - p.land; t <= back; t++) unarmed.add(t);
		}
	});
	const can = (k, u) => !melee || inMelee(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can, skip: unarmed })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const special = kinds.findIndex(k => k !== 'discord');
	return { loop, start: home, overhead: 'magic', actors: [], sceneStart: Math.max(0, first + special * E.speed - int(r, 1, 2)) };
}
