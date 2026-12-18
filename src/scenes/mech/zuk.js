// TzKal-Zuk on the recap's boss cards: a random stage of the Inferno's last wave each showing, on the game's clock
// (sim zuk/data.ts, fight.ts, docs/bosses/zuk.md; numbers there are from recordings).
//
// The Ancestral Glyph (7707, 3 x 3) walks the row in front of him a tile a tick from corner to corner, standing 5 ticks
// on each (30 ticks corner to corner). Zuk attacks every 10 ticks (7 once enraged): seq 7566 and his shot (1375, from
// cycle 50 to 16 + 10 a tile from his middle to the player, 390 -> 124) at the glyph when the player's tile at the end
// of the tick before is within 2 tiles across of the glyph's middle on the three rows under it (the glyph then plays
// 7568 as it lands), else at the player, a typeless 0-148 that no prayer stops. Before the enrage his attacks fall on
// the glyph's corner arrivals and every 10 ticks after. Stages, one per showing: the shield alone; a set (Jal-Xil
// 7702, Jal-Zek 7703, behind the player as the wiki puts them) shooting the glyph every 4 ticks (1377 / 1376 from
// cycle 30 to 30 + 5 a tile, 260 -> 124); JalTok-Jad (7704) at the glyph every 8 ticks (magic 7592: 447 on him, the
// three fireballs 448-450 3 ticks in, 157 on the glyph; ranged 7593: the rock 451 on the glyph 3 ticks in, 157 two
// ticks on, the splat 5 ticks after the seq); or enraged with his four Jal-MejJak (7708) on the lava in front of him:
// each throws every 3 ticks (2868, 660 to him from cycle 0 to 90, 70 -> 128) and heals him 15-24 four ticks later
// (444 on him); one or two the player has tagged throw falling rocks instead: three 660s (40-50 slope, 68 -> 0) at
// lanes 2 tiles apart toward his side, 5-8 rows out, landing 3 ticks on (659), 5-10 on a player within a tile of one.
// The player (ranged, the only style that reaches him) follows the glyph to stay behind it, steps out of the rocks and
// shoots Zuk from where he stands.
//
// Scene tiles (his room seen from the south): x = map x - 2271, y = 5363 - map y. Zuk is x -3..3, y -7..-1; the glyph
// walks row 2 (its middle) between x -13 and 13; the players' floor is x -14..14 from row 5; the MejJaks stand on row
// 0 at x -9, -5, 5, 9.

import { attackTicks, dodgePath } from '../dodge.js';

const Z = {
	speed: 10,
	enragedSpeed: 7,
	seq: { attack: 7566, glyphHit: 7568 },
	shot: { proj: 1375, delay: 50, base: 16, perTile: 10, sh: 390, eh: 124, slope: 0, glyph: 64, player: 128 },
	centre: [0, -4],
	max: 148,
	glyph: { npc: 7707, row: 2, corner: 13, stand: 4 },
	set: {
		speed: 4,
		xil: { npc: 7702, at: [12, 11], seq: 7605, proj: 1377, max: 46 },
		zek: { npc: 7703, at: [-12, 12], seq: 7610, proj: 1376, max: 70 },
		shot: { delay: 30, base: 30, perTile: 5, sh: 260, eh: 124, slope: 16, progress: 64 },
	},
	jad: {
		npc: 7704,
		at: [1, 14],
		speed: 8,
		read: 3,
		seq: { magic: 7592, ranged: 7593 },
		magic: { launch: 447, launchH: 512, shots: [[448, 2, 2], [449, 6, 6], [450, 10, 12]], perTile: 8, sh: 512, eh: 124, slope: 16, progress: 32 },
		ranged: { rock: 451, rockH: 92, impact: 2, hit: 5 },
		impact: 157,
		max: 113,
	},
	mejjak: {
		npc: 7708,
		xs: [-9, -5, 5, 9],
		every: 3,
		seq: 2868,
		heal: { proj: 660, cycles: 90, sh: 70, eh: 128, slope: 16, progress: 64, after: 4, amount: [15, 24], spot: 444, spotH: 256 },
		lava: { proj: 660, cycles: 90, sh: 68, eh: 0, slope: [40, 50], progress: 0, land: 3, blast: 659, delay: 5, side: 3, hit: [5, 10] },
	},
	range: 10,
};
const LOOP = 120;
// The follow camera: from behind the player looking north over the lava at Zuk (pitch, JAU14), framing the player and
// Zuk (his shield and healers stand between them), Zuk's drawn height this share of the stage's at the closest.
const FOLLOW = { actors: ['me', 'boss'], margin: 0.1, size: [0.35, 0.55] };
const PITCH = 900;
// The tiles the player uses (tools/test-recap-fights.mjs): the players' floor's three cover rows and one more.
export const zukArea = { x0: -14, x1: 14, y0: 5, y1: 8 };
const ROWS = [5, 6, 7];
const TILES = [];
for (let y = 5; y <= 8; y++) for (let x = -14; x <= 14; x++) TILES.push([x, y]);
// The enraged stage (his healers up) is drawn half the time: it is most of the fight (46 of 52 attacks in the one
// recording that reached the kill at a normal pace, the healers healing him back up).
const STAGES = ['shield', 'set', 'jad', 'enraged', 'enraged', 'enraged'];
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const covered = (u, g) => Math.abs(u[0] - g) <= 2 && ROWS.includes(u[1]);

