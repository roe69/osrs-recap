// The Phantom Muspah on the recap's boss cards: its Ranged form (the one on the stage) at a random stretch each
// showing, on the game's clock (sim phantom-muspah/data.ts, fight.ts, docs/bosses/phantom-muspah.md; numbers there are
// from recorded kills).
//
// The Ranged form attacks every 6 ticks: the spit (9922, projectile 2329, start 26, end 42 + 2 a tile and at least 60,
// heights 130 -> 100, the landed spit 2293 on the player at its end), the splat 2 ticks on, max 61, a fifth of that
// through Protect from Missiles; one turn in five (never twice running) the magic orb (9918 with 2319 on it, the orb
// 2327 leaving 2 ticks later, start 24, end 36 + 2 a tile and at least 54, heights 400 -> 96), the splat 4 ticks after
// the charge with 2328 on the player, max 72, Protect from Magic read 3 ticks on. As it swaps into this form (9937 with
// 2334) spikes rise: the warning 2335, the rising loc 46693 with 2324 two ticks on, the spike 46695 three ticks on, one
// on the player's tile and one beside each spike already up (the first free of south, north, east, west); a player on
// one as it comes up is knocked back and the Muspah heals. Its first attack comes 6 ticks after the swap.
//
// Scene tiles, viewed from the east: x = map y - 4260, y = map x - 2849 (its south-west map tile (2844, 4258)); its
// 5 x 5 is x -2..2, y -5..-1, its middle (0, -3).

import { dodgePath } from '../dodge.js';

