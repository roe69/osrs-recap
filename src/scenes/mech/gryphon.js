// The Shellbane Gryphon on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim
// shellbane-gryphon/data.ts, fight.ts, docs/bosses/shellbane-gryphon.md; numbers there are from recordings).
//
// He walks into melee reach and attacks every 5 ticks only from there: a swing (12552, landing on its tick; 0 under
// Protect from Melee with the tortugan shield, every recorded one) or, 1 in 8, a ranged shot (12554, 3459 34 -> 60
// cycles, 3460 on the player at 124, landing 2 ticks on, through the melee prayer). Every 6-9 attacks a special,
// whirlwind and spit evenly. The whirlwind (12555): a whirlwind (loc 57917, strength 1) forms on the tile the player
// stood on at the end of the tick before, 2 ticks on and every 3 after, five in all; 6 ticks after the last they all
// turn active (57918) and hurt whoever stands on one, and 25 ticks later they burst (strength 1: its own tile only)
// and are gone 2 ticks on. The corrosive spit (12553): 2 ticks on it leaves (3461, 0 -> 90 cycles, 220 -> 15) for the
// tile he stands on, splashing there (3462-3469, pointing at the gryphon) 5 ticks after the seq, read on the tile of
// the end of the tick before. Players step a tile along his side for each whirlwind and off the spit's tile.
//
// Scene tiles, viewed from the west where the player comes in: x = 8875 - map y, y = 3177 - map x; his 4 x 4 is
// drawn as x -1..1, y -4..-1 (the stage snaps an even footprint by half a tile); his melee reach is the walk RING.

import { attackTicks } from '../dodge.js';

