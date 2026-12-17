// Venenatis and Spindel on the recap's boss cards: a random stage of the fight each showing, on the game's clock (sim
// venenatis/data.ts, fight.ts, docs/bosses/venenatis.md; numbers there are from recordings).
//
// She attacks every 4 ticks on a cycle of 16: 8 ranged spits (9989, 2356, impact 2357 at 30) then 8 magic webs (9990,
// 2358, impact 2359 at 90), each landing the tick after the cast and read against the prayer up at the cast; a player
// beside her gets her bite (9991) instead, at any index. Two spiderlings (12000, Spindel's 12001) come with attack 0
// on the room's west strip, walk at him and bite (10039, up to 3) every 4 ticks, and die to one hit (6251), gone 4
// ticks later. With attack 10 she throws the sticky web (2360, start 0, end 120, angle 30, 150 -> 0, landing 2361) at
// his tile: it lands 4 ticks on as a sheet of web locs (centre 47084, edge 47085, corner 47086) of radius 4 (Spindel 3),
// and its centre and corner pieces hurt 3 a tick from the tick after it lands. Impacts show only on a damaging hit.
// Her runs (with attacks 3, 7, 11, 15) are left out: they cross the whole room, past what the stage frames.
//
// Scene tiles: her 4 x 4 is drawn on x -1..1 (an even footprint is snapped half a tile), y -4..-1; her middle (0, -2).
// The rooms (Silk / Web Chasm, the same floor) reach 7 tiles either side of her and 11 in front, more than used here.

import { attackTicks, dodgePath } from '../dodge.js';

const V = {
	speed: 4,
	cycle: 16,
	magicFrom: 8,
	webIndex: 10,
	seq: { ranged: 9989, magic: 9990, melee: 9991 },
	ranged: { proj: 2356, impact: 2357, impactH: 30, eh: 90 },
	magic: { proj: 2358, impact: 2359, impactH: 90, eh: 124 },
	shot: { delay: 25, base: 25, perTile: 2, slope: 14, progress: 48, sh: 150 },
	maxHit: { venenatis: { ranged: 21, magic: 22, melee: 22 }, 'npc:11998': { ranged: 14, magic: 22, melee: 22 } },
	spider: { npc: { venenatis: 12000, 'npc:11998': 12001 }, bite: 10039, death: 6251, gone: 4, max: 3, hp: 5 },
	web: {
		proj: 2360,
		land: 2361,
		after: 4,
		flight: { delay: 0, cycles: 120, startHeight: 150, endHeight: 0, slope: 30, progress: 0 },
		loc: { centre: 47084, edge: 47085, corner: 47086 },
		radius: { venenatis: 4, 'npc:11998': 3 },
		damage: 3,
	},
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const MID = [0, -2];
const under = ([x, y]) => Math.abs(x) <= 1 && y >= -4 && y <= -1;
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 1) || (y >= -4 && y <= -1 && Math.abs(x) === 2);

// The sticky web's pieces round centre `c` (fight data webFootprint): a (2r - 1) square of centre pieces with corner
// pieces on its corners, edge rows of 2r - 3 a tile outside each side. Rotations are the map's; scene y runs the other
// way from map y (the stage turns a scene loc with the slot, rotation 0 as beside a south-facing one).
const webPieces = (c, rad) => {
	const out = [];
	for (let dx = -rad; dx <= rad; dx++)
		for (let dy = -rad; dy <= rad; dy++) {
			if (Math.abs(dx) === rad && Math.abs(dy) > rad - 2) continue;
			if (Math.abs(dy) === rad && Math.abs(dx) > rad - 2) continue;
			const my = -dy;
			const at = [c[0] + dx, c[1] + dy];
			if (Math.abs(dx) === rad) out.push({ at, loc: V.web.loc.edge, rotation: dx > 0 ? 0 : 2, hurts: false });
			else if (Math.abs(dy) === rad) out.push({ at, loc: V.web.loc.edge, rotation: my > 0 ? 3 : 1, hurts: false });
			else if (Math.abs(dx) === rad - 1 && Math.abs(dy) === rad - 1)
				out.push({ at, loc: V.web.loc.corner, rotation: dx > 0 && my < 0 ? 0 : dx < 0 && my < 0 ? 1 : dx < 0 ? 2 : 3, hurts: true });
			else out.push({ at, loc: V.web.loc.centre, rotation: 0, hurts: true });
		}
	return out;
};

