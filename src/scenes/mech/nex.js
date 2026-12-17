// Nex on the recap's boss cards: a random phase of her fight each showing, on the game's clock (sim nex/data.ts,
// fight.ts, docs/bosses/nex.md; numbers there are from recordings).
//
// She acts every 4 ticks; every sixth action is her phase's special and the action after it comes that special's own
// gap later. An attack is the phase's spell (smoke 1997 / 1998, shadow arrows 1999, blood 2000 / 2001, ice 2004 / 2005,
// Zaros 2007 / 2008; cast 9189, 9188 in blood and ice) from her centre, launched 46 cycles in and ending 36 + 10 a tile
// (at least 60), landing floor((end + 14) / 30) ticks on (a tick more in the Zaros phase), or her swing (9180) at a
// player beside her, never more than three in a row. Specials played here: Choke (9188; a cough on the player, 1103,
// every 3 ticks from +2), Shadow Smash (9186; a shadow loc 42942 under the player, gone at +4 with 383 on its tile,
// hitting whoever still stands there), Blood Siphon (9183 with 2015 on her; a blood reaver, npc 11294, rises with
// 2017 and rushes the player every 5 ticks from +1, 372 / 373; players stop hitting her and shoot it down),
// Containment (9186; stalagmites 42943 round her at +5, a player beside her spiked to the spot and hit at +6, free at
// +15) and Ice Prison (9188 with 2006; stalagmites 42944 on the 8 tiles round the player as it lands, frozen, shattering
// 8 ticks later and the hit a tick after). The Zaros phase opens with her turmoil (9179, 2016). The phase's mage casts
// at the player now and then (1979; Fumus 390 / 391, Umbra 383, Cruor 377, Glacies 368 / 369). Not played: Smoke Dash
// and Embrace Darkness (she leaves her tile, the darkness is the screen), the blood sacrifice (his escape is 7 tiles
// out), her curse forms.
//
// Scene tiles (her room seen from the west, stageNpcArenas): her 3 x 3 is x -1..1, y -3..-1, her centre (0, -2); the
// mages' corners drawn in onto the north-south bridge (x across, y -3..-1); he stands on the west bridge, x -1..1.

import { attackTicks, dodgePath } from '../dodge.js';

