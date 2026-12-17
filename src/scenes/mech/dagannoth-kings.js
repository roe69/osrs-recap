// The Dagannoth Kings on the recap's boss cards (any of the three on stage, the other two in their lair beside it): a
// random stage of the fight each showing, on the game's clock (sim dagannoth-kings/data.ts, fight.ts,
// docs/bosses/dagannoth-kings.md; numbers there are from recordings).
//
// Each king attacks every 4 ticks on its own beat: Rex his melee (2853, landing on its tick, up to 26), Prime his water
// wave (2854, 162 leaving on cycle 10, ending on 46 + 5 per tile from his south-west tile, heights 220 -> 100, slope
// 20, progress 50; 477 on the player when the roll hits, the splash 85 when it misses; up to 50) and Supreme his spine
// (2855, 475, the same flight at heights 210 -> 100, slope 40; 85 on a miss; up to 30), each hit on the tick its end
// cycle falls in. Every attack is read against the prayer up on its own tick, so the player flicks to each king's
// style as it swings, now and then a tick late (that hit lands). Rex fights beside him; the spinolyps in the water
// round the island are not on this stage.

const KINGS = {
	'npc:2267': { seq: 2853, style: 'melee', max: 26 },
	'npc:2266': { seq: 2854, style: 'magic', max: 50, proj: 162, sh: 220, eh: 100, slope: 20, hit: 477 },
	'npc:2265': { seq: 2855, style: 'missiles', max: 30, proj: 475, sh: 210, eh: 100, slope: 40 },
};
const DK = { speed: 4, flight: { delay: 10, base: 46, perTile: 5, progress: 50 }, splash: 85, impactH: 124 };
const LOOP = 40;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

export function dagannothKingsFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const half = K.meleeHalf(slot);
	// Rex walks to whoever is out of his reach; Prime and Supreme are fought from a few tiles off.
	const home = o.style === 'melee' || slot === 'npc:2267' ? [int(r, -half, half), 0] : [-3, 2];
	const set = K.placeGuards(slot, home);
	const kings = [
		// The stage king: his 3 x 3 on rows -3..-1, his south-west tile one column left of the middle.
		{ id: 'boss', slot, sw: [-1, -3] },
		...set.guards.map(g => ({ id: g.id, slot: `npc:${g.npc}`, sw: [g.at[0] - 1, g.at[1] - 1], at: g.at, npc: g.npc })),
	];
	// Each on its own beat (never two on one tick, so every attack can be flicked).
	const beats = K.shuffled([0, 1, 2, 3], r);
	const attacks = [];
	kings.forEach((k, i) => {
		for (let t = beats[i]; t < LOOP; t += DK.speed) attacks.push({ t, k });
	});
	attacks.sort((a, b) => a.t - b.t);
	const prayers = [];
	// One splat a tick on him: a second hit landing on a tick shares the first one's splat.
	const splat = new Map();
	const hit = (at, amount, by) => {
		const s = splat.get(at);
		if (s) {
			s.hit.amount += amount;
			// The stage king's hit takes the shared splat (a guard's shot never claims it then).
			if (by === 'boss') delete s.by;
		} else {
			const step = { at, actor: 'me', hit: { amount }, ...(by === 'boss' ? {} : { by }) };
			splat.set(at, step);
			steps.push(step);
		}
	};
	// His flicks: each king's style up on its attack tick, now and then a tick late (none then). The loop opens on the
	// prayer it ends on, so whether an attack is prayed is read off that, round the wrap.
	for (const { t, k } of attacks) if (r() >= 0.15) prayers.push({ at: t, overhead: KINGS[k.slot].style });
	const opening = prayers.length ? prayers[prayers.length - 1].overhead : KINGS[slot].style;
	let up = opening;
	for (const { t, k } of attacks) {
		const row = KINGS[k.slot];
		up = prayers.find(s => s.at === t)?.overhead ?? up;
		steps.push({ at: t, actor: k.id, seq: row.seq });
		const roll = r() < 0.75;
		const amount = up !== row.style && roll ? int(r, 1, row.max) : 0;
		if (row.style === 'melee') {
			hit(t, amount, k.id);
			continue;
		}
		const cycles = DK.flight.base + DK.flight.perTile * cheb(k.sw, home);
		const land = (t + Math.floor(cycles / 30)) % LOOP;
		steps.push({
			at: t,
			actor: k.id,
			projectile: { id: row.proj, to: 'me', ticks: Math.ceil(cycles / 30), delay: DK.flight.delay, cycles, startHeight: row.sh, endHeight: row.eh, slope: row.slope, progress: DK.flight.progress },
		});
		// The impact / splash goes out with the shot, delayed to its end cycle (it pops as the shot arrives).
		const pop = cycles % 30;
		if (!roll || row.hit) steps.push({ at: land, actor: 'me', spot: { id: roll ? row.hit : DK.splash, height: roll ? 0 : DK.impactH, ...(pop ? { delay: pop } : {}) }, ...(k.id === 'boss' ? {} : { by: k.id }) });
		hit(land, amount, k.id);
	}
	for (const s of prayers) steps.push({ at: s.at, actor: 'me', overhead: s.overhead });
	// He stands still and flicks; his own attacks on the stage king.
	for (let t = int(r, 0, p.speed - 1); t < LOOP; t += p.speed) K.attack(steps, r, p, t, LOOP);
	const actors = set.guards.map(g => ({ id: g.id, npc: g.npc, at: g.at, face: 'me', fit: false }));
	return { loop: LOOP, start: home, overhead: opening, actors };
}
