// Callisto and Artio on the recap's boss cards: a random stage of the fight each showing, on the game's clock (sim
// callisto/data.ts, fight.ts, docs/bosses/callisto.md; numbers there are from recordings).
//
// The next attack comes by the last one: a swing (10012) 6 ticks, a ranged shot (10013, 2349 on him, shot 2350 landing
// floor((30 + 6 d) / 30) on, d from his middle, burst 2351) 5, the knockback orb (10014, orb 133 landing
// floor((60 + 12 d) / 30) on) 8. In reach he swings, out of it he shoots, and the orb now and then: under Protect from
// Magic it is a 0 a tick later, off it the player flies back (an exact move, seq 12212) and is hit 3 ticks on, 20 for
// two tiles. At 2/3 and 1/3 hp he roars (10015, glow 2352 / Artio 2353), his next attack 6 ticks on; from the tick
// after the first roar bear traps (47146) come in batches of 5 every 6 ticks on random floor tiles (2343 a tick
// before), each gone 29 ticks later (Artio 49).
//
// Scene tiles, viewed from the north where the player comes in: Callisto x = 3358 - map x, y = map y - 10327 (his
// 5 x 5 x -2..2, y -5..-1); Artio x = 3357 - map x, y = map y - 10325 (her 3 x 3). The den's floor (an octagon, map
// x 3350..3368, y 10316..10337) holds every tile used here: x -7..7, y -6..5.

import { attackTicks, dodgePath } from '../dodge.js';

