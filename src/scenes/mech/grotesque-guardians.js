// The Grotesque Guardians on the recap's boss cards: Dusk's last phase (his 6 x 6 form, the one on the stage) at a
// random stretch each showing, on the game's clock (sim grotesque-guardians/data.ts, fight.ts,
// docs/bosses/grotesque-guardians.md; numbers there are from 46 recorded kills).
//
// He attacks every 6 ticks and takes only melee. In reach he switches between a slash (7800, max 26) and ranged (7801:
// two orbs 1444 leaving at cycles 30 and 60, ending 40 cycles on in reach, heights 50 -> 31; the first a fixed 13, 6
// through Protect from Missiles, the second 0..13), 1 in 6 an attack and 1 in 3 while the player prays against his
// style; the player's prayer follows a tick after. His prison (7799 on an attack slot): 3 ticks on the player is pulled
// (1157, an exact move of 59 cycles) to a cell at least 3 tiles out from him and held 2 ticks; the 5 x 5 ring burns
// (1434 on 15 tiles, one side tile left open) 2 ticks after the pull and the 3 x 3 cell 6 after (0..65 to a player
// still in it); the player walks out through the gap. His next attack comes 15 ticks after the pull.
//
// Scene tiles, viewed from the north: x = 1696 - map x, y = map y - 4581 (his south-west map tile (1694, 4575)); his
// 6 x 6 is about x -3..2, y -6..-1. The prison cell's middle at x 5, y -2 is map (1691, 4579).

const D = {
	speed: 6,
	seq: { melee: 7800, ranged: 7801, prison: 7799 },
	orb: { id: 1444, flights: [[30, 70], [60, 100]], startHeight: 50, endHeight: 31, slope: 16, progress: 64, first: 13, prayed: 6 },
	melee: { max: 26, prayed: 5 },
	prison: { pull: 3, spot: 1157, exact: 59, ring: 2, burn: 6, fire: 1434, next: 15, max: 65 },
	cell: [5, -2],
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

export function grotesqueGuardiansFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = 48;
	// The stage: a stretch of his style switching, or one with his prison (he fights from Dusk's side nearest it).
	const prison = r() < 0.6;
	const home = [prison ? 2 : int(r, -2, 2), melee ? 0 : 1];
	const turns = [];
	for (let t = int(r, 0, 5); t < loop; t += D.speed) turns.push(t);
	let busy = () => false;
	const pullAt = prison ? turns[int(r, 0, 1)] + D.prison.pull : -1;
	if (prison) {
		const P = pullAt;
		const [cx, cy] = D.cell;
		const gap = [cx, cy + 2];
		steps.push({ at: turns.find(t => t + D.prison.pull === P), actor: 'boss', seq: D.seq.prison });
		steps.push({ at: P, actor: 'me', move: { to: D.cell, click: false, exact: D.prison.exact } });
		steps.push({ at: P, actor: 'me', spot: { id: D.prison.spot, height: 0 } });
		for (let x = cx - 2; x <= cx + 2; x++)
			for (let y = cy - 2; y <= cy + 2; y++) {
				const ring = Math.max(Math.abs(x - cx), Math.abs(y - cy)) === 2;
				if (ring && !(x === gap[0] && y === gap[1])) steps.push({ at: P + D.prison.ring, mapAnim: { id: D.prison.fire, at: [x, y], height: 0 } });
				if (!ring) steps.push({ at: P + D.prison.burn, mapAnim: { id: D.prison.fire, at: [x, y], height: 0 } });
			}
		// Held 2 ticks, then out through the gap (a run), and back to his place by Dusk.
		steps.push({ at: P + 3, actor: 'me', move: { to: [gap[0], gap[1] + 1], click: true, run: true } });
		steps.push({ at: P + 6, actor: 'me', move: { to: home, click: true, run: true } });
		busy = t => t >= P - 1 && t <= P + 10;
		// His next attack 15 after the pull: the turns in between drop out.
		for (let i = turns.length - 1; i >= 0; i--) if (turns[i] > P - D.prison.pull && turns[i] < P + D.prison.next) turns.splice(i, 1);
		if (P + D.prison.next < loop && !turns.includes(P + D.prison.next)) turns.push(P + D.prison.next);
		turns.sort((a, b) => a - b);
	}
	// His style: sticky, a switch 1 in 6 (1 in 3 while prayed against); out of reach (the prison walk) ranged.
	let style = r() < 0.5 ? 'melee' : 'ranged';
	let pray = style;
	const opening = style;
	for (const t of turns) {
		if (t === pullAt - D.prison.pull) continue;
		if (r() < (pray === style ? 1 / 3 : 1 / 6)) style = style === 'melee' ? 'ranged' : 'melee';
		const s = busy(t) || !melee ? 'ranged' : style;
		const prayed = s === pray;
		if (s === 'melee') {
			steps.push({ at: t, actor: 'boss', seq: D.seq.melee });
			steps.push({ at: t, actor: 'me', hit: { amount: prayed ? int(r, 0, D.melee.prayed) : int(r, 0, D.melee.max) } });
		} else {
			const b = D.orb;
			steps.push({ at: t, actor: 'boss', seq: D.seq.ranged });
			const first = prayed ? b.prayed : b.first;
			b.flights.forEach(([delay, cycles], i) => {
				steps.push({ at: t, actor: 'boss', projectile: { id: b.id, to: 'me', ticks: Math.ceil(cycles / 30), delay, cycles, startHeight: b.startHeight, endHeight: b.endHeight, slope: b.slope, progress: b.progress } });
				if (t + Math.floor(cycles / 30) < loop) steps.push({ at: t + Math.floor(cycles / 30), actor: 'me', hit: { amount: i ? int(r, 0, first) : first } });
			});
		}
		// He sees the style and prays against it a tick later.
		if (s !== pray && t + 1 < loop) {
			steps.push({ at: t + 1, actor: 'me', overhead: s === 'melee' ? 'melee' : 'missiles' });
			pray = s;
		}
	}
	// Only melee hurts him (his stone armour takes every ranged or magic hit for nothing).
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) if (!busy(t)) K.attack(steps, r, p, t, loop, melee ? {} : { amount: 0 });
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const open = prison ? Math.max(0, pullAt - D.prison.pull - int(r, 1, 3)) : int(r, 0, 10);
	return { loop, start: home, overhead: opening === 'melee' ? 'melee' : 'missiles', sceneStart: open };
}
