// The Grotesque Guardians on the recap's boss cards: a random stretch of the fight each showing, on the game's clock
// (sim grotesque-guardians/data.ts, fight.ts, docs/bosses/grotesque-guardians.md; numbers there are from the recorded
// kills; wiki Grotesque_Guardians/Strategies for what players do). The stage npc is Dusk's 6 x 6 last form; the other
// stretches turn him into that phase's form (`form`, the same middle) and stand Dawn beside him.
//
// - Phase 2 (a melee player): Dusk alone (7882, 4 x 4) slashes (7786, sweep 7788; max 15, 0..3 through Protect from
//   Melee) every 6 ticks; after 7 of them his forcefield (7802): a player within one tile of him 3 ticks on is blinded
//   (7208), knocked back 4 on (368, an exact move of 9 cycles a tile away from his middle, stopped by the roof's edge),
//   lands 6 on (785) and takes 16..33 8 on; players step a tile back and return once it has gone. His next attack
//   comes 10..17 after it. Rocks fall every 15..30 ticks: 11 on roof tiles, 1435 from the tile (-1, -1) on the map,
//   start 90..106, end 185 / 215 / 245 / 275, its shadow by end with delay start - 90.
// - The lightning as Dawn comes back (Dusk 7855 7792, Dawn 7853 7772): 8 of 1416 and 8 of 1424, two each at delays
//   0 / 30 / 60 / 90, one on the player's tile (wiki); a strike hurts within one tile from 3 + delay / 30 ticks on
//   through +9, so he steps clear before +3; Dusk 8758 6 ticks after the last can hurt.
// - Phase 3 (a ranged player, shooting Dawn from beside Dusk): Dawn (7884) attacks every 6 ticks, 3 off Dusk (7883,
//   slashing 7785 when the player is in his reach, takes nothing); the player flicks Protect from Melee on Dusk's
//   swing and Protect from Missiles a tick after (wiki). Her ranged pair (7770: 1444 at cycles 30 and 60, flight by
//   the gap from her footprint, slope 0, progress 0; first 8, second 0..(0..8), prayed 0); one attack in 8 the stone
//   ball (7771, 1445 to a tile within 2 of him, its shadow and 160 there); every 16th her energy spheres (7771, three
//   1437 from her SW + (0, 1) on the map, end 45 + 10 a tile): each grows 10 ticks a size (1437 / 1439 / 1441),
//   the player absorbs one from beside it (it flies to him, 1438 / 1440 / 1442 on him), one left 30 ticks flies to Dawn
//   and heals her 90.
// - Phase 4 (a melee player): he attacks every 6 ticks, switching between a slash (7800, max 26) and ranged (7801: two
//   1444 leaving at cycles 30 and 60, ending 40 cycles on in reach, heights 50 -> 31; the first a fixed 13, 6 through
//   Protect from Missiles, the second 0..13) 1 in 3 while the player prays against his style, which he does from the
//   tick after each attack. His prison (7799 on an attack slot): 3 ticks on the player is pulled (seq 1157, an exact
//   move of 59 cycles) to a cell at least 3 tiles out and held 2 ticks; the 5 x 5 ring burns (1434 on 15 tiles, one
//   side tile open) 2 ticks after the pull and the 3 x 3 cell 6 after; he walks out through the gap and round the
//   ring. His next attack comes 15 ticks after the pull.
//
// Scene tiles, viewed from the north: x = 1696 - map x, y = map y - 4581. Roof: x -8..7, y -14..1, plus the north bay
// row y 2 at x -2..1. Dusk's 6 x 6 is x -3..2, y -6..-1; his 4 x 4 forms x -2..1, y -5..-2. Dawn stands at map
// (1701..1704, 4576..4579), x -8..-5, y -5..-2 (east of him: Dusk holds the stage's middle, never her return tile).

