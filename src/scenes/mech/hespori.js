// Hespori on the recap's boss cards: a random stage of the fight each showing, on the game's clock (sim hespori/data.ts,
// fight.ts, docs/bosses/hespori.md; numbers there are from 15 recorded kills).
//
// It never moves and attacks every 6 ticks, ranged or magic on a coin flip: ranged 8224 with two spores 1639 (cycles
// 30 -> 60 and 55 -> 85, heights 98 -> 58), both hits 2 ticks on, max 8 (2 through Protect from Missiles); magic 8223
// with the wave 1640 (90 -> 120, heights 340 -> 158), its impact 1641 and the hit 4 ticks on, max 14 (3 through
// Protect from Magic). The four flowers in the room's corners open (8229, npc 8584) on the hit that takes it under 66%
// and 33%; while any is open Hespori is immune (the player's hits on it block). A flower dies to any hit, closes (8228)
// a tick later and is the closed flower (8585) 3 ticks after the hit. Past about +55 ticks it may entangle him: 8223
// and the vines 1642 landing 4 ticks on with 1643 on him; he is rooted and breaks free on his sixth click (a step).
//
// Scene tiles, viewed from the south: x = map x - 1247, y = 10085 - map y (its 3 x 3 patch at (1246, 10086) is x
// -1..1, y -3..-1); the flowers stand at x -4 / 4, y 2 / -6.

