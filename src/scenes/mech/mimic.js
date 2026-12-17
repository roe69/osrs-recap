// The Mimic on the recap's boss cards: a random stretch of its fight each showing, on the game's clock (sim
// mimic/data.ts, fight.ts, docs/bosses/mimic.md; the wiki's mechanics, no recording of it exists, so the sim marks
// its tiles and timings UNVERIFIED).
//
// It acts every 3 ticks. Beside the player it swings (8308, landing that tick) or throws its candies (8309), out of
// reach it throws: six candies (start 30, end 30 + 40 a tile from its footprint, 160 -> 0, slope 32, progress 5,
// landing ceil(end / 30) ticks on) at the player's tile and the tiles east, west, north, south and north-east of it:
// three purple (1670, burst 1674) that hit 8-12 to a player still within a tile of where they land, then red, green
// and blue (1672 / 1671 / 1673, bursts 1676 / 1675 / 1677) that bring the Third Age Warrior (8635, slashing 390 every
// 5 ticks), Ranger (8636, 426 and arrow 1574 every 4) and Mage (8637, 711 every 4), 40 hitpoints each, death 836. The
// player runs clear of the purples and kills the three. Its stomp (stepping onto the player) is left out: it would
// leave the Mimic off its tile as the loop restarts.
//
// Scene tiles, seen from the south (map x - 2719, 4318 - map y): its 5 x 5 is x -2..2, y -5..-1; the floor in front
// of it is x -6..7, y 0..4.

import { attackTicks, dodgePath } from '../dodge.js';

const M = {
	speed: 3,
	seq: { melee: 8308, candy: 8309 },
	candy: { start: 30, base: 30, perTile: 40, sh: 160, eh: 0, slope: 32, progress: 5, hit: [8, 12] },
	// Scene offsets from his tile (east, west, north = away from the viewer, south, north-east), in throw order.
	offsets: [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, -1]],
	kinds: ['purple', 'purple', 'purple', 'warrior', 'ranger', 'mage'],
	spot: { purple: [1670, 1674], warrior: [1672, 1676], ranger: [1671, 1675], mage: [1673, 1677] },
	minion: {
		warrior: { npc: 8635, seq: 390, every: 5, max: 18 },
		ranger: { npc: 8636, seq: 426, every: 4, max: 12, arrow: { id: 1574, start: 10, perTile: 25, sh: 144, eh: 120, slope: 16, progress: 5 } },
		mage: { npc: 8637, seq: 711, every: 4, max: 16 },
		hp: 40,
		death: 836,
		gone: 3,
	},
	floor: { x0: -6, x1: 7, y0: 0, y1: 4 },
	meleeMax: 23,
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const inMelee = ([x, y]) => y === 0 && Math.abs(x) <= 2;
const edge = ([x, y]) => Math.max(Math.max(0, Math.abs(x) - 2), y >= 0 ? y + 1 : 0);
const onFloor = ([x, y]) => x >= M.floor.x0 && x <= M.floor.x1 && y >= M.floor.y0 && y <= M.floor.y1;