const D = {
	speed: 6,
	npc: { p2: 7882, p3: 7883, glide: 7855, dawnP3: 7884, dawnFly: 7853 },
	seq: {
		melee: 7800,
		ranged: 7801,
		prison: 7799,
		p2Slash: 7786,
		p2Sweep: 7788,
		p3Slash: 7785,
		forcefield: 7802,
		lightning: 7792,
		lightningEnd: 8758,
		dawnRanged: 7770,
		dawnStone: 7771,
		dawnLightning: 7772,
	},
	player: { pulled: 1157, blind: 7208, knock: 368, land: 785 },
	orb: { id: 1444, starts: [30, 60], startHeight: 50, endHeight: 31 },
	dusk: { max: 26, prayed: 5, orbFirst: 13, orbPrayed: 6, p2Max: 15, p2Prayed: 3 },
	dawn: { orbFirst: 8 },
	prison: { pull: 3, exact: 59, ring: 2, burn: 6, fire: 1434, next: 15 },
	cell: [5, -2],
	forcefield: { check: 3, knock: 4, land: 6, hit: 8, min: 16, max: 33, cyclesPerTile: 9 },
	rock: { id: 1435, count: 11, startMin: 90, startMax: 106, ends: [185, 215, 245, 275], shadows: [1449, 1889, 1890, 1938] },
	lightning: { spots: [1416, 1424], delays: [0, 30, 60, 90], from: 3, to: 9 },
	stone: { id: 1445, ends: [65, 75, 85, 95, 105, 115, 125, 135], shadows: [1446, 1447, 1448], hit: 160 },
	sphere: { spots: [1437, 1439, 1441], absorbed: [1438, 1440, 1442], locs: [31678, 31679, 31680], grow: 10, life: 30, heal: 90 },
};

const BIG = { x0: -3, x1: 2, y0: -6, y1: -1 };
const SMALL = { x0: -2, x1: 1, y0: -5, y1: -2 };
const DAWN = { x0: -8, x1: -5, y0: -5, y1: -2 };
// The scene tile Dawn's 4 x 4 is centred on, and her south-west tile on the map in scene tiles.
const DAWN_AT = [-6, -3];
const DAWN_SW = [-5, -5];
// Dusk's footprint per form, for the checks (tools/test-recap-fights.mjs, test-recap-grotesque-guardians.mjs).
export const GG_FOOT = { 7888: BIG, 7855: BIG, 7882: SMALL, 7883: SMALL };
export const GG_DAWN = DAWN;

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const inBox = (b, [x, y]) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
// Tiles between a tile and a footprint (0 = on it, 1 = beside it, diagonals too).
const gapTo = (b, [x, y]) => Math.max(x < b.x0 ? b.x0 - x : x > b.x1 ? x - b.x1 : 0, y < b.y0 ? b.y0 - y : y > b.y1 ? y - b.y1 : 0);
// Melee reach: a tile sharing a side with the footprint.
const reaches = (b, t) => gapTo(b, t) === 1 && ((t[0] >= b.x0 && t[0] <= b.x1) || (t[1] >= b.y0 && t[1] <= b.y1));
export const onRoof = ([x, y]) => x >= -8 && x <= 7 && y >= -14 && (y <= 1 || (y === 2 && x >= -2 && x <= 1));
export const ggReach = reaches;
export const ggInside = inBox;
export const ggArea = { x0: -8, x1: 7, y0: -14, y1: 2 };
const ROOF = [];
for (let y = -14; y <= 2; y++) for (let x = -8; x <= 7; x++) if (onRoof([x, y])) ROOF.push([x, y]);
const mod = (t, loop) => ((t % loop) + loop) % loop;