const B = {
	seq: { melee: 10012, ranged: 10013, orb: 10014, roar: 10015 },
	gap: { melee: 6, ranged: 5, orb: 8, roar: 6 },
	stomp: 2349,
	ranged: { proj: 2350, impact: 2351, start: 30, base: 30, perTile: 6, slope: 10, progress: 50, sh: 0, eh: 40 },
	orb: { proj: 133, start: 60, base: 60, perTile: 12, slope: 10, progress: 50, sh: 40, eh: 40 },
	knock: { seq: 12212, cycles: 30, tiles: 2, hitAfter: 3, hit: 20 },
	roar: { callisto: 2352, 'npc:11992': 2353 },
	trap: { loc: 47146, spot: 2343, batch: 5, every: 6, life: { callisto: 29, 'npc:11992': 49 } },
	melee: { callisto: [18, 22], 'npc:11992': [5, 11] },
	rangedMax: { callisto: 22, 'npc:11992': 17 },
	floor: { x0: -7, x1: 7, y0: -6, y1: 5 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

export function callistoFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const big = slot === 'callisto';
	const half = big ? 2 : 1;
	const depth = big ? 5 : 3;
	const mid = [0, -Math.ceil(depth / 2)];
	const under = ([x, y]) => Math.abs(x) <= half && y >= -depth && y <= -1;
	// His reach: a side tile or a corner diagonal to his footprint.
	const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= half + 1) || (y >= -depth && y <= -1 && Math.abs(x) === half + 1);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -half, half), 0] : [int(r, -half - 3, half + 2), int(r, 2, 3)];
	// The stage: before his first roar, into the traps, or his second roar among them (never the first one, which starts
	// them: the loop's traps would all vanish at once at every wrap).
	const roll = r();
	const stage = roll < 0.3 ? 'early' : roll < 0.65 ? 'roar' : 'traps';
	// His turns: in reach a swing every 6 ticks; at range shots every 5 with the orb now and then (8 after it).
	const kinds = [];
	const n = int(r, 4, 5);
	const orbAt = !melee && r() < 0.7 ? int(r, 1, n - 2) : -1;
	const roarAt = stage === 'roar' ? int(r, 0, 1) : -1;
	for (let i = 0; i < n; i++) kinds.push(i === roarAt ? 'roar' : i === orbAt ? 'orb' : melee ? 'melee' : 'ranged');
	const first = int(r, 1, 3);
	const turns = [];
	let t = first;
	for (const k of kinds) {
		turns.push({ at: t, kind: k });
		t += B.gap[k];
	}
	const loop = t - first;
	const wrap = u => u % loop;
	for (const turn of turns) turn.at = wrap(turn.at);
	turns.sort((a, b) => a.at - b.at);

	const tiles = [];
	for (let x = -half - 5; x <= half + 5; x++)
		for (let y = melee ? 0 : 1; y <= (melee ? 2 : 4); y++) tiles.push([x, y]);
	// The knockback: off his prayer as the orb lands he flies two tiles straight back and stands stunned to the hit.
	const orbTurn = turns.find(x => x.kind === 'orb');
	const orbLand = orbTurn ? orbTurn.at + Math.floor((B.orb.base + B.orb.perTile * cheb(home, mid)) / 30) : -1;
	// (Only from the front row of his stand: two tiles further back is the last row the stage shows.)
	const knocked = orbTurn && home[1] === 2 && orbLand + B.knock.hitAfter < loop - 2 && r() < 0.4;
	const flown = knocked ? [home[0], home[1] + B.knock.tiles] : null;
	const fixed = new Map();
	if (knocked) {
		for (let k = orbTurn.at; k < orbLand; k++) fixed.set(k, home);
		for (let k = orbLand; k <= orbLand + B.knock.hitAfter; k++) fixed.set(k, flown);
	}
	const idle = (k, u) => {
		const f = fixed.get(k);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	};
	// The traps, kept off the tiles he walks. They run all loop and through its wrap (a trap laid late in the loop is
	// still up as it restarts), each up for its own life cut to fit the loop (Callisto's 29 ticks and Artio's 49 are
	// longer than a card's loop, and a trap that never went would never show the game taking it away).
	const trapFrom = stage === 'early' ? -1 : int(r, 0, 4);
	const life = Math.min(B.trap.life[slot] ?? B.trap.life.callisto, loop - 4);
	const traps = [];
	const up = (x, k) => {
		const m = ((k % loop) + loop) % loop;
		return x.show < x.hide ? m >= x.show && m < x.hide : m >= x.show || m < x.hide;
	};
	const live = (k, u) => traps.some(x => x.key === key(u) && up(x, k));
	let plan = dodgePath({ loop, home, tiles, danger: () => false, idle });
	if (trapFrom >= 0) {
		const walked = new Set([home, ...plan.path].map(key));
		for (let b = trapFrom; b + 2 < loop; b += B.trap.every) {
			for (let i = 0, tries = 0; i < B.trap.batch && tries < 80; tries++) {
				const u = [int(r, B.floor.x0, B.floor.x1), int(r, B.floor.y0, B.floor.y1)];
				const x = { id: `trap${traps.length}`, at: u, key: key(u), cast: b, show: (b + 1) % loop, hide: (b + 1 + life) % loop };
				if (under(u) || walked.has(x.key)) continue;
				// Never two on one tile at once (each is up life ticks of the loop).
				if (traps.some(y => y.key === x.key && Array.from({ length: loop }, (_, k) => up(x, k) && up(y, k)).some(Boolean)))
					continue;
				traps.push(x);
				i++;
			}
		}
		plan = dodgePath({ loop, home, tiles, danger: (k, u) => live(k - 1, u), idle });
	}
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves) {
		if (knocked && m.at === orbLand) {
			steps.push({ at: m.at, actor: 'me', move: { to: m.to, run: true, click: false, exact: B.knock.cycles } });
			steps.push({ at: m.at, actor: 'me', seq: B.knock.seq });
			continue;
		}
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	}
	for (const x of traps) {
		steps.push({ at: x.cast, mapAnim: { id: B.trap.spot, at: x.at, height: 0 } });
		steps.push({ at: x.show, show: [x.id] });
		steps.push({ at: x.hide, hide: [x.id] });
	}

	// His prayer: Protect from Melee beside him, else Missiles with Magic flicked up for the orb (now and then missed).
	const opening = melee ? 'melee' : 'missiles';
	const shot = (at, f, id) => {
		const d = cheb(tileAt(at), mid);
		const cycles = f.base + f.perTile * d;
		steps.push({
			at,
			actor: 'boss',
			projectile: { id, to: 'me', ticks: Math.ceil(cycles / 30), delay: f.start, cycles, startHeight: f.sh, endHeight: f.eh, slope: f.slope, progress: f.progress },
		});
		return at + Math.floor(cycles / 30);
	};
	for (const turn of turns) {
		const at = turn.at;
		if (turn.kind === 'roar') {
			steps.push({ at, actor: 'boss', seq: B.seq.roar, spot: { id: B.roar[slot] ?? B.roar.callisto, height: 0 } });
			continue;
		}
		if (turn.kind === 'melee') {
			if (!inMelee(tileAt(at))) continue;
			const [lo, hi] = B.melee[slot] ?? B.melee.callisto;
			steps.push({ at, actor: 'boss', seq: B.seq.melee });
			steps.push({ at, actor: 'me', hit: { amount: int(r, lo, hi) } });
			continue;
		}
		if (turn.kind === 'ranged') {
			steps.push({ at, actor: 'boss', seq: B.seq.ranged, spot: { id: B.stomp, height: 0 } });
			const land = shot(at, B.ranged, B.ranged.proj);
			if (land >= loop) continue;
			steps.push({ at: land, actor: 'me', spot: { id: B.ranged.impact, height: 0 } });
			steps.push({ at: land, actor: 'me', hit: { amount: 0 } });
			continue;
		}
		steps.push({ at, actor: 'boss', seq: B.seq.orb });
		const land = shot(at, B.orb, B.orb.proj);
		if (knocked) {
			steps.push({ at: land + B.knock.hitAfter, actor: 'me', hit: { amount: B.knock.hit } });
			continue;
		}
		steps.push({ at: int(r, at + 1, land - 1), actor: 'me', overhead: 'magic' });
		if (land + 1 < loop) steps.push({ at: land + 1, actor: 'me', hit: { amount: 0 } });
		steps.push({ at: Math.min(loop - 1, land + int(r, 1, 2)), actor: 'me', overhead: 'missiles' });
	}
	// His attacks between his steps, never while stunned, in reach when in melee.
	const busy = new Set(fixed.keys());
	const can = (k, u) => !busy.has(k) && !busy.has(k + 1) && (!melee || inMelee(u));
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const locs = traps.map(x => ({ id: x.id, loc: B.trap.loc, at: x.at, hidden: !up(x, 0), fit: false }));
	const lead = turns.find(x => x.kind !== (melee ? 'melee' : 'ranged'));
	const open = lead ? Math.max(0, lead.at - int(r, 1, 2)) : trapFrom > 0 ? trapFrom - 1 : 0;
	return { loop, start: home, overhead: opening, locs, sceneStart: open };
}
