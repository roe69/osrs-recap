// The Doom of Mokhaiotl on the recap's boss cards: a random stretch of a random delve (2-6) each showing, on the game's
// clock (sim doom/data.ts, fight.ts, hazards.ts, docs/bosses/doom.md; numbers there are from 82 recorded floors).
//
// His turn: beside him the tongue (12416, up to 40, halved by Protect from Melee, a tick later; his next turn
// attack speed - 2 on), else an orb or a rock throw. An orb (12406) is blue magic, green ranged or red melee (3379 /
// 3380 / 3378, start 55, end 205 / 175 / 145 at delves 2 / 3-4 / 5-6, heights 387 -> 100), read against the prayer up
// where it lands; the player has its colour up as it lands. A throw (12407: 3384 / 3385 to the tile beside
// his edge toward the player, start 60, end 210 / 180 from delve 5) bursts 7 / 6 ticks on: the split 3386 / 3387 there,
// shadows (2380) on the player's tile and up to 12-22 tiles within 4 of it, his protection prayers off; 2 ticks on the
// impact 3404 on each piece, 3 ticks on a rock (loc 57286) stands on the player's tile, a player on a piece takes 12-21
// and the rock's 2-3 orbs leave from the pieces at him, alternating ranged and magic, a tick apart (the first 150
// cycles on at delve 2, else 90); his next turn comes twice his attack speed after a throw. The player steps off the
// pieces and flicks the orbs.
//
// Scene tiles, viewed from the south: x = map x - 1311, y = 9570 - map y (his south-west map tile (1309, 9571)); his
// 5 x 5 is x -2..2, y -5..-1, his middle (0, -3).

import { dodgePath } from '../dodge.js';

