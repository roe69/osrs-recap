// Ocellus (The Fractured Archive) on the recap's boss cards: a random stage of his first phase each showing, the
// form the stage stands (sim ocellus/data.ts, phase1.ts, docs/bosses/ocellus.md; numbers there are from recordings).
// His later phases are another npc (the voids, soul fragments and rifts are his third form's), so they are not here.
//
// Volleys every 5 ticks: a magic (14806, 4228 on him, 4229) or ranged (4231, 4232) shot at the player from his middle
// tile, 30 -> 95 cycles (125 from 5+ tiles out), landing 3 (or 4) ticks on, read against the protection prayer then;
// a style mostly kept (209 of 272), the last of a run on 14807. A corner set: seven charges (14809) 2 ticks apart, each
// a crack line of 8 tiles from his footprint into the room (4260 on him at each charge + 5) (the far tile's start graphic 60 cycles on, the rest 61,
// 62 ... inward, the end graphics at charge + 5); a player on the line at the end of charge + 4 blocks it (3-5),
// else it heals him 8. The explosion (14811, 4261 on him) at the first charge + 18: the floor 1-2 tiles round his
// footprint (4262-4265, ring 2 two cycles late) a tick on, 25-35 on whoever stood within 2 at the end of its tick;
// volleys follow at + 3, + 8, + 13 and the empty slot (14807) at + 18. A middle set: four charges 8 ticks apart, two
// 6-tile diagonal lines each (A at once, decided + 3; B 60 cycles on, decided + 5), each set the last turned 90
// degrees clockwise, 4260 on him at + 4, the explosion at + 6; 4 after the last explosion the expend (14810): one
// orb (4235, 4307 on the player) per 16 of his meter (8 a line nobody blocked), 17-19 each, prayer no help; volleys
// at expend + 7, + 12. Melee players stand on the lines to block them and step 3+ tiles out for each explosion.
//
// Scene tiles, viewed from the south as the room is entered: the stage stands him on his P1 spawn (SW 4126,5669, the
// cross's south arm), so x = map x - 4127, y = 5668 - map y; his 3 x 3 is x -1..1, y -3..-1, his middle tile (0, -2).
// Both sets play there (the game walks him to a corner or teleports him to the middle; a boss card never moves him),
// so a line tile past the room's floor (the disc x 4114-4140, y 5660-5686) is left out. Graphics are picked as on
// the map (the stage turns them with the slot).

import { attackTicks, dodgePath } from '../dodge.js';