const G = {
	speed: 5,
	seq: { melee: 12552, spit: 12553, ranged: 12554, whirlwind: 12555 },
	rangedOneIn: 8,
	ranged: { proj: 3459, impact: 3460, impactH: 124, land: 2, delay: 34, cycles: 60, startHeight: 390, endHeight: 124, slope: 10, progress: 128 },
	maxHit: 22,
	spit: { proj: 3461, launch: 2, land: 5, delay: 0, cycles: 90, startHeight: 220, endHeight: 15, slope: 6, progress: 320 },
	// Splashes clockwise from north (data.ts SPLASH), in scene directions: the one pointing from the tile at him.
	splash: { n: 3462, ne: 3467, e: 3463, se: 3468, s: 3464, sw: 3469, w: 3465, nw: 3466 },
	whirl: { first: 2, every: 3, count: 5, activate: 6, burst: 25, gone: 2, loc: 57917, active: 57918 },
	loop: 60,
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
// His reach as one walk along his sides: the left side back to front, the front row, the right side front to back.
const RING = [
	[-2, -4],
	[-2, -3],
	[-2, -2],
	[-2, -1],
	[-1, 0],
	[0, 0],
	[1, 0],
	[2, -1],
	[2, -2],
	[2, -3],
	[2, -4],
];
// The splash pointing from tile u at his middle (data.ts spitSplash). The stage turns scene graphics with the slot,
// picked as for a south-facing one: scene +x is east, -y north.
const SPLASH = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
const splashOf = u => {
	const east = -u[0];
	const north = u[1] + 2.5;
	const turn = (Math.atan2(east, north) / (2 * Math.PI) + 1) % 1;
	return G.splash[SPLASH[Math.round(turn * 8) % 8]];
};

export function gryphonFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const loop = G.loop;
	const h = int(r, 4, 6);
	const home = RING[h];
	// The tile at the end of each tick, his steps along RING.
	const at = new Array(loop).fill(h);
	const walk = (from, to, t0) => {
		let i = from;
		let t = t0;
		while (i !== to) {
			i += Math.sign(to - i);
			for (let k = t; k < loop; k++) at[k] = i;
			t++;
		}
		return t;
	};
	const first = int(r, 1, 3);
	const turns = [];
	for (let t = first; t < loop; t += G.speed) turns.push(t);
	// The stage: the whirlwinds early in the loop, or one or two spits.
	const whirl = r() < 0.5;
	const kinds = turns.map(() => (r() < 1 / G.rangedOneIn ? 'ranged' : 'melee'));
	const specials = [];
	if (whirl) {
		// His first turn: the whirlwinds, their burst and his walk home take the rest of the loop.
		const s = 0;
		specials.push(s);
		kinds[s] = 'whirlwind';
	} else {
		const s = int(r, 0, 2);
		specials.push(s);
		kinds[s] = 'spit';
		const s2 = s + int(r, 6, 9);
		if (s2 < turns.length && turns[s2] + G.spit.land + 3 < loop) {
			specials.push(s2);
			kinds[s2] = 'spit';
		}
	}
	const locs = [];
	const tileOf = t => RING[t < 0 ? h : at[t]];
	for (const s of specials) {
		const T = turns[s];
		if (kinds[s] === 'whirlwind') {
			// He steps a tile along his side after each whirlwind forms, the same way each time, then home once
			// they have burst.
			const dir = h === 4 ? 1 : h === 6 ? -1 : r() < 0.5 ? -1 : 1;
			const forms = [];
			for (let k = 0; k < G.whirl.count; k++) {
				const F = T + G.whirl.first + k * G.whirl.every;
				forms.push({ F, u: tileOf(F - 1) });
				walk(h + k * dir, h + (k + 1) * dir, F);
			}
			const A = forms[forms.length - 1].F + G.whirl.activate;
			const B = A + G.whirl.burst;
			walk(h + G.whirl.count * dir, h, B + G.whirl.gone + int(r, 0, 2));
			forms.forEach(({ F, u }, k) => {
				locs.push({ id: `whirl${k}`, loc: G.whirl.loc, at: u, hidden: true, fit: false });
				locs.push({ id: `whirlOn${k}`, loc: G.whirl.active, at: u, hidden: true, fit: false });
				steps.push({ at: F, show: [`whirl${k}`] });
			});
			steps.push({ at: A, hide: forms.map((_, k) => `whirl${k}`), show: forms.map((_, k) => `whirlOn${k}`) });
			steps.push({ at: B + G.whirl.gone, hide: forms.map((_, k) => `whirlOn${k}`) });
		} else {
			// The spit leaves for his tile 2 ticks on; he steps a tile along before it lands, and back after.
			const target = tileOf(T + G.spit.launch - 1);
			const side = h === 4 ? 1 : h === 6 ? -1 : r() < 0.5 ? -1 : 1;
			const stepAt = T + G.spit.launch + int(r, 0, 1);
			walk(h, h + side, stepAt);
			walk(h + side, h, T + G.spit.land + 1 + int(r, 0, 2));
			steps.push({
				at: T + G.spit.launch,
				actor: 'boss',
				projectile: {
					id: G.spit.proj,
					to: target,
					ticks: G.spit.land - G.spit.launch,
					delay: G.spit.delay,
					cycles: G.spit.cycles,
					startHeight: G.spit.startHeight,
					endHeight: G.spit.endHeight,
					slope: G.spit.slope,
					progress: G.spit.progress,
				},
			});
			steps.push({ at: T + G.spit.land, mapAnim: { id: splashOf(target), at: target, height: 0 } });
		}
	}
	const path = at.map(i => RING[i]);
	const moves = [];
	for (let t = 0; t < loop; t++) if (!same(tileOf(t - 1), path[t])) moves.push({ at: t, to: path[t] });
	for (const m of moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false } });

	// His turns: the swing lands on its tick, blocked by the prayer; a shot lands 2 on, through it.
	turns.forEach((T, i) => {
		const k = kinds[i];
		steps.push({ at: T, actor: 'boss', seq: G.seq[k] });
		if (k === 'melee') steps.push({ at: T, actor: 'me', hit: { amount: 0 } });
		if (k !== 'ranged') return;
		steps.push({
			at: T,
			actor: 'boss',
			projectile: {
				id: G.ranged.proj,
				to: 'me',
				ticks: G.ranged.land,
				delay: G.ranged.delay,
				cycles: G.ranged.cycles,
				startHeight: G.ranged.startHeight,
				endHeight: G.ranged.endHeight,
				slope: G.ranged.slope,
				progress: G.ranged.progress,
			},
		});
		const land = T + G.ranged.land;
		if (land >= loop) return;
		steps.push({ at: land, actor: 'me', spot: { id: G.ranged.impact, height: G.ranged.impactH } });
		steps.push({ at: land, actor: 'me', hit: { amount: r() < 0.3 ? 0 : int(r, 1, Math.min(G.maxHit, K.HIT_CAP)) } });
	});
	// His own attacks from where he stands, never while stepping.
	for (const a of attackTicks({ path, moves, speed: p.speed, start: int(r, 0, 2) })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const lead = turns[specials[0]];
	return { loop, start: home, overhead: 'melee', actors: [], locs, sceneStart: Math.max(0, lead - int(r, 1, 2)) };
}