const M = {
	seq: { orb: 12406, throw: 12407, tongue: 12416 },
	orb: { melee: 3378, magic: 3379, ranged: 3380, delay: 55, startHeight: 387, endHeight: 100, slope: 30, progress: 147 },
	burst: { melee: 2491, magic: 2492, ranged: 2490 },
	rock: {
		launch: { ranged: 3384, magic: 3385 },
		split: { ranged: 3386, magic: 3387 },
		debris: [3388, 3389, 3390, 3391, 3392, 3393, 3394, 3395],
		shadow: 2380,
		impact: 3404,
		loc: 57286,
		damage: [12, 21],
	},
	orbMax: { 2: 50, 3: 50, 4: 50, 5: 53, 6: 53 },
	picks: { 2: 12, 3: 15, 4: 18, 5: 20, 6: 22 },
	mid: [0, -3],
	tongue: 40,
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const under = ([x, y]) => Math.abs(x) <= 2 && y >= -5 && y <= -1;
const beside = ([x, y]) => !under([x, y]) && Math.abs(x) <= 3 && y >= -6 && y <= 0;
const prot = s => (s === 'ranged' ? 'missiles' : s);

export function doomFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const d = int(r, 2, 6);
	const speed = d <= 2 ? 6 : 5;
	const orbEnd = d <= 2 ? 205 : d <= 4 ? 175 : 145;
	const orbLand = Math.ceil(orbEnd / 30);
	const flight = d >= 5 ? 180 : 210;
	const burstAfter = d >= 5 ? 6 : 7;
	const rockOrbs = d >= 4 ? 3 : 2;
	const rockFirst = d === 2 ? 150 : 90;
	const loop = 48;
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 2, 4)];
	const near = beside(home);

	// His turns: tongues beside him; at range orbs with one rock throw among them (now and then none).
	const turns = [];
	const throwAt = !near && r() < 0.75 ? 1 + int(r, 0, 1) : -1;
	for (let t = int(r, 0, 3), i = 0; t < loop - 2; i++) {
		turns.push({ at: t, kind: near ? 'tongue' : i === throwAt ? 'throw' : 'orb' });
		t += near ? speed - 2 : i === throwAt ? 2 * speed : speed;
	}
	const thrown = turns.find(x => x.kind === 'throw');
	// The throw: its burst on his edge toward the player, the pieces round the player's tile.
	const pieces = [];
	let L = -1;
	const locs = [];
	if (thrown) {
		const B = thrown.at + burstAfter;
		L = B + 3;
		const taken = new Set([key(home)]);
		pieces.push(home);
		for (let k = 0; k < M.picks[d]; k++) {
			const u = [home[0] + int(r, -4, 4), home[1] + int(r, -4, 4)];
			if (taken.has(key(u)) || under(u) || Math.abs(u[0]) > 8 || u[1] < -2 || u[1] > 4) continue;
			taken.add(key(u));
			pieces.push(u);
		}
	}
	const hurt = new Set(pieces.map(key));
	const tiles = [];
	for (let x = -8; x <= 8; x++) for (let y = -2; y <= 4; y++) if (!under([x, y]) && (!melee || beside([x, y]) || y >= 0)) tiles.push([x, y]);
	// Off the pieces by the end of the tick before they land; the rock then stands on his tile until the loop's end.
	const danger = (t, u) => (t === L && hurt.has(key(u))) || (L >= 0 && t > L && t < loop - 1 && key(u) === key(home));
	const idle = (t, u) => (melee && !beside(u) ? 0.6 : 0) + 0.12 * cheb(u, home);
	const plan = thrown ? dodgePath({ loop, home, tiles, danger, idle }) : { path: Array(loop).fill(home), moves: [], hits: [] };
	const path = plan.path;
	const tileAt = t => (t <= 0 ? home : path[Math.min(t - 1, loop - 1)]);
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, M.rock.damage[0], M.rock.damage[1]) } });

	let pray = melee ? 'melee' : r() < 0.5 ? 'ranged' : 'magic';
	const opening = pray;
	const overheads = [];
	for (const turn of turns) {
		const t = turn.at;
		if (turn.kind === 'tongue') {
			steps.push({ at: t, actor: 'boss', seq: M.seq.tongue });
			steps.push({ at: t + 1, actor: 'me', hit: { amount: Math.floor(int(r, 0, M.tongue) / 2) } });
			continue;
		}
		if (turn.kind === 'orb') {
			const styles = d >= 2 ? ['ranged', 'magic', 'melee'] : ['ranged', 'magic'];
			const s = styles[int(r, 0, styles.length - 1)];
			steps.push({ at: t, actor: 'boss', seq: M.seq.orb });
			steps.push({ at: t, actor: 'boss', projectile: { id: M.orb[s], to: 'me', ticks: orbLand, delay: M.orb.delay, cycles: orbEnd, startHeight: M.orb.startHeight, endHeight: M.orb.endHeight, slope: M.orb.slope, progress: M.orb.progress } });
			// He has its colour up on the tick before it lands (two orbs can be in the air at once).
			if (s !== pray) overheads.push([t + orbLand - 1, s]);
			pray = s;
			if (t + orbLand < loop) steps.push({ at: t + orbLand, actor: 'me', hit: { amount: 0 } });
			continue;
		}
		const s = r() < 0.5 ? 'ranged' : 'magic';
		const B = t + burstAfter;
		// The tile just past his edge (3 from his middle) on the line to the player.
		const dx = home[0] - M.mid[0];
		const dy = home[1] - M.mid[1];
		const far = Math.max(1, Math.abs(dx), Math.abs(dy));
		const at = [M.mid[0] + Math.round((dx * 3) / far), M.mid[1] + Math.round((dy * 3) / far)];
		steps.push({ at: t, actor: 'boss', seq: M.seq.throw });
		steps.push({ at: t, projectile: { id: M.rock.launch[s], from: M.mid, to: at, ticks: Math.ceil(flight / 30), delay: 60, cycles: flight, startHeight: 340, endHeight: 500, slope: 50, progress: 124 } });
		steps.push({ at: B, mapAnim: { id: M.rock.split[s], at, height: 244 } });
		pieces.forEach((u, i) => {
			const end = 60 + 3 * cheb(at, u);
			steps.push({ at: B, mapAnim: { id: M.rock.shadow, at: u, height: 0 } });
			steps.push({ at: B, projectile: { id: M.rock.debris[i % M.rock.debris.length], from: at, to: u, ticks: Math.ceil(end / 30), delay: 0, cycles: end, startHeight: 500, endHeight: 0, slope: 16, progress: 64 } });
			steps.push({ at: B + 2, mapAnim: { id: M.rock.impact, at: u, height: 0, delay: Math.max(0, end - 60) } });
		});
		// His prayers go off with the burst; the rock's orbs follow him from the pieces, each flicked as it lands.
		overheads.push([B, null]);
		locs.push({ id: 'rock', loc: M.rock.loc, at: home, hidden: true, fit: false });
		steps.push({ at: L, show: ['rock'] });
		steps.push({ at: loop - 2, hide: ['rock'] });
		const from = pieces.filter(u => key(u) !== key(home));
		for (let k = 0, cur = s; k < rockOrbs; k++, cur = cur === 'ranged' ? 'magic' : 'ranged') {
			const end = rockFirst + 30 * k;
			const src = from[k % Math.max(1, from.length)] || at;
			steps.push({ at: L, projectile: { id: M.orb[cur], from: src, to: 'me', ticks: Math.ceil(end / 30), delay: 0, cycles: end, startHeight: 100, endHeight: 100, slope: 0, progress: 0 } });
			const hitAt = L + Math.ceil(end / 30);
			overheads.push([hitAt - 1, cur]);
			if (hitAt < loop) steps.push({ at: hitAt, actor: 'me', hit: { amount: 0 } });
			pray = cur;
		}
	}
	// A tick never carries two prayer clicks: the later wins.
	const byTick = new Map(overheads.map(([t, s]) => [t, s]));
	for (const [t, s] of byTick) if (t < loop) steps.push({ at: t, actor: 'me', overhead: s === null ? null : prot(s) });
	// His attacks between his steps; beside him in melee.
	const stepping = new Set(plan.moves.flatMap(m => [m.at, m.at - 1]));
	let last = -99;
	for (let t = int(r, 0, p.speed - 1); t < loop; t++) {
		if (t - last < p.speed || stepping.has(t) || (melee && !beside(tileAt(t + 1)))) continue;
		K.attack(steps, r, p, t, loop);
		last = t;
	}
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const open = thrown ? Math.max(0, thrown.at - int(r, 1, 3)) : int(r, 0, 10);
	return { loop, start: home, overhead: prot(opening), locs, sceneStart: open };
}