const O = {
	seq: { volley: 14806, volleyLast: 14807, charge: 14809, expend: 14810, explode: 14811 },
	volley: {
		magic: { launch: 4228, proj: 4229 },
		ranged: { launch: 4231, proj: 4232 },
		delay: 30,
		near: 95,
		far: 125,
		reach: 4,
		slope: 40,
		startHeight: 578,
		endHeight: 124,
		progress: 0,
		firstMagic: 26 / 30,
		keep: 209 / 272,
		max: 24,
	},
	gap: 5,
	corner: { charges: 7, chargeGap: 2, tiles: 8, delay: 60, decide: 4, hitIn: 5, explosion: 18, volleys: [3, 8, 13], empty: 18, next: 19 },
	middle: { sets: 4, gap: 8, tiles: 6, explosion: 6, decideA: 3, decideB: 5, delayB: 60, chargeSpot: 4, expend: 4, volleys: [7, 12], empty: 17 },
	spot: { charge: 4260, explodeCorner: 4261, floor: 4262 },
	expend: { proj: 4235, hit: 4307, start: 2, step: 6, near: 39, far: 54, nearReach: 3, land: 18, startHeight: 500, endHeight: 124, slope: 16 },
	damage: { crack: [3, 5], explosion: [25, 35], expend: [17, 19] },
	meter: { line: 8, per: 16, max: 96 },
	// Corner lines from a south-west corner, offsets from his SW tile (data.ts CORNER_LINE_SHAPES, weights by far tile).
	shapes: [
		{ far: [10, 1], step: [-1, 0], w: 148 },
		{ far: [10, 2], step: [-1, 0], w: 57 },
		{ far: [1, 10], step: [0, -1], w: 157 },
		{ far: [2, 10], step: [0, -1], w: 61 },
		{ far: [10, 10], step: [-1, -1], w: 87 },
		{ far: [9, 10], step: [-1, -1], w: 106 },
		{ far: [10, 9], step: [-1, -1], w: 103 },
	],
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
// Tiles from his 3 x 3 (x -1..1, y -3..-1): 0 under him.
const fromFoot = ([x, y]) => Math.max(Math.max(0, Math.abs(x) - 1), y > -1 ? y + 1 : y < -3 ? -3 - y : 0);
const inReach = ([x, y]) => (Math.abs(x) <= 1 && (y === 0 || y === -4)) || (Math.abs(x) === 2 && y >= -3 && y <= -1);
// Map offset from his SW tile -> scene tile.
const fromSw = (ox, oy) => [-1 + ox, -1 - oy];
// The room's floor (cache overlays of region 16472): a disc about (4127,5673) = scene (0, -5), rows 13 tiles each side
// within 6 of its middle row, narrower further out.
const FLOOR_INSET = [0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 4, 5, 7];
const onFloor = ([x, y]) => {
	const d = Math.abs(y + 5);
	return d < FLOOR_INSET.length && Math.abs(x) <= 13 - FLOOR_INSET[d];
};
// The crack graphics by line (data.ts crackIds; rot 0 points south / south-west, 1 west / north-west, 2 north /
// north-east, 3 east / south-east on the map).
const crackIds = (diagonal, rot) =>
	diagonal
		? { start: 4248 + rot, plain: 4252 + 2 * rot, end: 4253 + 2 * rot }
		: { start: 4236 + rot, plain: 4240 + 2 * rot, end: 4241 + 2 * rot };
const rotOf = (dx, dy) => {
	if (dx && dy) return dx < 0 ? (dy < 0 ? 0 : 1) : dy > 0 ? 2 : 3;
	return dy < 0 ? 0 : dx < 0 ? 1 : dy > 0 ? 2 : 3;
};
// A corner line from the north-west or north-east corner (data.ts cornerLine), far tile first.
const cornerLine = (q, s) => {
	const mx = q === 'NE';
	const tiles = [];
	for (let i = 0; i < O.corner.tiles; i++) {
		const a = s.far[0] + s.step[0] * i;
		const b = s.far[1] + s.step[1] * i;
		const u = fromSw(mx ? 2 - a : a, 2 - b);
		if (onFloor(u)) tiles.push(u);
	}
	return { tiles, diagonal: !!(s.step[0] && s.step[1]), rot: rotOf(-s.step[0] * (mx ? -1 : 1), s.step[1]) };
};
// The middle set's two lines for rotation r (data.ts middleLines): about his middle tile, 90 degrees clockwise a step.
const middleLines = rr => {
	const line = (far, step, rot0) => {
		const tiles = [];
		for (let i = 0; i < O.middle.tiles; i++) {
			// Map offsets from his centre, turned (dx, dy) -> (dy, -dx) r times.
			let dx = far[0] - 1 + step[0] * i;
			let dy = far[1] - 1 + step[1] * i;
			for (let k = 0; k < rr; k++) [dx, dy] = [dy, -dx];
			if (onFloor([dx, -2 - dy])) tiles.push([dx, -2 - dy]);
		}
		return { tiles, diagonal: true, rot: (rot0 + rr) & 3 };
	};
	return { a: line([7, -6], [-1, 1], 3), b: line([-5, -6], [1, 1], 0) };
};

export function ocellusFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -5, -4), int(r, 2, 3)];
	const middle = r() < 0.5;
	const lines = []; // { tiles, diagonal, rot, at, delay, decide }
	const blasts = []; // { at, corner }
	const volleys = []; // { at, last, empty }
	let loop;
	let expendAt = -1;
	let open;
	if (middle) {
		const c0 = 2;
		const r0 = int(r, 0, 3);
		for (let s = 0; s < O.middle.sets; s++) {
			const at = c0 + O.middle.gap * s;
			const { a, b } = middleLines((r0 + s) & 3);
			lines.push({ ...a, at, delay: 0, decide: at + O.middle.decideA });
			lines.push({ ...b, at, delay: O.middle.delayB, decide: at + O.middle.decideB });
			blasts.push({ at: at + O.middle.explosion, corner: false, charge: at });
		}
		expendAt = blasts[blasts.length - 1].at + O.middle.expend;
		O.middle.volleys.forEach((v, i) => volleys.push({ at: expendAt + v, last: i === O.middle.volleys.length - 1 }));
		volleys.push({ at: expendAt + O.middle.empty, last: true, empty: true });
		loop = expendAt + O.middle.empty + 1;
		open = r() < 0.6 ? Math.max(0, c0 + O.middle.gap * int(r, 0, 3) - 1) : expendAt - 3;
	} else {
		const c0 = 2;
		const q = r() < 0.5 ? 'NW' : 'NE';
		const picked = [];
		for (let k = 0; k < O.corner.charges; k++) {
			const free = O.shapes.map((s, i) => i).filter(i => !picked.slice(-2).includes(i));
			let n = r() * free.reduce((sum, i) => sum + O.shapes[i].w, 0);
			let pick = free[0];
			for (const i of free) {
				if (n < O.shapes[i].w) {
					pick = i;
					break;
				}
				n -= O.shapes[i].w;
			}
			picked.push(pick);
			const at = c0 + O.corner.chargeGap * k;
			lines.push({ ...cornerLine(q, O.shapes[pick]), at, delay: O.corner.delay, decide: at + O.corner.decide });
		}
		const T = c0 + O.corner.explosion;
		blasts.push({ at: T, corner: true });
		O.corner.volleys.forEach((v, i) => volleys.push({ at: T + v, last: i === O.corner.volleys.length - 1 }));
		volleys.push({ at: T + O.corner.empty, last: true, empty: true });
		loop = T + O.corner.next - c0;
		open = r() < 0.6 ? 0 : T - 3;
	}

	// His walk: off every explosion's reach, a melee player onto the lines to block them (ranged players keep off).
	const onLine = new Map();
	for (const l of lines) for (const u of l.tiles) onLine.set(`${l.decide}:${key(u)}`, l);
	const tiles = [];
	for (let x = -6; x <= 6; x++)
		for (let y = -3; y <= 4; y++) {
			const u = [x, y];
			if (fromFoot(u) === 0 || (y < -2 && !inReach(u))) continue;
			tiles.push(u);
		}
	const danger = (t, u) =>
		blasts.some(b => t === b.at + 1 && fromFoot(u) <= 2) || (!melee && onLine.has(`${t - 1}:${key(u)}`));
	const idle = (t, u) => {
		const block = melee && onLine.has(`${t}:${key(u)}`) ? -2.5 : 0;
		return block + (melee ? (inReach(u) ? 0 : 0.8) : 0.1 * cheb(u, home));
	};
	const plan = dodgePath({ loop, home, tiles, danger, idle });
	const path = plan.path;
	const at = t => (t < 0 ? home : path[Math.min(t, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });

	// The lines: drawn on the charge, decided by the tile he ended the decide tick on, a tick later.
	let meter = int(r, 0, 2) * O.meter.line;
	for (const l of lines) {
		const ids = crackIds(l.diagonal, l.rot);
		l.tiles.forEach((u, i) => steps.push({ at: l.at, mapAnim: { id: i === 0 ? ids.start : ids.plain, at: u, height: 0, delay: l.delay + i } }));
		const hit = l.decide + 1;
		if (hit >= loop) continue;
		l.tiles.forEach((u, i) => steps.push({ at: hit, mapAnim: { id: ids.end, at: u, height: 0, delay: i } }));
		if (l.tiles.some(u => key(u) === key(at(l.decide))))
			steps.push({ at: hit, actor: 'me', hit: { amount: int(r, O.damage.crack[0], O.damage.crack[1]) } });
		else {
			meter = Math.min(O.meter.max, meter + O.meter.line);
			steps.push({ at: hit, actor: 'boss', hit: { amount: O.meter.line, kind: 'heal' } });
		}
	}
	// One charge seq a charge tick (a middle set's two lines share one); a corner charge sends 4260 on him for its + 5.
	for (const at of new Set(lines.map(l => l.at)))
		steps.push({ at, actor: 'boss', seq: O.seq.charge, ...(middle ? {} : { spot: { id: O.spot.charge, height: 0, delay: O.corner.hitIn * 30 } }) });
	for (const b of blasts) {
		if (!b.corner) steps.push({ at: b.charge + O.middle.chargeSpot, actor: 'boss', spot: { id: O.spot.charge, height: 0 } });
		steps.push({ at: b.at, actor: 'boss', seq: O.seq.explode, spot: { id: b.corner ? O.spot.explodeCorner : O.spot.charge, height: 0 } });
		for (let x = -3; x <= 3; x++)
			for (let y = -5; y <= 1; y++) {
				const d = fromFoot([x, y]);
				if (d < 1 || d > 2) continue;
				steps.push({ at: b.at + 1, mapAnim: { id: O.spot.floor + int(r, 0, 3), at: [x, y], height: 0, delay: d === 1 ? 0 : 2 } });
			}
		if (fromFoot(at(b.at)) <= 2) steps.push({ at: b.at + 1, actor: 'me', hit: { amount: int(r, O.damage.explosion[0], O.damage.explosion[1]) } });
	}
	if (expendAt > 0) {
		steps.push({ at: expendAt, actor: 'boss', seq: O.seq.expend });
		const near = fromFoot(at(expendAt)) <= O.expend.nearReach;
		const n = Math.max(1, Math.floor(meter / O.meter.per));
		for (let k = 0; k < n; k++) {
			const end = (near ? O.expend.near : O.expend.far) + O.expend.step * k;
			steps.push({
				at: expendAt,
				actor: 'boss',
				projectile: {
					id: O.expend.proj,
					to: 'me',
					ticks: Math.ceil(end / 30),
					delay: O.expend.start + O.expend.step * k,
					cycles: end,
					startHeight: O.expend.startHeight,
					endHeight: O.expend.endHeight,
					slope: O.expend.slope,
					progress: 0,
				},
			});
			steps.push({ at: expendAt + Math.floor(end / 30), actor: 'me', spot: { id: O.expend.hit, height: 0 } });
			steps.push({
				at: expendAt + Math.floor((end + O.expend.land) / 30),
				actor: 'me',
				hit: { amount: int(r, O.damage.expend[0], O.damage.expend[1]) },
			});
		}
	}

	// Volleys: one style kept most of the time; his prayer follows it a tick or two after the launch.
	let style = r() < O.volley.firstMagic ? 'magic' : 'ranged';
	const opening = style;
	let pray = style;
	for (const v of volleys) {
		if (v.empty) {
			steps.push({ at: v.at, actor: 'boss', seq: O.seq.volleyLast });
			continue;
		}
		if (r() > O.volley.keep) style = style === 'magic' ? 'ranged' : 'magic';
		// The run's last volley is in the loop's opening style, so his prayer is the same as it restarts.
		if (v.last) style = opening;
		const s = O.volley[style];
		const end = cheb([0, -2], at(v.at)) <= O.volley.reach ? O.volley.near : O.volley.far;
		const land = v.at + Math.floor(end / 30);
		steps.push({ at: v.at, actor: 'boss', seq: v.last ? O.seq.volleyLast : O.seq.volley, spot: { id: s.launch, height: 0 } });
		steps.push({
			at: v.at,
			actor: 'boss',
			projectile: {
				id: s.proj,
				to: 'me',
				ticks: Math.ceil(end / 30),
				delay: O.volley.delay,
				cycles: end,
				startHeight: O.volley.startHeight,
				endHeight: O.volley.endHeight,
				slope: O.volley.slope,
				progress: O.volley.progress,
			},
		});
		const want = style === 'magic' ? 'magic' : 'missiles';
		if (want !== pray) {
			steps.push({ at: v.at + int(r, 1, 2), actor: 'me', overhead: want });
			pray = want;
		}
		if (land < loop) steps.push({ at: land, actor: 'me', hit: { amount: 0 } });
	}

	// His own attacks: from melee reach with a melee weapon, never while stepping.
	const can = (t, u) => !melee || inReach(u);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	return { loop, start: home, overhead: opening === 'magic' ? 'magic' : 'missiles', actors: [], sceneStart: open % loop };
}