export function mimicFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 1, 2)];
	const n = 20;
	const first = int(r, 1, 2);
	const loop = n * M.speed;
	const throwAt = first + int(r, 0, 1) * M.speed;
	const tiles = [];
	for (let x = M.floor.x0; x <= M.floor.x1; x++) for (let y = M.floor.y0; y <= M.floor.y1; y++) tiles.push([x, y]);
	const idle = (k, u) => (melee ? (inMelee(u) ? 0 : 0.6) : 0) + 0.1 * cheb(u, home);
	// The candies: thrown at his tile as it throws, the purples hurting a tile round where they land.
	const at0 = home;
	const candies = M.offsets
		.map((d, i) => ({ kind: M.kinds[i], at: [at0[0] + d[0], at0[1] + d[1]] }))
		.filter(c => onFloor(c.at));
	for (const c of candies) c.land = throwAt + Math.ceil((M.candy.base + M.candy.perTile * edge(c.at)) / 30);
	const purples = candies.filter(c => c.kind === 'purple');
	const minionTiles = new Set(candies.filter(c => c.kind !== 'purple').map(c => key(c.at)));
	const danger = (k, u) => purples.some(c => k === c.land && cheb(c.at, u) <= 1);
	const lastLand = Math.max(...candies.map(c => c.land));
	const plan = dodgePath({
		loop,
		home,
		tiles,
		danger,
		idle: (k, u) => idle(k, u) + (k >= throwAt && k <= lastLand + 6 && minionTiles.has(key(u)) ? 1e5 : 0),
	});
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves)
		steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, M.candy.hit[0], M.candy.hit[1]) } });

	steps.push({ at: throwAt, actor: 'boss', seq: M.seq.candy });
	for (const c of candies) {
		const [proj, burst] = M.spot[c.kind];
		const cycles = M.candy.base + M.candy.perTile * edge(c.at);
		steps.push({ at: throwAt, actor: 'boss', projectile: { id: proj, to: c.at, ticks: Math.ceil(cycles / 30), delay: M.candy.start, cycles, startHeight: M.candy.sh, endHeight: M.candy.eh, slope: M.candy.slope, progress: M.candy.progress } });
		// The burst pops as the candy lands (its end cycle); what it does comes on c.land, the next tick.
		const pop = cycles % 30;
		steps.push({ at: throwAt + Math.floor(cycles / 30), mapAnim: { id: burst, at: c.at, height: 0, ...(pop ? { delay: pop } : {}) } });
	}
	// Its swings beside a melee player on the other turns.
	if (melee)
		for (let i = 0; i < n; i++) {
			const at = first + i * M.speed;
			if (at === throwAt || !inMelee(tileAt(at)) || !inMelee(path[at] || home) || r() < 0.5) continue;
			steps.push({ at, actor: 'boss', seq: M.seq.melee });
			steps.push({ at, actor: 'me', hit: { amount: r() < 0.4 ? 0 : int(r, 1, 22) } });
		}
	// The minions: up as their candy lands, each attacking from where it landed (the warrior walking up first),
	// killed by his attacks in turn (the mage first, then the ranger, then the warrior).
	const minions = candies.filter(c => c.kind !== 'purple').map(c => ({ ...c, id: c.kind, hp: M.minion.hp, dead: -1 }));
	const order = ['mage', 'ranger', 'warrior'];
	const can = (k, u) => !melee || inMelee(u) || minions.some(mi => cheb(mi.at, u) === 1 && k > mi.land);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) {
		const target = order.map(k => minions.find(mi => mi.id === k)).find(mi => mi && mi.dead < 0 && a > mi.land);
		const reach = target && (!melee || cheb(target.stand || target.at, path[a] || home) === 1);
		if (target && reach && a + p.land + M.minion.gone < loop - 1) {
			const amount = Math.min(target.hp, int(r, 15, 30));
			target.hp -= amount;
			K.attack(steps, r, p, a, loop, { foe: target.id, amount });
			if (!target.hp) target.dead = a + p.land;
			continue;
		}
		if (!melee || inMelee(path[a] || home)) K.attack(steps, r, p, a, loop);
	}
	const actors = [];
	for (const mi of minions) {
		const spec = M.minion[mi.kind];
		actors.push({ id: mi.id, npc: spec.npc, at: mi.at, hidden: true, fit: false, face: 'me' });
		steps.push({ at: mi.land, show: [mi.id] });
		const end = mi.dead >= 0 ? mi.dead : loop - 1;
		for (let b = mi.land + 1; b < end; b += spec.every) {
			const me = path[b] || home;
			if (mi.kind === 'warrior' && cheb(mi.at, me) !== 1) continue;
			steps.push({ at: b, actor: mi.id, seq: spec.seq });
			if (spec.arrow) {
				const c = spec.arrow.start + spec.arrow.perTile * cheb(mi.at, me);
				steps.push({ at: b, actor: mi.id, projectile: { id: spec.arrow.id, to: 'me', ticks: Math.ceil(c / 30), delay: spec.arrow.start, cycles: c, startHeight: spec.arrow.sh, endHeight: spec.arrow.eh, slope: spec.arrow.slope, progress: spec.arrow.progress } });
			}
			const land = b + (spec.arrow ? Math.ceil((spec.arrow.start + spec.arrow.perTile * cheb(mi.at, me)) / 30) : mi.kind === 'mage' ? Math.max(1, Math.floor(cheb(mi.at, me) / 2)) : 0);
			if (land < loop) steps.push({ at: land, actor: 'me', hit: { amount: r() < 0.5 ? 0 : int(r, 1, spec.max) } });
		}
		if (mi.dead >= 0) {
			steps.push({ at: mi.dead, actor: mi.id, seq: M.minion.death });
			steps.push({ at: mi.dead + M.minion.gone, hide: [mi.id] });
		} else steps.push({ at: loop - 1, hide: [mi.id] });
	}
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	return { loop, start: home, overhead: melee ? 'melee' : 'magic', actors, sceneStart: Math.max(0, throwAt - int(r, 1, 2)) };
}
