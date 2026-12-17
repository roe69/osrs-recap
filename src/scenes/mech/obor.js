// Obor on the recap's boss cards: a random stretch of his fight each showing, on the game's clock (sim obor/data.ts,
// fight.ts, docs/bosses/obor.md; numbers there are from a 6-kill recording).
//
// He attacks every 6 ticks. Beside the player he swings (4666, 20 cycles in, the splat a tick later) two times in
// three under Protect from Missiles (the recording's prayer), else stamps; away from the player he always stamps. The
// swing knocks the player down 9 times in 16 (the player's 7210 with 98 over him, 160 up, on the splat tick; he does
// nothing more until 2 ticks after it). The stamp (7183): 140 under his leading foot (40 cycles in), a tick later a
// line of falling rocks (60, 96 up) on every tile from that foot to the player's tile, 6 cycles later a tile, the
// player's 7212 under it; the splat 2 ticks after the stamp, half off under Protect from Missiles.
//
// Scene tiles: his 2 x 2 is drawn on x 0, y -2..-1 (an even footprint is snapped half a tile); the pit (map x
// 3084..3099, y 9797..9804, viewed from the north where the player climbs in) reaches 6 tiles either side of him and
// 3 rows in front.

import { attackTicks } from '../dodge.js';

const O = {
	speed: 6,
	seq: { melee: 4666, stamp: 7183 },
	player: { rockfall: 7212, knockdown: 7210 },
	spot: { stamp: 140, rockfall: 60, knockdown: 98 },
	stampDelay: 40,
	rockH: 96,
	rockStep: 6,
	knockH: 160,
	knockDelay: 20,
	rangedShare: 1 / 3,
	knockShare: 9 / 16,
	max: { melee: 22, stamp: 13 },
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const inMelee = ([x, y]) => (y === 0 && x === 0) || (y >= -2 && y <= -1 && Math.abs(x) === 1);
// The tiles a line of rocks falls on from `a` to `b` (the first left out): one a step along the major axis, the
// minor one by truncating division (fight data rockfall line).
const line = (a, b) => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const n = Math.max(Math.abs(dx), Math.abs(dy));
	const out = [];
	for (let i = 1; i <= n; i++) out.push([a[0] + Math.trunc((dx * i) / n), a[1] + Math.trunc((dy * i) / n)]);
	return out;
};

export function oborFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [0, 0] : [int(r, -4, 4), int(r, 2, 3)];
	const n = 5;
	const first = int(r, 1, 3);
	const loop = n * O.speed;
	// His turns as the game draws them beside the player; a melee loop gets one stamp and one knockdown at least.
	let kinds;
	do kinds = Array.from({ length: n }, () => (!melee || r() < O.rangedShare ? 'stamp' : 'melee'));
	while (melee && (!kinds.includes('stamp') || !kinds.includes('melee')));
	const knock = kinds.map(k => k === 'melee' && r() < O.knockShare);
	if (melee && !knock.some(Boolean)) knock[kinds.indexOf('melee')] = true;
	const stunned = new Set();
	// His leading foot: the front tile of his footprint for a player in front, the side one for a player beside it.
	const foot = home[1] >= 0 ? [0, -1] : [0, home[1]];
	kinds.forEach((k, i) => {
		const at = first + i * O.speed;
		if (k === 'melee') {
			steps.push({ at, actor: 'boss', seq: O.seq.melee });
			const land = at + 1;
			if (land >= loop) return;
			steps.push({ at: land, actor: 'me', hit: { amount: int(r, 2, O.max.melee) } });
			if (knock[i]) {
				steps.push({ at: land, actor: 'me', seq: O.player.knockdown, spot: { id: O.spot.knockdown, height: O.knockH } });
				for (let t = land; t <= land + 2; t++) stunned.add(t);
			}
			return;
		}
		steps.push({ at, actor: 'boss', seq: O.seq.stamp });
		steps.push({ at, mapAnim: { id: O.spot.stamp, at: foot, height: 0, delay: O.stampDelay } });
		const rocks = line(foot, home);
		if (at + 1 < loop) {
			rocks.forEach((u, j) => steps.push({ at: at + 1, mapAnim: { id: O.spot.rockfall, at: u, height: O.rockH, delay: O.rockStep * (j + 1) } }));
			steps.push({ at: at + 1, actor: 'me', seq: O.player.rockfall });
			for (let t = at + 1; t <= at + 2; t++) stunned.add(t);
		}
		if (at + 2 < loop) steps.push({ at: at + 2, actor: 'me', hit: { amount: int(r, 0, O.max.stamp) } });
	});
	const path = Array.from({ length: loop }, () => home);
	for (const a of attackTicks({ path, moves: [], speed: p.speed, start: int(r, 0, 2), skip: stunned })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const lead = kinds.findIndex((k, i) => k === 'stamp' || knock[i]);
	return { loop, start: home, overhead: 'missiles', actors: [], sceneStart: Math.max(0, first + lead * O.speed - int(r, 1, 2)) };
}