const N = {
	speed: 4,
	seq: { cast: 9189, castAlt: 9188, melee: 9180, smash: 9186, siphon: 9183, turmoil: 9179 },
	spell: {
		smoke: { proj: 1997, impact: 1998, impactH: 100, h: [100, 96], seq: 9189 },
		shadow: { proj: 1999, impact: -1, h: [140, 130], seq: 9189 },
		blood: { proj: 2000, impact: 2001, impactH: 0, h: [50, 40], seq: 9188 },
		ice: { proj: 2004, impact: 2005, impactH: 0, h: [60, 50], seq: 9188 },
		zaros: { proj: 2007, impact: 2008, impactH: 124, h: [100, 96], seq: 9189 },
	},
	flight: { delay: 46, slope: 5, progress: 84, base: 36, perTile: 10, min: 60 },
	meleeRun: 3,
	recover: { choke: 4, smash: 8, siphon: 10, contain: 7, prison: 8, none: 4 },
	choke: { cough: 1103, at: [2, 5, 8] },
	smash: { loc: 42942, burst: 4, impact: 383 },
	siphon: { spot: 2015, npc: 11294, summon: 2017, every: 5, first: 1, seq: 9194, rush: 372, rushHit: 373, death: 9192, gone: 3, hp: 150 },
	reaverFlight: { delay: 42, base: 42, perTile: 10, min: 60, startHeight: 0, endHeight: 10, slope: 4, progress: 64 },
	contain: { loc: 42943, form: 5, hit: 6, clear: 15 },
	prison: { proj: 2006, h: [30, 20], loc: 42944, shatter: 8, hit: 9 },
	turmoil: 2016,
	mages: {
		smoke: { npc: 11283, at: [-6, -1], proj: 390, impact: 391, impactH: 124 },
		shadow: { npc: 11284, at: [-6, -3], impact: 383 },
		blood: { npc: 11285, at: [6, -3], impact: 377 },
		ice: { npc: 11286, at: [6, -1], proj: 368, impact: 369, ice: true },
	},
	mageFlight: { delay: 51, base: 46, perTile: 10, min: 60, startHeight: 172, endHeight: 124, slope: 16, progress: 64 },
	mageEvery: 5,
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const CENTRE = [0, -2];
// An impact sent with its shot pops on the shot's end cycle: the delay past the tick it is put on.
const pop = end => (end % 30 ? { delay: end % 30 } : {});
const under = ([x, y]) => Math.abs(x) <= 1 && y >= -3 && y <= -1;
const inReach = ([x, y]) => y === 0 && Math.abs(x) <= 1;
// The tiles round her footprint (her stalagmite ring).
const RING = [];
for (let x = -2; x <= 2; x++) for (let y = -4; y <= 0; y++) if (!under([x, y])) RING.push([x, y]);

export function nexFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// The phase: blood only for a ranged or magic player (he shoots the reaver down).
	const phases = melee ? ['smoke', 'shadow', 'ice', 'zaros'] : ['smoke', 'shadow', 'blood', 'ice', 'zaros'];
	const phase = phases[Math.floor(r() * phases.length)];
	const specialOf = {
		smoke: () => 'choke',
		shadow: () => 'smash',
		blood: () => 'siphon',
		ice: () => (melee && r() < 0.5 ? 'contain' : 'prison'),
		zaros: () => 'none',
	}[phase];
	const specials = [specialOf(), specialOf()];
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -1, 1), int(r, 2, 4)];
	const tiles = [];
	for (let x = -1; x <= 1; x++) for (let y = 0; y <= 4; y++) tiles.push([x, y]);

	// Her actions: [special, five attacks] twice, from a random point of that cycle so each showing opens elsewhere.
	const first = int(r, 1, 3);
	const acts = [];
	let t = first;
	for (const sp of specials) {
		acts.push({ at: t, kind: sp });
		t += N.recover[sp];
		for (let i = 0; i < 5; i++) {
			acts.push({ at: t, kind: 'attack' });
			t += N.speed;
		}
	}
	const loop = t - first;
	// A special plays out before the loop ends (its locs, its reaver), so only shifts that leave each room.
	const lasts = { choke: 9, smash: 5, siphon: 2 + 3 * p.speed + p.land + 4, prison: 16, contain: N.contain.clear + 1, none: 0 };
	const fits = sh => acts.every(a => a.kind === 'attack' || ((a.at - first + sh) % loop) + first + lasts[a.kind] < loop);
	const shifts = K.shuffled([0, 1, 2, 3, 4, 5].map(i => i * N.speed), r);
	const shift = shifts.find(fits) ?? 0;
	for (const a of acts) a.at = ((a.at - first + shift) % loop) + first;
	acts.sort((a, b) => a.at - b.at);
	const zarosOpen = phase === 'zaros' && r() < 0.5;

	// Where he must be: frozen in a prison, held in the ring, standing still while he shoots a reaver.
	const fixed = new Map();
	const shadows = [];
	const danger = (k, u) => shadows.some(s => k === s.burst && key(u) === key(s.at)) || under(u);
	const idle = (k, u) => {
		const f = fixed.get(k);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		return (melee ? (inReach(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	const tileAt = k => (k <= 0 ? home : plan.path[Math.min(k - 1, loop - 1)]);
	for (const a of acts) {
		if (a.kind === 'smash') {
			const at = tileAt(a.at);
			fixed.set(a.at - 1, at);
			// Off it by the end of +3 (the burst reads where he stood then), and back after.
			shadows.push({ at, burst: a.at + N.smash.burst });
			plan = dodgePath({ loop, home, tiles, danger, idle });
		} else if (a.kind === 'prison') {
			const at = tileAt(a.at);
			const end = Math.max(N.flight.min, N.flight.base + N.flight.perTile * cheb(CENTRE, at));
			a.land = a.at + Math.floor((end + 14) / 30);
			a.end = end;
			a.tile = at;
			for (let k = a.at - 1; k <= a.land + N.prison.shatter && k < loop; k++) fixed.set(k, at);
			plan = dodgePath({ loop, home, tiles, danger, idle });
		} else if (a.kind === 'contain') {
			const at = tileAt(a.at);
			a.tile = at;
			for (let k = a.at + N.contain.form - 1; k < a.at + N.contain.clear && k < loop; k++) fixed.set(k, at);
			plan = dodgePath({ loop, home, tiles, danger, idle });
		} else if (a.kind === 'siphon') {
			const at = tileAt(a.at);
			a.tile = at;
			for (let k = a.at - 1; k < Math.min(loop, a.at + 14); k++) fixed.set(k, at);
			plan = dodgePath({ loop, home, tiles, danger, idle });
		}
	}
	const path = plan.path;
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	const hitTicks = new Set();
	const hitMe = (k, amount, by) => {
		if (k >= loop || hitTicks.has(k)) return;
		hitTicks.add(k);
		steps.push({ at: k, actor: 'me', hit: { amount }, ...(by ? { by } : {}) });
	};
	for (const h of plan.hits) hitMe(h, int(r, 20, K.HIT_CAP));

	const actors = [];
	const locs = [];
	const skip = new Set();
	const spell = N.spell[phase];
	let swings = 0;
	if (zarosOpen) {
		steps.push({ at: 0, actor: 'boss', seq: N.seq.turmoil, spot: { id: N.turmoil, height: 0 } });
	}
	for (const a of acts) {
		const at = tileAt(a.at);
		if (a.kind === 'attack' || a.kind === 'none') {
			if (zarosOpen && a.at < 4) continue;
			if (melee && inReach(at) && swings < N.meleeRun && r() < 0.7) {
				swings++;
				steps.push({ at: a.at, actor: 'boss', seq: N.seq.melee });
				hitMe(a.at, r() < 0.4 ? 0 : int(r, 1, 6));
				continue;
			}
			swings = 0;
			const end = Math.max(N.flight.min, N.flight.base + N.flight.perTile * cheb(CENTRE, at));
			const land = a.at + Math.floor((end + 14) / 30) + (phase === 'zaros' ? 1 : 0);
			steps.push({ at: a.at, actor: 'boss', seq: spell.seq });
			steps.push({ at: a.at, actor: 'boss', projectile: { id: spell.proj, to: 'me', ticks: Math.ceil(end / 30), delay: N.flight.delay, cycles: end, startHeight: spell.h[0], endHeight: spell.h[1], slope: N.flight.slope, progress: N.flight.progress } });
			// The impact goes out with the cast, delayed to the flight's end (R6-R8: 716 of 716); a cast late in the loop
			// lands early in the next.
			if (spell.impact > 0) steps.push({ at: (a.at + Math.floor(end / 30)) % loop, actor: 'me', spot: { id: spell.impact, height: spell.impactH, ...pop(end) } });
			// Her spells and shadow arrows through the camped prayer: half or less.
			hitMe(land % loop, r() < 0.25 ? 0 : int(r, 1, K.HIT_CAP));
			continue;
		}
		swings = 0;
		if (a.kind === 'choke') {
			steps.push({ at: a.at, actor: 'boss', seq: N.seq.castAlt });
			for (const d of N.choke.at) if (a.at + d < loop) steps.push({ at: a.at + d, actor: 'me', spot: { id: N.choke.cough, height: 160 } });
		} else if (a.kind === 'smash') {
			const s = shadows.find(x => x.burst === a.at + N.smash.burst);
			const id = `shadow${locs.length}`;
			locs.push({ id, loc: N.smash.loc, at: s.at, rotation: 0, hidden: true, fit: false });
			steps.push({ at: a.at, actor: 'boss', seq: N.seq.smash });
			steps.push({ at: a.at, show: [id] });
			if (s.burst < loop) {
				steps.push({ at: s.burst, hide: [id] });
				steps.push({ at: s.burst, mapAnim: { id: N.smash.impact, at: s.at, height: 0 } });
			}
		} else if (a.kind === 'prison') {
			steps.push({ at: a.at, actor: 'boss', seq: N.seq.castAlt });
			steps.push({ at: a.at, actor: 'boss', projectile: { id: N.prison.proj, to: 'me', ticks: Math.ceil(a.end / 30), delay: N.flight.delay, cycles: a.end, startHeight: N.prison.h[0], endHeight: N.prison.h[1], slope: N.flight.slope, progress: N.flight.progress } });
			const ids = [];
			for (let dx = -1; dx <= 1; dx++)
				for (let dy = -1; dy <= 1; dy++) {
					if (!dx && !dy) continue;
					const id = `prison${locs.length}`;
					ids.push(id);
					locs.push({ id, loc: N.prison.loc, at: [a.tile[0] + dx, a.tile[1] + dy], rotation: int(r, 0, 3), hidden: true, fit: false });
				}
			steps.push({ at: a.land, show: ids });
			if (a.land + N.prison.shatter < loop) steps.push({ at: a.land + N.prison.shatter, hide: ids });
			if (a.land + N.prison.hit < loop) hitMe(a.land + N.prison.hit, int(r, 10, K.HIT_CAP));
		} else if (a.kind === 'contain') {
			steps.push({ at: a.at, actor: 'boss', seq: N.seq.smash });
			const ids = [];
			for (const u of RING) {
				if (key(u) === key(a.tile)) continue;
				const id = `ring${locs.length}`;
				ids.push(id);
				locs.push({ id, loc: N.contain.loc, at: u, rotation: int(r, 0, 3), hidden: true, fit: false });
			}
			const form = a.at + N.contain.form;
			if (form < loop) steps.push({ at: form, show: ids });
			if (a.at + N.contain.clear < loop) steps.push({ at: a.at + N.contain.clear, hide: ids });
			if (cheb(a.tile, [Math.max(-1, Math.min(1, a.tile[0])), -1]) <= 1) hitMe(a.at + N.contain.hit, int(r, 10, K.HIT_CAP));
		} else if (a.kind === 'siphon') {
			const S = N.siphon;
			steps.push({ at: a.at, actor: 'boss', seq: N.seq.siphon, spot: { id: S.spot, height: 0 } });
			// Its tile: beside her, out of his way, on his side of her.
			const side = a.tile[0] >= 0 ? -1 : 1;
			const reaver = [side * int(r, 3, 4), int(r, -2, -1)];
			const id = `reaver${actors.length}`;
			actors.push({ id, npc: S.npc, at: reaver, hidden: true, fit: false, face: 'me' });
			steps.push({ at: a.at, show: [id] });
			steps.push({ at: a.at, actor: id, spot: { id: S.summon, height: 0 } });
			// He stops hitting her and shoots it: three shots, the last one killing it.
			const shots = [a.at + 1, a.at + 1 + p.speed, a.at + 1 + 2 * p.speed];
			const parts = [int(r, 40, 55), int(r, 40, 55)];
			parts.push(S.hp - parts[0] - parts[1]);
			steps.push({ at: shots[0], actor: 'me', face: id });
			shots.forEach((k, i) => K.attack(steps, r, { ...p, sweep: false }, k, loop, { foe: id, amount: parts[i] }));
			const dead = shots[2] + p.land;
			steps.push({ at: dead, actor: id, seq: S.death });
			steps.push({ at: dead + S.gone, hide: [id] });
			steps.push({ at: dead + 1, actor: 'me', face: 'boss' });
			for (let k = a.at - p.speed + 1; k <= dead; k++) skip.add(k);
			// Its rushes until it falls.
			for (let k = a.at + S.first; k < dead; k += S.every) {
				const end = Math.max(N.reaverFlight.min, N.reaverFlight.base + N.reaverFlight.perTile * cheb(reaver, a.tile));
				const land = k + Math.floor(end / 30);
				if (land >= dead) break;
				const F = N.reaverFlight;
				steps.push({ at: k, actor: id, seq: S.seq });
				steps.push({ at: k, actor: id, projectile: { id: S.rush, to: 'me', ticks: Math.ceil(end / 30), delay: F.delay, cycles: end, startHeight: F.startHeight, endHeight: F.endHeight, slope: F.slope, progress: F.progress } });
				steps.push({ at: land, actor: 'me', spot: { id: S.rushHit, height: 0, ...pop(end) }, by: id });
				hitMe(land, int(r, 0, 12), id);
			}
		}
	}
	// The phase's mage, awake below her threshold half the time, casting every 5 ticks.
	const mage = N.mages[phase];
	if (mage) {
		const awake = r() < 0.5;
		actors.push({ id: 'mage', npc: mage.npc, at: mage.at, fit: false, face: awake ? 'me' : 'boss' });
		if (awake) {
			const F = N.mageFlight;
			for (let k = int(r, 1, N.mageEvery); k < loop; k += N.mageEvery) {
				const end = Math.max(F.min, F.base + F.perTile * cheb(mage.at, tileAt(k)));
				const land = k + (mage.proj ? Math.floor((end + 14) / 30) : 2);
				if (land >= loop || hitTicks.has(land)) continue;
				steps.push({ at: k, actor: 'mage', seq: 1979 });
				if (mage.proj) steps.push({ at: k, actor: 'mage', projectile: { id: mage.proj, to: 'me', ticks: Math.ceil(end / 30), delay: F.delay, cycles: end, startHeight: F.startHeight, endHeight: mage.ice ? 0 : F.endHeight, slope: F.slope, progress: F.progress } });
				// Fumus / Glacies: the impact with the cast at the barrage's end; Umbra / Cruor: delay 60, 2 ticks on.
				steps.push({ at: mage.proj ? k + Math.floor(end / 30) : land, actor: 'me', spot: { id: mage.impact, height: mage.impactH ?? 0, ...(mage.proj ? pop(end) : {}) }, by: 'mage' });
				hitMe(land, r() < 0.3 ? 0 : int(r, 1, 12), 'mage');
			}
		}
	}
	const can = (k, u) => !melee || inReach(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can, skip })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const sp = acts.find(a => a.kind !== 'attack' && a.kind !== 'none');
	const open = zarosOpen ? 0 : sp ? Math.max(0, sp.at - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: phase === 'shadow' ? 'missiles' : 'magic', actors, locs, sceneStart: open };
}