// The glyph's middle x at the end of each tick: the loop opens with it standing on a corner, `stood` ticks after it
// arrived there, so the loop's 4 corner-to-corner walks bring it back to the same tile and tick of its stand.
function glyphWalk(r) {
	const stood = int(r, 1, Z.glyph.stand);
	let x = r() < 0.5 ? Z.glyph.corner : -Z.glyph.corner;
	const xs = [];
	const moves = [];
	const arrivals = [];
	let to = -x;
	// Standing ticks left, this one included (it arrived `stood` ticks before the loop's first).
	let wait = Z.glyph.stand + 1 - stood;
	for (let t = 0; t < LOOP; t++) {
		if (wait > 0) wait--;
		else {
			if (Math.abs(x) === Z.glyph.corner) {
				to = -x;
				moves.push({ at: t, to: [to, Z.glyph.row] });
			}
			x += Math.sign(to - x);
			if (x === to) {
				arrivals.push(t);
				wait = Z.glyph.stand;
			}
		}
		xs.push(x);
	}
	return { xs, moves, arrivals };
}

export function zukFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const stage = STAGES[int(r, 0, STAGES.length - 1)];
	const enraged = stage === 'enraged';
	const g = glyphWalk(r);
	const G = t => g.xs[((t % LOOP) + LOOP) % LOOP];
	const wrap = t => ((t % LOOP) + LOOP) % LOOP;
	// His attacks: on the glyph's corner arrivals and every 10 after; enraged every 7 from wherever the enrage left
	// them (7 does not divide the loop's 120: one gap a loop is 8).
	const attacks = [];
	if (!enraged) for (let t = g.arrivals[0] % Z.speed; t < LOOP; t += Z.speed) attacks.push(t);
	else {
		const first = int(r, 0, Z.enragedSpeed - 1);
		for (let t = first; t + Z.enragedSpeed <= LOOP + first - 1; t += Z.enragedSpeed) attacks.push(t);
	}
	const attackSet = new Set(attacks);
	const actors = [{ id: 'glyph', npc: Z.glyph.npc, at: [G(0), Z.glyph.row], fit: false }];
	for (const m of g.moves) steps.push({ at: m.at, actor: 'glyph', move: { to: m.to, click: false } });

	// The healers (enraged): which the player has tagged (they throw rocks at him), and each one's throw clock. They
	// spawn together and heal in step (spawn + 4, then every 3); a tagged one throws on its own clock from its tag.
	const healPhase = int(r, 0, Z.mejjak.every - 1);
	const healers = enraged
		? Z.mejjak.xs.map((x, i) => ({ id: `mejjak${i}`, x, phase: healPhase, tagged: false }))
		: [];
	if (enraged)
		for (const h of K.shuffled(healers, r).slice(0, int(r, 1, 2))) {
			h.tagged = true;
			h.phase = int(r, 0, Z.mejjak.every - 1);
		}
	const volleys = [];
	for (const h of healers.filter(x => x.tagged)) for (let t = h.phase; t < LOOP; t += Z.mejjak.every) volleys.push({ h, at: t });
	volleys.sort((a, b) => a.at - b.at);

	// Falling rocks: within a tile of one as it lands (dodgePath's hazard).
	const danger = (t, u) => volleys.some(v => v.tiles && wrap(v.at + Z.mejjak.lava.land) === t && v.tiles.some(w => cheb(w, u) <= 1));
	// Costs of standing on a tile at the end of tick t: off the glyph's cover as Zuk attacks next tick (worse than a
	// rock: his hit is up to 148), off where he stood as a volley was aimed (fixed: he cannot know where the next one
	// goes), off the rows the glyph covers, out of his bow's reach of Zuk.
	const fixed = new Map();
	const reachOf = u => Math.max(Math.abs(u[0]) - 3, u[1] + 1);
	const idle = (t, u) => {
		let c = (ROWS.includes(u[1]) ? 0 : 1) + (reachOf(u) <= Z.range ? 0 : 1);
		if (attackSet.has(wrap(t + 1)) && !covered(u, G(t + 1))) c += 5000;
		const f = fixed.get(t);
		if (f && (u[0] !== f[0] || u[1] !== f[1])) c += 1e6;
		return c;
	};
	const homes = TILES.filter(u => covered(u, G(0)) && reachOf(u) <= Z.range);
	const home = homes[int(r, 0, homes.length - 1)];
	const plan = () => dodgePath({ loop: LOOP, home, tiles: TILES, danger, idle });
	// The rocks are aimed by where he stood as each was thrown: planned in time order, his tile fixed at each throw.
	const lv = Z.mejjak.lava;
	for (const v of volleys) {
		const at = plan().path[wrap(v.at - 1)];
		v.from = at;
		fixed.set(wrap(v.at - 1), at);
		const side = at[0] - v.h.x >= lv.side ? 1 : v.h.x - at[0] >= lv.side ? -1 : 0;
		v.tiles = [-1, 0, 1].map(lane => [
			Math.max(-14, Math.min(14, v.h.x + 2 * side + 2 * lane + int(r, -1, 1))),
			Math.max(5, 4 + int(r, 0, 4)),
		]);
	}
	const route = plan();
	const at = t => route.path[wrap(t)];
	for (const m of route.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, ...(m.run ? { run: true } : {}), click: false } });

	// Zuk: at the glyph when he is behind it, else at him.
	for (const t of attacks) {
		const u = at(t - 1);
		const d = cheb(Z.centre, u);
		const cycles = Z.shot.base + Z.shot.perTile * d;
		const land = wrap(t + Math.floor(cycles / 30));
		const safe = covered(u, G(t));
		steps.push({ at: t, actor: 'boss', seq: Z.seq.attack });
		steps.push({
			at: t,
			actor: 'boss',
			projectile: { id: Z.shot.proj, to: safe ? 'glyph' : 'me', ticks: Math.ceil(cycles / 30), delay: Z.shot.delay, cycles, startHeight: Z.shot.sh, endHeight: Z.shot.eh, slope: Z.shot.slope, progress: safe ? Z.shot.glyph : Z.shot.player },
		});
		if (safe) steps.push({ at: land, actor: 'glyph', seq: Z.seq.glyphHit });
		else steps.push({ at: land, actor: 'me', hit: { amount: int(r, 0, Z.max) } });
	}

	// The set: both at the glyph from where they spawned, every 4 ticks.
	if (stage === 'set') {
		for (const [id, s] of [
			['xil', Z.set.xil],
			['zek', Z.set.zek],
		]) {
			actors.push({ id, npc: s.npc, at: s.at, face: 'glyph', fit: false });
			for (let t = int(r, 0, Z.set.speed - 1); t < LOOP; t += Z.set.speed) {
				const d = cheb(s.at, [G(t), Z.glyph.row]);
				const cycles = Z.set.shot.base + Z.set.shot.perTile * d;
				const land = t + Math.floor(cycles / 30);
				if (land >= LOOP) continue;
				steps.push({ at: t, actor: id, seq: s.seq });
				steps.push({
					at: t,
					actor: id,
					projectile: { id: s.proj, to: 'glyph', ticks: Math.ceil(cycles / 30), delay: Z.set.shot.delay, cycles, startHeight: Z.set.shot.sh, endHeight: Z.set.shot.eh, slope: Z.set.shot.slope, progress: Z.set.shot.progress },
				});
				steps.push({ at: land, actor: 'glyph', hit: { amount: r() < 0.2 ? 0 : int(r, 1, s.max) }, by: id });
			}
		}
	}

	// JalTok-Jad at the glyph until the player turns on him (he never does here).
	if (stage === 'jad') {
		const J = Z.jad;
		actors.push({ id: 'jad', npc: J.npc, at: J.at, face: 'glyph', fit: false });
		for (let t = int(r, 0, J.speed - 1); t < LOOP; t += J.speed) {
			const kind = r() < 0.5 ? 'magic' : 'ranged';
			const read = t + J.read;
			const d = cheb(J.at, [G(read), Z.glyph.row]);
			const land = kind === 'magic' ? read + Math.floor((J.magic.shots[0][2] + J.magic.perTile * d) / 30) : t + J.ranged.hit;
			if (land >= LOOP) continue;
			steps.push({ at: t, actor: 'jad', seq: J.seq[kind] });
			if (kind === 'magic') {
				steps.push({ at: read, actor: 'jad', spot: { id: J.magic.launch, height: J.magic.launchH } });
				for (const [id, delay, base] of J.magic.shots) {
					const cycles = base + J.magic.perTile * d;
					steps.push({
						at: read,
						actor: 'jad',
						projectile: { id, to: 'glyph', ticks: Math.ceil(cycles / 30), delay, cycles, startHeight: J.magic.sh, endHeight: J.magic.eh, slope: J.magic.slope, progress: J.magic.progress },
					});
				}
				steps.push({ at: land, actor: 'glyph', spot: { id: J.impact, height: 0 }, by: 'jad' });
			} else {
				steps.push({ at: read, mapAnim: { id: J.ranged.rock, at: [G(read), Z.glyph.row], height: J.ranged.rockH } });
				steps.push({ at: read + J.ranged.impact, actor: 'glyph', spot: { id: J.impact, height: 0 }, by: 'jad' });
			}
			steps.push({ at: land, actor: 'glyph', hit: { amount: r() < 0.2 ? 0 : int(r, 1, J.max) }, by: 'jad' });
		}
	}

	// The MejJaks: heals for the untagged, rocks from the tagged.
	const M = Z.mejjak;
	const spotted = new Set();
	for (const h of healers) {
		actors.push({ id: h.id, npc: M.npc, at: [h.x, 0], anyTile: true, fit: false });
		if (h.tagged) continue;
		for (let t = h.phase; t < LOOP; t += M.every) {
			const heal = t + M.heal.after;
			if (heal >= LOOP) continue;
			steps.push({ at: t, actor: h.id, seq: M.seq });
			steps.push({
				at: t,
				actor: h.id,
				projectile: { id: M.heal.proj, to: 'boss', ticks: Math.ceil(M.heal.cycles / 30), delay: 0, cycles: M.heal.cycles, startHeight: M.heal.sh, endHeight: M.heal.eh, slope: M.heal.slope, progress: M.heal.progress },
			});
			steps.push({ at: heal, actor: 'boss', hit: { amount: int(r, ...M.heal.amount), kind: 'heal' } });
			if (!spotted.has(heal)) {
				spotted.add(heal);
				steps.push({ at: heal, actor: 'boss', spot: { id: M.heal.spot, height: M.heal.spotH } });
			}
		}
	}
	for (const v of volleys) {
		const land = wrap(v.at + lv.land);
		steps.push({ at: v.at, actor: v.h.id, seq: M.seq });
		const delay = int(r, 0, lv.delay);
		for (const tile of v.tiles) {
			steps.push({
				at: v.at,
				actor: v.h.id,
				projectile: { id: lv.proj, to: tile, ticks: Math.ceil(lv.cycles / 30), delay: 0, cycles: lv.cycles, startHeight: lv.sh, endHeight: lv.eh, slope: int(r, ...lv.slope), progress: lv.progress },
			});
			steps.push({ at: land, mapAnim: { id: lv.blast, at: tile, height: 0, delay } });
		}
		if (v.tiles.some(w => cheb(w, at(land - 1)) <= 1)) steps.push({ at: land, actor: 'me', hit: { amount: int(r, ...lv.hit) } });
	}

	// His shots at Zuk: from tiles in reach, standing.
	const can = (t, u) => reachOf(u) <= Z.range;
	for (const a of attackTicks({ path: route.path, moves: route.moves, speed: p.speed, start: int(r, 0, p.speed - 1), can })) K.attack(steps, r, p, a, LOOP);

	// The card opens a tick or two before one of Zuk's attacks with the glyph near the middle of the room.
	const opens = attacks.filter(t => Math.abs(G(t)) <= 6);
	const open = opens.length ? opens[int(r, 0, opens.length - 1)] : attacks[0];
	return {
		loop: LOOP,
		start: home,
		...(stage === 'set' || stage === 'jad' ? { overhead: 'magic' } : {}),
		actors,
		sceneStart: Math.max(0, open - int(r, 1, 2)),
		pitch: PITCH,
		// The camera tracks the player as the game's does, keeping Zuk in view.
		follow: FOLLOW,
		// Framed until the follow takes over (a stage built before it): the player's rows, the set or Jad behind him.
		frame: [[-3, 9], [3, 9], [0, 5], ...(stage === 'set' ? [Z.set.xil.at, Z.set.zek.at] : stage === 'jad' ? [[Z.jad.at[0], Z.jad.at[1] + 2]] : [])],
	};
}