// The shortest walk (the game's pathing: a diagonal only with both sides open) between two tiles off `blocked`.
function route(from, to, blocked) {
	const k = ([x, y]) => `${x},${y}`;
	const open = t => onRoof(t) && !blocked(t);
	const prev = new Map([[k(from), null]]);
	const queue = [from];
	while (queue.length) {
		const c = queue.shift();
		if (same(c, to)) break;
		for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
			const n = [c[0] + dx, c[1] + dy];
			if (prev.has(k(n)) || !open(n)) continue;
			if (dx && dy && (!open([c[0] + dx, c[1]]) || !open([c[0], c[1] + dy]))) continue;
			prev.set(k(n), c);
			queue.push(n);
		}
	}
	if (!prev.has(k(to))) return null;
	const path = [];
	for (let c = to; !same(c, from); c = prev.get(k(c))) path.unshift(c);
	return path;
}
// The scene's own step toward a tile (diagonal first), to keep a run's two tiles on the route.
const naive = (a, b) => [a[0] + Math.sign(b[0] - a[0]), a[1] + Math.sign(b[1] - a[1])];

// Walks `path` from tick t0 (one move a tick, two tiles a tick running where the scene's own step agrees), noting the
// tile per tick in `pos`; returns the tick he stands on its last tile.
function walk(steps, pos, loop, path, t0, run) {
	let t = t0;
	let cur = pos[mod(t0 - 1, loop)];
	for (let i = 0; i < path.length; ) {
		const two = run && i + 1 < path.length && same(naive(cur, path[i + 1]), path[i]) && same(naive(path[i], path[i + 1]), path[i + 1]);
		const to = two ? path[i + 1] : path[i];
		steps.push({ at: mod(t, loop), actor: 'me', move: { to, run: !!run, click: i === 0 } });
		cur = to;
		i += two ? 2 : 1;
		pos[mod(t, loop)] = cur;
		t++;
	}
	return t - 1;
}
// Holds `pos` on its tile from tick `from` (each tick takes the tile before it) up to `to` (inclusive), wrapping.
const hold = (pos, loop, from, to) => {
	for (let t = from; t <= to; t++) pos[mod(t, loop)] = pos[mod(t - 1, loop)];
};

// His swings on `foe`, every `speed` from `first`, skipping ticks `idle` says, never closer than `speed` over the wrap.
function swings(steps, r, p, K, loop, first, idle, foe = 'boss', amount) {
	for (let t = first; t <= loop - p.speed + first && t < loop + first; ) {
		if (idle(mod(t, loop))) {
			t++;
			continue;
		}
		K.attack(steps, r, p, mod(t, loop), loop, { foe, ...(amount !== undefined ? { amount } : {}) });
		t += p.speed;
	}
}

// A two-orb ranged attack from `who` landing on the player; `prayedAt(tick)` = Protect from Missiles up then.
function orbs(steps, r, loop, who, t, flight, first, secondMax, prayedAt, prayedFirst) {
	D.orb.starts.forEach((delay, i) => {
		const end = delay + flight;
		steps.push({
			at: t,
			actor: who,
			projectile: { id: D.orb.id, to: 'me', ticks: Math.ceil(end / 30), delay, cycles: end, startHeight: D.orb.startHeight, endHeight: D.orb.endHeight, slope: 0, progress: 0 },
		});
		const land = mod(t + Math.floor(end / 30), loop);
		const prayed = prayedAt(land);
		const amount = i === 0 ? (prayed ? prayedFirst : first) : prayed && prayedFirst === 0 ? 0 : int(r, 0, int(r, 0, prayed ? prayedFirst : secondMax));
		steps.push({ at: land, actor: 'me', ...(who === 'boss' ? {} : { by: who }), hit: { amount } });
	});
}
// Dawn's orb flight by the gap from her footprint (data.ts orbFlight).
const dawnFlight = gap => (gap <= 2 ? 15 : gap <= 4 ? 25 : gap === 5 ? 30 : gap <= 7 ? 40 : gap <= 9 ? 50 : 60);

