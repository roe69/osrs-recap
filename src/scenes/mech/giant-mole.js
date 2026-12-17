// The Giant Mole on the recap's boss cards: a stretch of her fight from one surfacing to the next dig, on the game's
// clock (sim giant-mole/data.ts, fight.ts, docs/bosses/giant-mole.md; numbers there are from 13 recorded kills).
//
// She comes up through a hole (3315, 573 on her middle) and stands until the player's first hit lands; her first
// swipe comes 2 ticks after it, then every 4 (3312, the hit that tick, max 21, nothing through Protect from Melee).
// A hit while she is under half health may send her under: the tick after it she digs (3314) with a 3 x 3 of mud
// clouds (571) round a hole (572) one tile from her middle, and four clods of mud (570) thrown to tiles up to 3 from
// her south-west tile (start 0-29 cycles, 10 more a tile). In the game she comes up 17+ tiles away and the player runs
// to her; the stage cannot move her, so each loop is one surfacing-to-dig stretch at her place: the dig ends the loop
// and the next loop opens on her coming up.
//
// Scene tiles, viewed from the south: x = map x - 1760, y = 5188 - map y (her south-west map tile (1759, 5189)); her
// 3 x 3 is x -1..1, y -3..-1, her south-west tile x -1, y -1.

const G = {
	speed: 4,
	seq: { swipe: 3312, down: 3314, up: 3315 },
	spot: { mud: 570, cloud: 571, hole: 572, up: 573 },
	max: 21,
	sw: [-1, -1],
	mid: [0, -2],
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

export function giantMoleFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	// She walks at her attacker until she is beside him (her fight's rule), so every fighter stands in her reach.
	const home = [int(r, -1, 1), 0];
	// His attacks from just after she comes up; the hit before the last tick or two sends her under.
	const mine = [];
	for (let t = int(r, 1, 2); t < 60; t += p.speed) mine.push(t);
	const digHit = mine[int(r, 5, 8)] + p.land;
	const D = digHit + 1;
	const loop = D + 3;
	const firstLand = mine[0] + p.land;
	steps.push({ at: 0, actor: 'boss', seq: G.seq.up });
	steps.push({ at: 0, mapAnim: { id: G.spot.up, at: G.mid, height: 0 } });
	for (let t = firstLand + 2; t < D; t += G.speed) {
		steps.push({ at: t, actor: 'boss', seq: G.seq.swipe });
		steps.push({ at: t, actor: 'me', hit: { amount: 0 } });
	}
	for (const t of mine) if (t + p.land <= digHit) K.attack(steps, r, p, t, loop);
	// The dig: the hole a tile off her middle (toward the viewer most often), the clouds round it, the clods thrown out.
	const sides = [[0, 1], [0, 1], [0, 1], [0, -1], [1, 0], [-1, 0]];
	const [sx, sy] = sides[int(r, 0, sides.length - 1)];
	const hole = [G.mid[0] + sx * 2, G.mid[1] + sy * 2];
	steps.push({ at: D, actor: 'boss', seq: G.seq.down });
	steps.push({ at: D, mapAnim: { id: G.spot.hole, at: hole, height: 0 } });
	for (let dx = -1; dx <= 1; dx++)
		for (let dy = -1; dy <= 1; dy++) if (dx || dy) steps.push({ at: D, mapAnim: { id: G.spot.cloud, at: [hole[0] + dx, hole[1] + dy], height: 0 } });
	for (let k = 0; k < 4; k++) {
		let u;
		do u = [G.sw[0] + int(r, -3, 3), G.sw[1] + int(r, -3, 3)];
		while (u[0] === G.mid[0] && u[1] === G.mid[1]);
		const start = int(r, 0, 29);
		const end = start + Math.max(1, 10 * (cheb(G.mid, u) - 1));
		steps.push({ at: D, projectile: { id: G.spot.mud, from: G.mid, to: u, ticks: Math.max(1, Math.ceil(end / 30)), delay: start, cycles: end, startHeight: 0, endHeight: 0, slope: int(r, 0, 13), progress: 0 } });
	}
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	// The card opens a few ticks before the dig, or on her coming up.
	const open = r() < 0.6 ? Math.max(0, D - int(r, 6, 9)) : 0;
	return { loop, start: home, overhead: 'melee', sceneStart: open };
}