export function venenatisFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -3, 3), int(r, 2, 3)];
	// The stage: eight of her sixteen attacks from a random point of her cycle, drawn to take in the spiderlings
	// (attack 0) or the web (attack 10) most showings.
	const roll = r();
	const from = roll < 0.4 ? int(r, 3, 9) : roll < 0.8 ? int(r, 11, 15) : int(r, 0, 15);
	const n = 8;
	const first = int(r, 1, 3);
	const loop = n * V.speed;
	const turns = Array.from({ length: n }, (_, i) => ({ at: first + i * V.speed, index: (from + i) % V.cycle }));
	const styleOf = i => (i >= V.magicFrom ? 'magic' : 'ranged');
	const prayerOf = i => (styleOf(i) === 'magic' ? 'magic' : 'missiles');

	const tiles = [];
	for (let x = -7; x <= 7; x++) for (let y = 0; y <= 4; y++) tiles.push([x, y]);
	const idle = (k, u) => (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	// The web: at his tile as she casts, up from 4 ticks on until shortly before the loop ends (he walks back then).
	const webTurn = turns.find(x => x.index === V.webIndex);
	const rad = V.web.radius[slot] ?? V.web.radius.venenatis;
	let web = null;
	let plan = dodgePath({ loop, home, tiles, danger: () => false, idle });
	if (webTurn && webTurn.at + V.web.after + 6 < loop - 4) {
		const c = plan.path[webTurn.at] || home;
		const land = webTurn.at + V.web.after;
		web = { cast: webTurn.at, c, land, gone: loop - 4, pieces: webPieces(c, rad) };
		const hurts = new Set(web.pieces.filter(x => x.hurts).map(x => key(x.at)));
		const danger = (k, u) => k > web.land && k <= web.gone && hurts.has(key(u));
		plan = dodgePath({ loop, home, tiles, danger, idle });
	}
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: V.web.damage } });

	// The spiderlings: two with attack 0, on the west strip (scene x -5..-3, rows -1..3: the part the stage frames), walking at him.
	const spiders = [];
	const spawnTurn = turns.find(x => x.index === 0);
	if (spawnTurn) {
		const used = new Set();
		for (let i = 0; i < 2; i++) {
			let u;
			do u = [int(r, -5, -3), int(r, -1, 3)];
			while (used.has(key(u)) || cheb(u, home) < 3);
			used.add(key(u));
			spiders.push({ id: `spider${i}`, at: u });
		}
		steps.push({ at: spawnTurn.at, show: spiders.map(s => s.id) });
	}

	// Her prayer read at the cast: Missiles through the spits, Magic through the webs, switched as her cycle turns
	// (now and then a tick late, the first web landing). Her bite beside her: Protect from Melee.
	const opening = melee ? 'melee' : prayerOf(turns[0].index);
	let pray = opening;
	const maxOf = V.maxHit[slot] ?? V.maxHit.venenatis;
	let spidersUp = false;
	for (const turn of turns) {
		const at = turn.at;
		if (spawnTurn && at > spawnTurn.at) spidersUp = true;
		if (melee && inMelee(tileAt(at)) && inMelee(path[at] || home)) {
			steps.push({ at, actor: 'boss', seq: V.seq.melee });
			steps.push({ at, actor: 'me', hit: { amount: spidersUp ? int(r, 0, 3) : 0 } });
		} else {
			const style = styleOf(turn.index);
			const s = V[style];
			const want = prayerOf(turn.index);
			let late = false;
			if (!melee && want !== pray) {
				late = r() < 0.2;
				steps.push({ at: late ? at + 1 : Math.max(0, at - int(r, 1, 2)), actor: 'me', overhead: want });
				pray = want;
			}
			const d = cheb(tileAt(at), MID);
			const cycles = V.shot.base + V.shot.perTile * d;
			steps.push({ at, actor: 'boss', seq: V.seq[style] });
			steps.push({
				at,
				actor: 'boss',
				projectile: { id: s.proj, to: 'me', ticks: Math.ceil(cycles / 30), delay: V.shot.delay, cycles, startHeight: V.shot.sh, endHeight: s.eh, slope: V.shot.slope, progress: V.shot.progress },
			});
			const amount = late || melee ? int(r, 4, maxOf[style]) : spidersUp ? int(r, 0, 2) : 0;
			// The impact goes out with the cast, delayed to the flight's end cycle (venenatis.md); the splat a tick on.
			if (amount) {
				const pop = cycles % 30;
				steps.push({ at: (at + Math.floor(cycles / 30)) % loop, actor: 'me', spot: { id: s.impact, height: s.impactH, ...(pop ? { delay: pop } : {}) } });
			}
			steps.push({ at: (at + 1) % loop, actor: 'me', hit: { amount } });
		}
		if (web && at === web.cast) {
			steps.push({ at, actor: 'boss', projectile: { id: V.web.proj, to: web.c, ticks: V.web.after, ...V.web.flight } });
			steps.push({ at, mapAnim: { id: V.web.land, at: web.c, height: 0, delay: V.web.flight.cycles } });
		}
	}
	const locs = [];
	if (web) {
		const ids = web.pieces.map((x, i) => `web${i}`);
		web.pieces.forEach((x, i) => locs.push({ id: ids[i], loc: x.loc, at: x.at, rotation: x.rotation, hidden: true, fit: false }));
		steps.push({ at: web.land, show: ids });
		steps.push({ at: web.gone, hide: ids });
	}

	// His attacks: the spiderlings first (one hit each), then her; never while stepping, in reach when in melee.
	const can = (k, u) => !melee || inMelee(u);
	const ticks = attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can });
	const queue = [...spiders];
	const killedAt = new Map();
	for (const a of ticks) {
		if (spawnTurn && a > spawnTurn.at + 1 && queue.length && a + p.land + V.spider.gone < loop - 1) {
			const s = queue.shift();
			K.attack(steps, r, p, a, loop, { foe: s.id, amount: V.spider.hp });
			killedAt.set(s.id, a + p.land);
			continue;
		}
		K.attack(steps, r, p, a, loop);
	}
	const actors = spiders.map(s => ({ id: s.id, npc: V.spider.npc[slot] ?? V.spider.npc.venenatis, at: s.at, hidden: true, fit: false, face: 'me' }));
	spiders.forEach((s, i) => {
		const kill = killedAt.get(s.id) ?? loop - 1;
		// It walks toward him a tile a tick to a side tile of his (one each), and bites every 4 ticks until it dies
		// while he is still beside it.
		const me = tileAt(spawnTurn.at);
		const stop = [me[0] + (i ? 1 : -1), me[1]];
		steps.push({ at: spawnTurn.at + 1, actor: s.id, move: { to: stop, click: false } });
		const arrive = spawnTurn.at + 1 + cheb(s.at, stop);
		for (let b = arrive + 1; b < kill; b += V.speed) {
			if (cheb(path[b] || home, stop) !== 1 || cheb(path[b - 1] || home, stop) !== 1) continue;
			steps.push({ at: b, actor: s.id, seq: V.spider.bite });
			steps.push({ at: b, actor: 'me', hit: { amount: int(r, 0, V.spider.max) } });
		}
		if (kill < loop - 1) {
			steps.push({ at: kill, actor: s.id, seq: V.spider.death });
			steps.push({ at: Math.min(loop - 1, kill + V.spider.gone), hide: [s.id] });
		} else steps.push({ at: loop - 1, hide: [s.id] });
	});
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const lead = [spawnTurn, web && webTurn].filter(Boolean).sort((a, b) => a.at - b.at)[0];
	const open = lead ? Math.max(0, lead.at - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: opening, actors, locs, sceneStart: open };
}