// ---- Phase 4: style switching, and his prison ----
function phase4(steps, r, o, K) {
	const p = K.profileOf(o);
	const loop = 48;
	const prison = r() < 0.6;
	const home = [prison ? 2 : int(r, -2, 2), 0];
	const pos = Array(loop).fill(home);
	const turns = [];
	for (let t = int(r, 0, 5); t < loop; t += D.speed) turns.push(t);
	let busy = () => false;
	let pullAt = -1;
	if (prison) {
		const cast = turns[int(r, 0, 1)];
		const P = cast + D.prison.pull;
		pullAt = P;
		const [cx, cy] = D.cell;
		const gap = [cx, cy + 2];
		steps.push({ at: cast, actor: 'boss', seq: D.seq.prison });
		steps.push({ at: P, actor: 'me', seq: D.player.pulled });
		steps.push({ at: P, actor: 'me', move: { to: D.cell, click: false, exact: D.prison.exact } });
		pos[P] = D.cell;
		hold(pos, loop, P + 1, P + 2);
		const ring = [];
		for (let x = cx - 2; x <= cx + 2; x++)
			for (let y = cy - 2; y <= cy + 2; y++) {
				const edge = Math.max(Math.abs(x - cx), Math.abs(y - cy)) === 2;
				if (edge && !same([x, y], gap)) ring.push([x, y]);
				if (edge && !same([x, y], gap)) steps.push({ at: P + D.prison.ring, mapAnim: { id: D.prison.fire, at: [x, y], height: 0 } });
				if (!edge) steps.push({ at: P + D.prison.burn, mapAnim: { id: D.prison.fire, at: [x, y], height: 0 } });
			}
		// Held 2 ticks, then out through the gap and round the ring (never through its flames) to his place by Dusk.
		const fire = t => ring.some(f => same(f, t)) || inBox(BIG, t);
		const out = [[cx, cy + 1], gap, [cx, cy + 3]];
		const back = route(out.at(-1), home, fire);
		const done = walk(steps, pos, loop, [...out, ...back], P + 3, true);
		busy = t => t >= cast + 2 && t <= done + 1;
		// The turns between the cast and his next attack 15 after the pull drop out (both on the 6-tick grid).
		for (let i = turns.length - 1; i >= 0; i--) if (turns[i] > cast && turns[i] < P + D.prison.next) turns.splice(i, 1);
	}
	// His style per attack: 1 in 3 a switch, as the player always prays against the style he used last (the tick
	// after each attack); round the loop, so the first attack is prayed by the last one's prayer.
	const attacks = turns.filter(t => t !== pullAt - D.prison.pull);
	const styles = [];
	let style = r() < 0.5 ? 'melee' : 'ranged';
	for (let i = 0; i < attacks.length; i++) {
		if (i && r() < 1 / 3) style = style === 'melee' ? 'ranged' : 'melee';
		styles.push(style);
	}
	const prayerOf = s => (s === 'melee' ? 'melee' : 'missiles');
	attacks.forEach((t, i) => {
		const s = styles[i];
		const prev = styles[(i + styles.length - 1) % styles.length];
		const prayed = s === prev;
		if (s === 'melee') {
			steps.push({ at: t, actor: 'boss', seq: D.seq.melee });
			steps.push({ at: t, actor: 'me', hit: { amount: prayed ? int(r, 0, D.dusk.prayed) : int(r, 0, D.dusk.max) } });
		} else {
			steps.push({ at: t, actor: 'boss', seq: D.seq.ranged });
			orbs(steps, r, loop, 'boss', t, 40, D.dusk.orbFirst, D.dusk.orbFirst, () => prayed, D.dusk.orbPrayed);
		}
		if (!prayed) steps.push({ at: mod(t + 1, loop), actor: 'me', overhead: prayerOf(s) });
	});
	// Only melee hurts him (his stone armour takes every ranged or magic hit for nothing).
	swings(steps, r, p, K, loop, int(r, 0, p.speed - 1), busy, 'boss', o.style === 'melee' ? undefined : 0);
	const open = prison ? Math.max(0, pullAt - D.prison.pull - int(r, 1, 3)) : int(r, 0, 10);
	return {
		loop,
		start: home,
		// The prayer the loop ends on (a switch after an attack on its last tick comes on tick 0).
		overhead: steps.filter(s => s.actor === 'me' && s.overhead).sort((a, b) => a.at - b.at).at(-1)?.overhead ?? prayerOf(styles[0]),
		sceneStart: open,
		// The camera keeps him, the player and the prison's flames in view (the cell is beside him).
		...(prison ? { follow: { actors: ['me', 'boss'], margin: 0.12, size: [0.3, 0.45], marks: 3 } } : {}),
	};
}