const H = {
	speed: 6,
	seq: { ranged: 8224, magic: 8223 },
	spore: { id: 1639, flights: [[30, 60], [55, 85]], startHeight: 98, endHeight: 58, slope: 8, progress: 64, land: 2, max: 8, prayed: 2 },
	wave: { id: 1640, impact: 1641, delay: 90, cycles: 120, startHeight: 340, endHeight: 158, slope: 8, progress: 64, land: 4, max: 14, prayed: 3 },
	vines: { id: 1642, spot: 1643, land: 4 },
	flower: { open: 8584, closed: 8585, openSeq: 8229, closeSeq: 8228, closedAfter: 3 },
	flowers: [
		[-4, 2],
		[4, 2],
		[-4, -6],
		[4, -6],
	],
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

export function hesporiFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = 42;
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -2, 2), int(r, 1, 2)];
	// The stage: its flowers just opened (a range or magic fighter picks them off; the melee presets carry a blowpipe
	// for them, a switch the card does not play), a late fight where it entangles him, or plain trading.
	const roll = r();
	const stage = !melee && roll < 0.45 ? 'flowers' : roll < 0.75 ? 'entangle' : 'plain';
	const actors = [];
	H.flowers.forEach((at, i) => {
		actors.push({ id: `shut${i}`, npc: H.flower.closed, at, fit: false });
		actors.push({ id: `open${i}`, npc: H.flower.open, at, fit: false, hidden: true });
	});
	const mine = [];
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) mine.push(t);
	const busy = new Map();
	let immune = () => false;
	let rooted = () => false;
	let entangleAt = -1;
	if (stage === 'flowers') {
		// The crossing hit lands on an early attack of his; the flowers open on its tick, then he takes one an attack.
		const cross = mine[int(r, 0, 1)];
		const opens = cross + p.land;
		for (let i = 0; i < 4; i++) {
			steps.push({ at: opens, hide: [`shut${i}`], show: [`open${i}`] });
			steps.push({ at: opens, actor: `open${i}`, seq: H.flower.openSeq });
		}
		const order = K.shuffled([0, 1, 2, 3], r);
		const shots = mine.filter(t => t > opens).slice(0, 4);
		let last = opens;
		shots.forEach((t, j) => {
			const n = order[j];
			busy.set(t, { foe: `open${n}`, amount: 10 });
			const hit = t + p.land;
			steps.push({ at: hit + 1, actor: `open${n}`, seq: H.flower.closeSeq });
			steps.push({ at: hit + H.flower.closedAfter, hide: [`open${n}`], show: [`shut${n}`] });
			last = Math.max(last, hit);
		});
		immune = t => t > opens && t <= last;
	}
	// Its turns: ranged or magic (the last style again a little over half the time), or the entangle late on.
	const turns = [];
	for (let t = int(r, 0, 5); t < loop; t += H.speed) turns.push(t);
	if (stage === 'entangle') {
		entangleAt = turns[int(r, 0, 1)];
		const on = entangleAt + H.vines.land;
		// Rooted from the landing: no attacks of his until the sixth click, one a tick, frees him with a step.
		const free = on + 6;
		const side = [home[0] + (home[0] <= 0 ? 1 : -1), home[1]];
		steps.push({ at: free, actor: 'me', move: { to: side, click: true } });
		steps.push({ at: free + 2, actor: 'me', move: { to: home, click: true } });
		rooted = t => t >= on - 1 && t <= free + 3;
	}
	let style = r() < 0.5 ? 'ranged' : 'magic';
	let pray = style;
	const opening = pray;
	for (const t of turns) {
		if (t === entangleAt) {
			steps.push({ at: t, actor: 'boss', seq: H.seq.magic });
			steps.push({
				at: t,
				actor: 'boss',
				projectile: { id: H.vines.id, to: 'me', ticks: H.wave.land, delay: H.wave.delay, cycles: H.wave.cycles, startHeight: H.wave.startHeight, endHeight: H.wave.endHeight, slope: H.wave.slope, progress: H.wave.progress },
			});
			steps.push({ at: t + H.vines.land, actor: 'me', spot: { id: H.vines.spot, height: 0 } });
			continue;
		}
		if (r() >= 0.52) style = style === 'ranged' ? 'magic' : 'ranged';
		// He follows its style with his prayer, a tick or two after he sees the attack.
		if (style !== pray) {
			steps.push({ at: t + (style === 'ranged' ? 1 : int(r, 1, 2)), actor: 'me', overhead: style === 'ranged' ? 'missiles' : 'magic' });
		}
		const prayed = style === pray;
		pray = style;
		if (style === 'ranged') {
			const s = H.spore;
			steps.push({ at: t, actor: 'boss', seq: H.seq.ranged });
			for (const [delay, cycles] of s.flights)
				steps.push({ at: t, actor: 'boss', projectile: { id: s.id, to: 'me', ticks: Math.ceil(cycles / 30), delay, cycles, startHeight: s.startHeight, endHeight: s.endHeight, slope: s.slope, progress: s.progress } });
			if (t + s.land < loop) for (let k = 0; k < 2; k++) steps.push({ at: t + s.land, actor: 'me', hit: { amount: int(r, 0, prayed ? s.prayed : s.max) } });
			continue;
		}
		const w = H.wave;
		steps.push({ at: t, actor: 'boss', seq: H.seq.magic });
		steps.push({ at: t, actor: 'boss', projectile: { id: w.id, to: 'me', ticks: w.land, delay: w.delay, cycles: w.cycles, startHeight: w.startHeight, endHeight: w.endHeight, slope: w.slope, progress: w.progress } });
		if (t + w.land < loop) {
			steps.push({ at: t + w.land, actor: 'me', spot: { id: w.impact, height: 0 } });
			steps.push({ at: t + w.land, actor: 'me', hit: { amount: int(r, 0, prayed ? w.prayed : w.max) } });
		}
	}
	for (const t of mine) {
		if (rooted(t)) continue;
		const b = busy.get(t);
		if (b) K.attack(steps, r, p, t, loop, b);
		// Immune while a flower is open: his hits on it block.
		else K.attack(steps, r, p, t, loop, immune(t + p.land) ? { amount: 0 } : {});
	}
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const lead = stage === 'flowers' ? steps.find(s => s.show?.includes('open0'))?.at : stage === 'entangle' ? entangleAt : -1;
	const open = lead >= 0 ? Math.max(0, lead - int(r, 1, 3)) : int(r, 0, 10);
	return { loop, start: home, overhead: opening === 'ranged' ? 'missiles' : 'magic', actors, sceneStart: open };
}
