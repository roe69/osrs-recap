// The Kraken on the recap's boss cards: a random stage of the fight each showing, on the game's clock (sim
// kraken/data.ts, fight.ts, docs/bosses/kraken.md; numbers there are from the recorded kill).
//
// The Kraken (494, 4 x 4) and its four Enormous Tentacles (5535, 2 x 2, risen from their whirlpools 5534) attack every
// 4 ticks at anyone in the room, typeless: no prayer blocks them. The Kraken casts 3992 with Fire Wave's projectile
// 156, the tentacles 3618 with Water Wave's 162; both leave at cycle 41 and end 41 + 5 + 5 a tile of edge distance,
// heights 163 -> 146, slope 15, progress 11. A hit splats on the attack tick itself (before the bolt lands); a miss
// sends the splash 85 at the flight's end and its 0 lands floor(end / 30) ticks on. The Kraken max 28, a tentacle 2.
// A tentacle dies on 3620 and is gone 2 ticks later. Melee cannot reach either over the water.
//
// Scene tiles, viewed from the south (the bridge): x = map x - SW x - 2, y = SW y - 1 - map y for the Kraken's
// south-west tile SW; its 4 x 4 is x -2..1, y -4..-1. The tentacles stand at the recorded offsets from it (-3 / +6
// across, 0 / +4 up): x -5 and 4, rows -1 and -5 (their 2 x 2 one row further back); the player on the walkway in front.

const K_ = {
	speed: 4,
	kraken: { seq: 3992, proj: 156, max: 28, first: 3 },
	tentacle: { npc: 5535, seq: 3618, proj: 162, death: 3620, gone: 2, max: 2, hp: 120 },
	shot: { delay: 41, base: 46, perTile: 5, startHeight: 163, endHeight: 146, slope: 15, progress: 11 },
	splash: 85,
	spots: [
		[-5, -1],
		[4, -1],
		[-5, -5],
		[4, -5],
	],
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
// Edge distance from a footprint (x0..x1, y0..y1) to a tile.
const edge = ([x, y], x0, x1, y0, y1) => Math.max(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1));

export function krakenFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = 40;
	// The walkway in front of the pool (the water starts a row nearer her).
	const home = [int(r, -2, 2), 4];
	// The stage: all four tentacles up, or the player clearing one or two of them before going back to the Kraken.
	const kills = r() < 0.55 ? int(r, 1, 2) : 0;
	const actors = K_.spots.map((at, i) => ({ id: `tent${i}`, npc: K_.tentacle.npc, at, fit: false, face: 'me' }));
	const order = K.shuffled([0, 1, 2, 3], r).slice(0, kills);
	const dead = new Map();

	// The player: two hits on each tentacle he clears (it has 120 hitpoints; a magic hit there is a big one), then
	// the Kraken. Melee cannot reach over the water, so a melee fighter only waits.
	const ticks = [];
	if (!melee) for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) ticks.push(t);
	let i = 0;
	for (const n of order) {
		const two = ticks.slice(i, i + 2);
		if (two.length < 2 || two[1] + p.land + K_.tentacle.gone >= loop - 1) break;
		two.forEach((t, j) => K.attack(steps, r, p, t, loop, { foe: `tent${n}`, amount: j ? K_.tentacle.hp - 60 : 60 }));
		dead.set(n, two[1] + p.land);
		i += 2;
	}
	for (const t of ticks.slice(i)) K.attack(steps, r, p, t, loop);

	// Their bolts: each on its own clock, every 4 ticks; a hit splats as it is cast, a miss splashes as it lands.
	const cast = (who, seq, proj, max, d, t) => {
		const end = K_.shot.base + K_.shot.perTile * d;
		steps.push({ at: t, actor: who, seq });
		steps.push({
			at: t,
			actor: who,
			projectile: { id: proj, to: 'me', ticks: Math.ceil(end / 30), delay: K_.shot.delay, cycles: end, startHeight: K_.shot.startHeight, endHeight: K_.shot.endHeight, slope: K_.shot.slope, progress: K_.shot.progress },
		});
		const by = who === 'boss' ? {} : { by: who };
		if (r() < 0.6) steps.push({ at: t, actor: 'me', hit: { amount: int(r, 1, max) }, ...by });
		else {
			// The splash goes out with the cast, delayed to the flight's end (kraken.md); a late one lands early in the
			// next loop.
			const at = (t + Math.floor(end / 30)) % loop;
			steps.push({ at, actor: 'me', spot: { id: K_.splash, height: 124, ...(end % 30 ? { delay: end % 30 } : {}) }, ...by });
			steps.push({ at, actor: 'me', hit: { amount: 0 }, ...by });
		}
	};
	const kd = edge(home, -2, 1, -4, -1);
	for (let t = int(r, 0, 3); t < loop; t += K_.speed) cast('boss', K_.kraken.seq, K_.kraken.proj, K_.kraken.max, kd, t);
	actors.forEach((a, n) => {
		const [x, y] = a.at;
		const d = edge(home, x, x + 1, y - 1, y);
		const end = dead.has(n) ? dead.get(n) : loop;
		for (let t = int(r, 0, 3); t < end; t += K_.speed) cast(a.id, K_.tentacle.seq, K_.tentacle.proj, K_.tentacle.max, d, t);
		if (dead.has(n)) {
			steps.push({ at: dead.get(n), actor: a.id, seq: K_.tentacle.death });
			steps.push({ at: dead.get(n) + K_.tentacle.gone, hide: [a.id] });
			// It is back as the loop starts over (the stage before it went under).
			steps.push({ at: 0, show: [a.id] });
		}
	});
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const first = steps.find(s => s.seq === K_.tentacle.death)?.at ?? -1;
	const open = first >= 0 ? Math.max(0, first - int(r, 5, 8)) : 0;
	return { loop, start: home, overhead: null, actors, sceneStart: open };
}