const P = {
	speed: 6,
	seq: { spit: 9922, magic: 9918, swapIn: 9937 },
	spot: { charge: 2319, swap: 2334, warning: 2335, rise: 2324 },
	spit: { id: 2329, impact: 2293, delay: 26, startHeight: 130, endHeight: 100, slope: 5, progress: 244, land: 2, max: 61 },
	orb: { id: 2327, impact: 2328, delay: 24, startHeight: 400, endHeight: 96, slope: 5, progress: 0, leave: 2, land: 4, max: 72 },
	loc: { rising: 46693, spike: 46695 },
	rise: { loc: 2, spike: 3 },
	mid: [0, -3],
	// South, north, east, west in scene tiles (the map's y is the scene's x here).
	grow: [
		[-1, 0],
		[1, 0],
		[0, 1],
		[0, -1],
	],
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const under = ([x, y]) => Math.abs(x) <= 2 && y >= -5 && y <= -1;

export function phantomMuspahFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const loop = 48;
	// It walks at a melee fighter in this form too, so everyone fights it from a few tiles off or beside it.
	const home = o.style === 'melee' ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 2, 4)];
	// The stage: just swapped into this form (with its spikes), or a stretch of its attacks.
	const swap = r() < 0.55 ? int(r, 2, 6) : -1;
	const locs = [];
	const spikes = [];
	let plan = { path: Array(loop).fill(home), moves: [], hits: [] };
	if (swap >= 0) {
		// Two spikes already stand somewhere near (from an earlier batch), out of his way.
		const old = [];
		while (old.length < 2) {
			const u = [int(r, -7, 7), int(r, -1, 5)];
			if (under(u) || cheb(u, home) < 2 || old.some(v => key(v) === key(u))) continue;
			old.push(u);
		}
		const taken = new Set([...old.map(key)]);
		const fresh = [home];
		taken.add(key(home));
		for (const s of old) {
			const g = P.grow.map(([dx, dy]) => [s[0] + dx, s[1] + dy]).find(u => !taken.has(key(u)) && !under(u));
			if (g) {
				fresh.push(g);
				taken.add(key(g));
			}
		}
		old.forEach((u, i) => locs.push({ id: `old${i}`, loc: P.loc.spike, at: u, fit: false }));
		fresh.forEach((u, i) => {
			spikes.push(u);
			locs.push({ id: `rise${i}`, loc: P.loc.rising, at: u, fit: false, hidden: true });
			locs.push({ id: `spike${i}`, loc: P.loc.spike, at: u, fit: false, hidden: true });
			steps.push({ at: swap, mapAnim: { id: P.spot.warning, at: u, height: 0 } });
			steps.push({ at: swap + P.rise.loc, show: [`rise${i}`] });
			steps.push({ at: swap + P.rise.loc, mapAnim: { id: P.spot.rise, at: u, height: 0 } });
			steps.push({ at: swap + P.rise.spike, hide: [`rise${i}`], show: [`spike${i}`] });
			steps.push({ at: loop - 1, hide: [`spike${i}`] });
		});
		steps.push({ at: swap, actor: 'boss', seq: P.seq.swapIn, spot: { id: P.spot.swap, height: 0 } });
		// He steps off the warning before the spike comes up, onto a free tile, and back once they are gone.
		const blocked = new Set([...old.map(key)]);
		const tiles = [];
		for (let x = -8; x <= 8; x++) for (let y = -2; y <= 4; y++) if (!under([x, y]) && !blocked.has(key([x, y]))) tiles.push([x, y]);
		const up = swap + P.rise.spike;
		const danger = (t, u) => t >= up && t < loop - 1 && spikes.some(s => key(s) === key(u));
		const idle = (t, u) => 0.12 * cheb(u, home);
		plan = dodgePath({ loop, home, tiles, danger, idle });
		for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	}
	const path = plan.path;
	const tileAt = t => (t <= 0 ? home : path[Math.min(t - 1, loop - 1)]);
	// Its turns from 6 ticks after the swap (or any point of a stretch), an orb one turn in five, never twice running.
	let lastOrb = false;
	const lands = [];
	for (let t = swap >= 0 ? swap + 6 : int(r, 0, 5); t < loop; t += P.speed) {
		const orb = !lastOrb && r() < 0.2;
		lastOrb = orb;
		const d = cheb(P.mid, tileAt(t));
		if (orb) {
			const end = Math.max(54, 36 + 2 * d);
			steps.push({ at: t, actor: 'boss', seq: P.seq.magic, spot: { id: P.spot.charge, height: 0 } });
			steps.push({ at: t + P.orb.leave, actor: 'boss', projectile: { id: P.orb.id, to: 'me', ticks: Math.ceil(end / 30), delay: P.orb.delay, cycles: end, startHeight: P.orb.startHeight, endHeight: P.orb.endHeight, slope: P.orb.slope, progress: P.orb.progress } });
			lands.push({ at: t + P.orb.land, want: 'magic', read: t + 3, impact: P.orb.impact, max: P.orb.max });
			continue;
		}
		const end = Math.max(60, 42 + 2 * d);
		steps.push({ at: t, actor: 'boss', seq: P.seq.spit });
		steps.push({ at: t, actor: 'boss', projectile: { id: P.spit.id, to: 'me', ticks: Math.ceil(end / 30), delay: P.spit.delay, cycles: end, startHeight: P.spit.startHeight, endHeight: P.spit.endHeight, slope: P.spit.slope, progress: P.spit.progress } });
		// The landed spit goes out with the throw, delayed to its end cycle (Hespori-3282 t5470: delay 60, t5570: 68).
		lands.push({ at: t + P.spit.land, want: 'missiles', read: t, max: P.spit.max, impact: P.spit.impact, height: 100, spotAt: t + Math.floor(end / 30), delay: end % 30 });
	}
	// His prayer: Missiles held; Magic clicked the tick after the orb's charge shows, Missiles back after its read.
	const clicks = new Map();
	for (const l of lands) if (l.want === 'magic') {
		clicks.set(l.read - 2, 'magic');
		clicks.set(l.read + 1, 'missiles');
	}
	const upAt = [];
	for (let t = 0, cur = 'missiles'; t < loop; t++) upAt.push((cur = clicks.get(t) ?? cur));
	for (const [t, w] of clicks) if (t < loop) steps.push({ at: t, actor: 'me', overhead: w });
	for (const l of lands) {
		// A shot late in the loop lands early in the next. The orb's 2328 comes on the splat tick with no delay, a few
		// cycles after the orb ends (ToM-91 t8210 / 8212, Hespori-3282 t5577 / 5580).
		if (l.impact) steps.push({ at: (l.spotAt ?? l.at) % loop, actor: 'me', spot: { id: l.impact, height: l.height ?? 124, ...(l.delay ? { delay: l.delay } : {}) } });
		const prayed = upAt[Math.min(l.read, loop - 1)] === l.want;
		steps.push({ at: l.at % loop, actor: 'me', hit: { amount: prayed ? (l.want === 'missiles' ? int(r, 0, 2) : 0) : int(r, 0, l.max) } });
	}
	const stepping = new Set(plan.moves.flatMap(m => [m.at, m.at - 1]));
	let last = -99;
	for (let t = int(r, 0, p.speed - 1); t < loop; t++) {
		if (t - last < p.speed || stepping.has(t)) continue;
		if (o.style === 'melee' && cheb(tileAt(t + 1), home) > 0) continue;
		K.attack(steps, r, p, t, loop);
		last = t;
	}
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const open = swap >= 0 ? Math.max(0, swap - int(r, 1, 2)) : int(r, 0, 10);
	return { loop, start: home, overhead: 'missiles', locs, sceneStart: open };
}
