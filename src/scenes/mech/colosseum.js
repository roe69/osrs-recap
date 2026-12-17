// The Fortis Colosseum on the recap's boss cards (the stage's Minotaur): a random stage of a wave each showing, on the
// game's clock (sim colosseum/data.ts, monsters.ts, docs/bosses/colosseum.md; numbers there are from recordings).
//
// A wave starts with its monsters placed (S): the Fremennik warband with them, the archer on a tile of the square
// north of the floor's middle, the seer 2 east of it and the berserker 1 east and 1 north (322 of 322 waves), each in
// its spawn seq (10861). From S+2 they run (two tiles a tick) to a slot beside the player - berserker north (south when
// north is taken), archer west, seer east - and attack from it only: berserker S+3, seer S+4, archer S+5, then every 6
// (2716 of 2716), each hit landing a tick later: the berserker's swing (10856, 29 max, melee), the archer's arrow
// (10850, 9, 10 -> 30 cycles, 14 max), the seer's fire blast (10853, 130 -> 131, 12 max). The Minotaur crushes every 5
// ticks (10843, 74 max), the hit a tick on, read against Protect from Melee then. Players pray melee and drop the
// warband first (48-50 hitpoints each); a warbander's death seq (10858 / 10852 / 10855) leaves it there 3 ticks.
//
// Scene tiles: the Minotaur's 3 x 3 is x -1..1, y -3..-1; the player beside it on its front row, the map's north away
// from the viewer (the berserker takes the south slot, behind him).

import { attackTicks } from '../dodge.js';

const W = {
	minotaur: { seq: 10843, speed: 5, land: 1 },
	spawnSeq: 10861,
	walkAfter: 2,
	every: 6,
	land: 1,
	hp: [48, 50],
	gone: 3,
	band: {
		berserker: { npc: 12816, seq: 10856, death: 10858, first: 3, max: 29, style: 'melee', spawn: [1, 1], slot: [0, 1] },
		seer: {
			npc: 12815,
			seq: 10853,
			death: 10855,
			first: 4,
			max: 12,
			style: 'magic',
			spawn: [2, 0],
			slot: [1, 0],
			shot: { id: 130, impact: 131, impactH: 124, delay: 10, cycles: 30, startHeight: 172, endHeight: 124, slope: 16 },
		},
		archer: {
			npc: 12814,
			seq: 10850,
			death: 10852,
			first: 5,
			max: 14,
			style: 'missiles',
			spawn: [0, 0],
			slot: [-1, 0],
			shot: { id: 9, delay: 10, cycles: 30, startHeight: 163, endHeight: 146, slope: 15 },
		},
	},
	loop: 50,
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

export function colosseumFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const loop = W.loop;
	const home = [int(r, -1, 1), 0];
	const S = 1;
	// The archer's spawn tile two or three rows behind him on his left: the berserker then needs one run to its slot.
	const archerAt = [home[0] - 1, home[1] + 2 + int(r, 0, 1)];
	const actors = [];
	const order = K.shuffled(['berserker', 'seer', 'archer'], r);
	const band = {};
	for (const role of order) {
		const b = W.band[role];
		const from = add(archerAt, [b.spawn[0], -b.spawn[1]]);
		const to = add(home, b.slot);
		band[role] = { ...b, id: role, from, to, hp: int(r, W.hp[0], W.hp[1]) };
		actors.push({ id: role, npc: b.npc, at: from, hidden: true, fit: false, face: 'me' });
	}
	steps.push({ at: S, show: order });
	for (const role of order) {
		const b = band[role];
		steps.push({ at: S, actor: role, seq: W.spawnSeq });
		if (b.from[0] !== b.to[0] || b.from[1] !== b.to[1])
			steps.push({ at: S + W.walkAfter, actor: role, move: { to: b.to, run: true, click: false } });
	}
	// He kills them in turn from where he stands, two or three hits each, then turns on the Minotaur.
	const ticks = attackTicks({ path: Array(loop).fill(home), moves: [], speed: p.speed, start: S + 4 + int(r, 0, 1) });
	let k = 0;
	for (const role of order) {
		const b = band[role];
		let left = b.hp;
		while (left > 0 && k < ticks.length) {
			const t = ticks[k++];
			const amount = left <= 35 ? left : int(r, 14, Math.min(30, K.HIT_CAP));
			K.attack(steps, r, p, t, loop, { foe: role, amount });
			left -= amount;
			if (left <= 0) b.dies = t + p.land;
		}
		if (b.dies === undefined || b.dies + W.gone >= loop) b.dies = Infinity;
	}
	for (; k < ticks.length; k++) K.attack(steps, r, p, ticks[k], loop);
	for (const role of order) {
		const b = band[role];
		for (let t = S + b.first; t + W.land < b.dies && t + W.land < loop; t += W.every) {
			steps.push({ at: t, actor: role, seq: b.seq });
			if (b.shot)
				steps.push({
					at: t,
					actor: role,
					projectile: {
						id: b.shot.id,
						to: 'me',
						ticks: W.land,
						delay: b.shot.delay,
						cycles: b.shot.cycles,
						startHeight: b.shot.startHeight,
						endHeight: b.shot.endHeight,
						slope: b.shot.slope,
					},
				});
			const amount = b.style === 'melee' ? 0 : r() < 0.3 ? 0 : int(r, 1, b.max);
			if (b.shot?.impact && amount) steps.push({ at: t + W.land, actor: 'me', spot: { id: b.shot.impact, height: b.shot.impactH } });
			steps.push({ at: t + W.land, actor: 'me', by: role, hit: { amount } });
		}
		if (Number.isFinite(b.dies)) {
			steps.push({ at: b.dies, actor: role, seq: b.death });
			steps.push({ at: b.dies + W.gone, hide: [role] });
		} else steps.push({ at: loop - 1, hide: [role] });
	}
	// The Minotaur's crush every 5 ticks, read against his melee prayer a tick on.
	for (let t = int(r, 2, 6); t + W.minotaur.land < loop; t += W.minotaur.speed) {
		steps.push({ at: t, actor: 'boss', seq: W.minotaur.seq });
		steps.push({ at: t + W.minotaur.land, actor: 'me', hit: { amount: 0 } });
	}
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	// Opens at the wave's start or with the warband part cleared.
	return { loop, start: home, overhead: 'melee', actors, sceneStart: r() < 0.5 ? 0 : int(r, 6, 16) };
}