// ---- Phase 2: Dusk alone, his forcefield and the falling rocks ----
function phase2(steps, r, o, K) {
	const p = K.profileOf(o);
	// Now and then the player is caught by the forcefield (wiki: blinded and knocked back).
	const caught = r() < 0.25;
	const g = caught ? int(r, 12, 14) : pick(r, [10, 10, 11, 12, 12, 13]);
	const loop = 7 * D.speed + g;
	const F = int(r, 3, 8);
	const home = [int(r, -2, 1), -1];
	const pos = Array(loop).fill(home);
	steps.push({ at: 0, actor: 'boss', form: D.npc.p2 });
	steps.push({ at: F, actor: 'boss', seq: D.seq.forcefield });
	for (let k = 0; k < 7; k++) {
		const t = mod(F + g + k * D.speed, loop);
		steps.push({ at: t, actor: 'boss', seq: r() < 0.7 ? D.seq.p2Slash : D.seq.p2Sweep });
		steps.push({ at: t, actor: 'me', hit: { amount: int(r, 0, D.dusk.p2Prayed) } });
	}
	let free;
	if (!caught) {
		// One tile back as he starts it, back beside him once it has gone.
		walk(steps, pos, loop, [[home[0], 0]], F + 1, false);
		hold(pos, loop, F + 2, F + 4);
		walk(steps, pos, loop, [home], F + 5, false);
		free = F + 6;
	} else {
		const FF = D.forcefield;
		const to = [home[0], 2];
		const tiles = to[1] - home[1];
		steps.push({ at: F + FF.check, actor: 'me', seq: D.player.blind });
		steps.push({ at: F + FF.knock, actor: 'me', seq: D.player.knock });
		steps.push({ at: F + FF.knock, actor: 'me', move: { to, click: false, exact: FF.cyclesPerTile * tiles } });
		pos[F + FF.knock] = to;
		hold(pos, loop, F + FF.knock + 1, F + FF.hit);
		steps.push({ at: F + FF.land, actor: 'me', seq: D.player.land });
		steps.push({ at: F + FF.hit, actor: 'me', hit: { amount: int(r, FF.min, FF.max) } });
		const back = [];
		for (let y = to[1] - 1; y >= home[1]; y--) back.push([home[0], y]);
		free = walk(steps, pos, loop, back, F + FF.hit + 1, true) + 1;
	}
	// His swings between the forcefields (none from its tick until he is back beside Dusk).
	const busy = t => mod(t - F, loop) < free - F;
	swings(steps, r, p, K, loop, free, busy, 'boss', o.style === 'melee' ? undefined : 0);
	// Two volleys of rocks 15..30 ticks apart either way round the loop; none lands by the player or on Dusk.
	const v1 = F + int(r, 1, 3);
	const v2 = v1 + int(r, Math.max(15, loop - 30), 30);
	for (const v of [v1, v2]) {
		const used = [];
		for (const tile of shuffle(r, ROOF)) {
			if (used.length === D.rock.count) break;
			if (inBox(SMALL, tile)) continue;
			used.push(tile);
		}
		for (const tile of used) {
			const start = int(r, D.rock.startMin, D.rock.startMax);
			const k = int(r, 0, D.rock.ends.length - 1);
			const end = D.rock.ends[k];
			const land = mod(v + Math.floor(end / 30), loop);
			if (cheb(pos[land], tile) <= 1 || cheb(pos[mod(land - 1, loop)], tile) <= 1) continue;
			const at = mod(v, loop);
			steps.push({ at, projectile: { id: D.rock.id, from: [tile[0] + 1, tile[1] - 1], to: tile, ticks: Math.ceil(end / 30), delay: start, cycles: end, startHeight: 200, endHeight: 2, slope: 0, progress: 0 } });
			steps.push({ at, mapAnim: { id: D.rock.shadows[k], at: tile, height: 0, delay: start - D.rock.startMin } });
		}
	}
	return { loop, start: home, overhead: 'melee', sceneStart: Math.max(0, F - int(r, 1, 2)) };
}

// ---- The lightning as Dawn comes back (both out of reach of attacks) ----
function lightning(steps, r, o) {
	const loop = 20;
	const C = 2;
	const home = [int(r, -2, 2), 0];
	const pos = Array(loop).fill(home);
	steps.push({ at: 0, actor: 'boss', form: D.npc.glide });
	steps.push({ at: C, actor: 'boss', seq: D.seq.lightning });
	steps.push({ at: C, actor: 'dawn', seq: D.seq.dawnLightning });
	const blocked = t => inBox(BIG, t) || inBox(DAWN, t);
	// A tile two out from his own, clear of every strike, reached before the first one hurts.
	const safe = shuffle(r, ROOF.filter(t => cheb(t, home) === 2 && !blocked(t) && route(home, t, blocked)?.length === 2))[0];
	const strikes = [home];
	for (const t of shuffle(r, ROOF)) {
		if (strikes.length === 16) break;
		if (blocked(t) || cheb(t, safe) <= 1 || strikes.some(s => same(s, t))) continue;
		strikes.push(t);
	}
	const L = D.lightning;
	const order = shuffle(r, strikes.slice(1));
	order.unshift(home);
	let i = 0;
	for (const spot of L.spots)
		for (const delay of L.delays)
			for (let k = 0; k < 2; k++) steps.push({ at: C, mapAnim: { id: spot, at: order[i++], height: 0, delay } });
	// (The first strike, delay 0, is on his tile.)
	const there = walk(steps, pos, loop, route(home, safe, blocked), C + 1, true);
	hold(pos, loop, there + 1, C + L.to);
	steps.push({ at: C + L.to, actor: 'boss', seq: D.seq.lightningEnd });
	walk(steps, pos, loop, route(safe, home, blocked), C + L.to + 1, false);
	return { loop, start: home, sceneStart: 0, actors: [{ id: 'dawn', npc: D.npc.dawnFly, at: DAWN_AT, face: 'me' }] };
}
// Seeded shuffle (Fisher-Yates) for the stages that need no kit.
function shuffle(r, list) {
	const a = [...list];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

// ---- Phase 3: Dawn's spheres, orbs and stone balls, the player shooting her from beside Dusk ----
function phase3(steps, r, o, K) {
	const p = K.profileOf(o);
	const loop = 96;
	const home = pick(r, [[-3, -2], [-3, -3], [-2, -1], [-1, -1]]);
	const pos = Array(loop).fill(home);
	const blocked = t => inBox(SMALL, t) || inBox(DAWN, t);
	steps.push({ at: 0, actor: 'boss', form: D.npc.p3 });
	steps.push({ at: 0, actor: 'me', face: 'dawn' });
	const D0 = int(r, 0, 5);
	const A0 = D0 + 3;
	// Her spheres on one of her 16 attack slots (the 16th after the last).
	const V = A0 + D.speed * int(r, 0, 2);
	steps.push({ at: V, actor: 'dawn', seq: D.seq.dawnStone });
	const source = [DAWN_SW[0], DAWN_SW[1] + 1];
	const near = shuffle(r, ROOF.filter(t => cheb(t, home) >= 2 && cheb(t, home) <= 4 && !blocked(t) && route(home, t, blocked)));
	// (The roof's back rows, y -10 and beyond, are lost in the stage's fog: the other two land in front of them.)
	const far = shuffle(r, ROOF.filter(t => !blocked(t) && t[1] >= -9 && cheb(t, home) > 4 && cheb(t, source) >= 2));
	const tiles = [near[0], ...far.slice(0, 2)];
	const spheres = tiles.map(tile => {
		const end = 45 + 10 * cheb(source, tile);
		steps.push({ at: V, projectile: { id: D.sphere.spots[0], from: source, to: tile, ticks: Math.ceil(end / 30), delay: 30, cycles: end, startHeight: 50, endHeight: 0, slope: 0, progress: 0 } });
		return { tile, born: V + Math.ceil(end / 30), gone: null };
	});
	// He walks beside the near one and absorbs it, then back to his place.
	const s0 = spheres[0];
	const besides = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => [s0.tile[0] + dx, s0.tile[1] + dy]).filter(t => onRoof(t) && !blocked(t));
	const there = besides.map(t => route(home, t, blocked)).filter(Boolean).sort((a, b) => a.length - b.length)[0];
	const leave = s0.born + int(r, 1, 4);
	const arrive = walk(steps, pos, loop, there, leave, false);
	const absorbAt = arrive + 1;
	s0.gone = absorbAt;
	hold(pos, loop, arrive + 1, absorbAt);
	const back = walk(steps, pos, loop, route(there.at(-1), home, blocked), absorbAt + 1, false);
	// A sphere on the floor is a loc whose model the game picks by varbit (31686..31688 -> 31678 / 31679 / 31680, small to
	// large): the scene shows each size's loc in turn.
	const locs = [];
	spheres.forEach((s, i) => {
		const end = s.gone ?? s.born + D.sphere.life;
		const size = Math.min(2, Math.floor((end - s.born) / D.sphere.grow));
		for (let k = 0; k <= size; k++) {
			const id = `sphere${i}_${k}`;
			locs.push({ id, loc: D.sphere.locs[k], at: s.tile, hidden: true, fit: false });
			steps.push({ at: mod(s.born + k * D.sphere.grow, loop), show: [id] });
			steps.push({ at: mod(k < size ? s.born + (k + 1) * D.sphere.grow : end, loop), hide: [id] });
		}
		if (s.gone) {
			steps.push({ at: mod(end, loop), projectile: { id: D.sphere.spots[size], from: s.tile, to: 'me', ticks: 1, delay: 0, cycles: 30, startHeight: 0, endHeight: 31, slope: 0, progress: 0 } });
			steps.push({ at: mod(end, loop), actor: 'me', spot: { id: D.sphere.absorbed[size], height: 124, delay: 30 } });
		} else {
			// Fully grown: it flies to Dawn and heals her.
			const fly = Math.max(75, Math.min(165, 15 + 15 * cheb(s.tile, DAWN_SW)));
			steps.push({ at: mod(end, loop), projectile: { id: D.sphere.spots[2], from: s.tile, to: 'dawn', ticks: Math.ceil(fly / 30), delay: 0, cycles: fly, startHeight: 0, endHeight: 50, slope: 0, progress: 0 } });
			steps.push({ at: mod(end, loop), actor: 'dawn', spot: { id: D.sphere.absorbed[2], height: 200, delay: fly } });
			steps.push({ at: mod(end + Math.ceil(fly / 30), loop), actor: 'dawn', hit: { amount: D.sphere.heal, kind: 'heal' } });
		}
	});
	// Prayers: Protect from Melee on Dusk's swing, Protect from Missiles a tick after (now and then late, on the tick
	// before her second orb lands); his prayer at a landing is read off these.
	const flicks = [];
	for (let t = D0; t < loop; t += D.speed) {
		flicks.push([t, 'melee']);
		flicks.push([mod(t + (r() < 1 / 6 ? 5 : 1), loop), 'missiles']);
	}
	flicks.sort((a, b) => a[0] - b[0]);
	for (const [t, pr] of flicks) steps.push({ at: t, actor: 'me', overhead: pr });
	const prayerAt = t => {
		let cur = flicks.at(-1)[1];
		for (const [ft, pr] of flicks) if (ft <= t) cur = pr;
		return cur;
	};
	const moving = t => (t >= leave - 1 && t <= arrive + 1) || (t >= absorbAt && t <= back + 1);
	// Dusk swings when the player is in his reach.
	for (let t = D0; t < loop; t += D.speed) {
		if (!reaches(SMALL, pos[t])) continue;
		steps.push({ at: t, actor: 'boss', seq: D.seq.p3Slash });
		steps.push({ at: t, actor: 'me', hit: { amount: prayerAt(t) === 'melee' ? int(r, 0, D.dusk.p2Prayed) : int(r, 0, D.dusk.p2Max) } });
	}
	// Dawn's attacks: her ranged pair, or one in 8 the stone ball (at a tile two from the player: it misses him).
	for (let t = A0; t < loop; t += D.speed) {
		if (t === V) continue;
		const me = pos[t];
		// (Never while he walks to a sphere: the tile two from him is picked where he stands until it lands.)
		if (r() < 1 / 8 && ![0, 1, 2, 3, 4, 5].some(k => moving(t + k))) {
			const target = shuffle(r, ROOF.filter(x => cheb(x, me) === 2 && !blocked(x)))[0];
			const end = pick(r, D.stone.ends);
			const at = Math.ceil(end / 30);
			steps.push({ at: t, actor: 'dawn', seq: D.seq.dawnStone });
			steps.push({ at: t, actor: 'dawn', projectile: { id: D.stone.id, to: target, ticks: at, delay: 30, cycles: end, startHeight: 50, endHeight: 31, slope: 0, progress: 0 } });
			steps.push({ at: t, mapAnim: { id: D.stone.shadows[Math.min(2, Math.max(0, at - 3))], at: target, height: 0 } });
			steps.push({ at: t, mapAnim: { id: D.stone.hit, at: target, height: 124, delay: end } });
			continue;
		}
		steps.push({ at: t, actor: 'dawn', seq: D.seq.dawnRanged });
		orbs(steps, r, loop, 'dawn', t, dawnFlight(gapTo(DAWN, me)), D.dawn.orbFirst, D.dawn.orbFirst, land => prayerAt(land) === 'missiles', 0);
	}
	// He shoots Dawn while he stands still (not on a step or the tick after one).
	swings(steps, r, p, K, loop, int(r, 0, p.speed - 1), moving, 'dawn');
	return {
		loop,
		start: home,
		overhead: prayerAt(loop - 1),
		sceneStart: Math.max(0, V - int(r, 1, 3)),
		actors: [{ id: 'dawn', npc: D.npc.dawnP3, at: DAWN_AT, face: 'me' }],
		locs,
	};
}

export function grotesqueGuardiansFight(steps, r, o, slot, K) {
	// The stretch: a melee player fights Dusk (phase 2 or 4) or dodges the lightning; a ranged one shoots Dawn in
	// phase 3 or dodges the lightning.
	const x = r();
	const stage = o.style === 'melee' ? (x < 0.4 ? phase4 : x < 0.8 ? phase2 : lightning) : x < 0.7 ? phase3 : lightning;
	const f = stage(steps, r, o, K);
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= f.loop || steps[j].at < 0) steps[j] = { ...steps[j], at: mod(steps[j].at, f.loop) };
	return f;
}
