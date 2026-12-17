// The Moons of Peril on the recap's boss cards: one moon a showing (Blood, Blue or Eclipse), a random stage of her
// whole cycle, on the game's clock (sim moons/data.ts, specials.ts, docs/bosses/moons.md; numbers there are from
// recordings).
//
// A cycle is two blocks and two specials. A block: Eyatlalli's glyph (13015, 2 x 2, 10981 as it appears) lights a sigil
// beside her and the player stands on it; she attacks 9 ticks after it appears and every 6 after, six times (her combo
// seq: Blood 11004, Blue 11014, Eclipse 11023), three typeless hits landing 1, 2 and 3 ticks on (up to 4, 8 and 20; a
// 0 makes the rest 0; the Blood Moon heals 1x and 2x the first two and 30 + up to the third 2 ticks after each); the
// glyph moves to the next sigil 18 and 30 ticks in. The first block's sigils are the three on her waning side, the
// second's the three on her waxing side; between them come her new-moon and full-moon specials:
// - Blood: the jaguars (8 at the sigils' backs, 9094, a ninth glyph on one sigil, her 11000 every 6 ticks from a tick
//   on, 15 drained; the 7 x 7 ring round her floods with blood (51046) for 5 ticks every 6 from 5 ticks on, hurting
//   whoever stands in it 2 ticks in; each jaguar swings (12491) at its glyph every 6 from 8 ticks on, landing a tick
//   later; death 12492 43 ticks on) and the rain (11000 and a shove onto the floor, moonfire 51054 round the room for
//   27 ticks, she leaves (11003) 5 ticks on and is gone 2 later, blood pools fall a tick at a time for 20 ticks, 5
//   ticks each, hurting 2 ticks in, and she comes back (11002) 23 ticks after the shove).
// - Blue: the frost storm (moonfire rows 51053, 11007 with 2783, a shove behind her, both braziers out 4 ticks on,
//   storms (13027) walking the room a tile a tick, the player relighting the braziers (811), her heals of 10 a brazier
//   left out every 10 ticks from 7 on) and the weapon freeze (three ice blocks 13025, 2754 on him and his weapon
//   flying into one (2756), 11012 and gone, an ice floor round each block every 8 ticks (2769, shattering 2771 3 ticks on) while he punches
//   his block 8 at a time to 72 (11032 and the weapon back), she comes back (11011) 49 ticks after the blocks).
// - Eclipse: the searing rays (the Moon Shield 13020 walking the ring round her, 11018 with 2784 every 3 ticks, the
//   player behind the shield) and the clones (a shove into her middle, 11021 and gone, five rounds of three clones 3
//   tiles round him, each swinging (11022) 3 ticks after it appears and parried with a swing back).
//
// Scene tiles: her room seen from the north (where the player enters), her def a single tile in the middle of her
// 5 x 5: offset (dx, dy) from her south-west tile is scene [2 - dx, dy - 3]; a 2 x 2 or 3 x 3 prop stands on its
// south-west tile. The Blood Moon is the ring slot (her arena); the Blue and Eclipse Moons are her form changed
// (sim `form`) on their own rooms (a real place).

const S = (dx, dy) => [2 - dx, dy - 3];
// The tiles the player uses (tools/test-recap-fights.mjs): her room.
export const moonsArea = { x0: -16, x1: 16, y0: -12, y1: 12 };
const MOONS = {
	blood: { npc: 13011, sw: [1390, 9630], combo: 11004, magic: 11000, appear: 11002, disappear: 11003 },
	blue: { npc: 13013, sw: [1438, 9678], combo: 11014, magic: 11007, appear: 11011, disappear: 11012 },
	eclipse: { npc: 13012, sw: [1486, 9630], combo: 11023, rays: 11018, magic: 11017, appear: 11020, disappear: 11021 },
};
const M = {
	first: 9,
	speed: 6,
	attacks: 6,
	glyphMoves: [18, 30],
	chain: [4, 8, 20],
	glyph: { npc: 13015, spawn: 10981 },
	waning: [[3, 5], [5, 3], [5, 0]],
	waxing: [[0, -2], [-2, 0], [-2, 3]],
	// Last attack -> special, special -> next block's glyph (data.ts CYCLE).
	cycle: {
		blood: [[5, 45], [6, 22]],
		blue: [[4, 55], [5, 50]],
		eclipse: [[3, 49], [3, 54]],
	},
	shove: { seq: 9799, spot: 245, cycles: 60 },
	jaguar: {
		npc: 13021,
		at: { '3,5': [3, 7], '5,3': [7, 3], '5,0': [7, 0], '0,-2': [0, -4], '-2,0': [-4, 0], '-2,3': [-4, 3], '0,5': [0, 7], '3,-2': [3, -4] },
		spawn: 9094, melee: 12491, death: 12492, drain: 15, magicTimes: 7, poolFirst: 5, poolEvery: 6, pools: 7, poolLife: 5, poolHit: 2, poolMax: 6,
		attackFirst: 8, attacks: 6, attackMax: 9, glyphEnd: 41, deathAt: 43, gone: 47,
	},
	pool: 51046,
	rain: { counts: [25, 25, 0, 25, 16, 14, 6, 22, 19, 18, 1, 22, 16, 14, 8, 20, 16, 19, 4, 20], min: -5, max: 9, fire: 51054, fireMin: -6, fireMax: 10, fireAt: 1, fireLife: 27, leave: 5, hide: 2, poolsFrom: 4, life: 5, hitAge: 2, max: 9, appear: 23 },
	storm: {
		fire: 51053, fireRows: [-6, 10], fireMin: -5, fireMax: 9, fireLife: 64, at: 2, spot: 2783, shove: [2, -1], proj: 2780, out: 4,
		braziers: [{ sw: [-13, 1], rot: 3 }, { sw: [15, 1], rot: 1 }], lit: 51052, unlit: 51051, light: 811, healFirst: 7, healEvery: 10, heals: 5, healPer: 10,
		npc: 13027, south: -7, north: 11, hit: [3, 6],
		// Spawns (ticks after the storm, dx, dy, step dy), the first ones of A t727 that show while the card is up.
		spawns: [[0, 7, -6, 1], [0, 12, 9, -1], [0, -10, 6, -1], [1, -5, 10, -1], [4, -7, -5, 1], [7, -2, -6, 1], [7, 9, 10, -1], [8, -10, 6, -1], [8, 5, 10, -1], [10, -6, 10, -1], [12, 6, 8, -1], [13, -7, -5, 1], [15, 5, 10, -1], [16, 11, 1, -1], [16, -6, 10, -1], [17, -10, 6, -1], [17, 12, 7, -1], [18, -2, -6, 1], [18, 9, 10, -1]],
	},
	freeze: {
		npc: 13025, blocks: [[-4, 0], [5, -2], [3, 7]], proj: 2756, impact: 2754, take: 2, disappear: 4, hide: 2, punch: { seq: 422, dmg: 8, hp: 72, speed: 4 }, crack: 11032,
		waveFirst: 6, waveEvery: 8, waves: 6, spawn: 2769, shatter: 2771, shatterAfter: 3, max: 10, explode: 11035, explodeAt: 49, appear: 49,
		shapes: [
			[[-3, 0], [-3, 1], [-2, 0], [-2, 1], [-1, -1], [-1, 0], [-1, 1], [-1, 2], [0, -3], [0, -2], [0, -1], [0, 2], [0, 3], [0, 4], [1, -3], [1, -2], [1, -1], [1, 2], [1, 3], [1, 4], [2, -1], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [4, 0], [4, 1]],
			[[-3, -3], [-3, -2], [-3, -1], [-3, 2], [-3, 3], [-3, 4], [-2, -3], [-2, -2], [-2, -1], [-2, 2], [-2, 3], [-2, 4], [-1, -3], [-1, -2], [-1, -1], [-1, 0], [-1, 1], [-1, 2], [-1, 3], [-1, 4], [0, -1], [0, 2], [1, -1], [1, 2], [2, -3], [2, -2], [2, -1], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [3, -3], [3, -2], [3, -1], [3, 2], [3, 3], [3, 4], [4, -3], [4, -2], [4, -1], [4, 2], [4, 3], [4, 4]],
		],
		ringOdds: 34 / 93,
	},
	rays: { npc: 13020, start: [5, -2], spawn: 10973, gone: 10975, shove: [5, -3], shoveAt: 2, legs: [[10, [-1, 0]], [20, [0, 1]], [30, [1, 0]], [40, [0, -1]]], legSteps: 7, first: 10, every: 3, count: 13, spot: 2784, end: 46 },
	clones: { npc: 13012, centre: [2, 2], shoveAt: 2, disappear: 4, hide: 2, first: 6, every: 9, per: 3, between: 2, rounds: 5, melee: 11022, land: 4, vanish: 5, gone: 7, dirs: [[0, 3], [3, 3], [3, 0], [3, -3], [0, -3], [-3, -3], [-3, 0], [-3, 3]] },
};
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
// Her 5 x 5 in offsets 0..4.
const inMoon = ([dx, dy]) => dx >= 0 && dx <= 4 && dy >= 0 && dy <= 4;
// Scene tile -> offset.
const O = ([x, y]) => [2 - x, y + 3];
// A glyph's tile beside her (melee reach of the 5 x 5) and its outer tile (off the 7 x 7 ring).
const besideOf = ([gx, gy]) => [[gx, gy], [gx + 1, gy], [gx, gy + 1], [gx + 1, gy + 1]].find(([x, y]) => !inMoon([x, y]) && ((x >= 0 && x <= 4 && (y === 5 || y === -1)) || (y >= 0 && y <= 4 && (x === 5 || x === -1))));
// A scene tile in her melee reach (beside a side of her 5 x 5, not a corner).
const besideMoon = u => {
	const [dx, dy] = O(u);
	return !inMoon([dx, dy]) && ((dx >= 0 && dx <= 4 && (dy === 5 || dy === -1)) || (dy >= 0 && dy <= 4 && (dx === 5 || dx === -1)));
};
const outerOf = ([gx, gy]) => [[gx, gy], [gx + 1, gy], [gx, gy + 1], [gx + 1, gy + 1]].find(([x, y]) => x < -1 || x > 5 || y < -1 || y > 5);

// His walk from tile `from` at the end of tick a to tile `to` at the end of tick b (any tile when `to` is null), a tile
// a tick or two running, off every hazard he can, cheapest by `idle` (cost of standing on a tile at the end of a tick).
function walkBetween({ a, b, from, to, tiles, hazardAt, idle = () => 0 }) {
	const all = [...tiles];
	for (const u of [from, to]) if (u && !all.some(v => v[0] === u[0] && v[1] === u[1])) all.push(u);
	const n = all.length;
	const near = all.map(u => all.map((v, j) => [j, cheb(u, v)]).filter(([, d]) => d <= 2));
	const span = b - a;
	const cost = Array.from({ length: span + 1 }, () => new Float64Array(n).fill(Infinity));
	const back = Array.from({ length: span + 1 }, () => new Int32Array(n).fill(-1));
	const s = all.findIndex(u => u[0] === from[0] && u[1] === from[1]);
	cost[0][s] = 0;
	for (let t = 1; t <= span; t++)
		for (let i = 0; i < n; i++) {
			if (cost[t - 1][i] === Infinity) continue;
			for (const [j, d] of near[i]) {
				const c = cost[t - 1][i] + (d === 0 ? 0 : d === 1 ? 2 : 3) + (hazardAt(a + t + 1, all[j]) ? 1000 : 0) + idle(a + t, all[j]);
				if (c < cost[t][j]) {
					cost[t][j] = c;
					back[t][j] = i;
				}
			}
		}
	let j = to ? all.findIndex(u => u[0] === to[0] && u[1] === to[1]) : cost[span].indexOf(Math.min(...cost[span]));
	// Out of reach in time: as near as he gets.
	if (cost[span][j] === Infinity) j = cost[span].indexOf(Math.min(...cost[span]));
	const out = [];
	for (let t = span; t >= 1; t--) {
		out[t - 1] = all[j];
		j = back[t][j];
	}
	return out;
}

export function moonsFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const id = ['blood', 'blue', 'eclipse'][int(r, 0, 2)];
	const moon = MOONS[id];
	const [[nStart, nBlock], [fStart, fBlock]] = M.cycle[id];
	const block = M.first + M.speed * (M.attacks - 1);
	const loop = 2 * block + nStart + nBlock + fStart + fBlock;
	const wrap = t => ((t % loop) + loop) % loop;
	// The loop opens as the waning block's first glyph appears; each special starts `nStart` / `fStart` after a
	// block's last attack.
	const n0 = block + nStart;
	const b2 = n0 + nBlock;
	const f0 = b2 + block + fStart;
	const actors = [];
	const locs = [];
	const hits = [];
	// His tile at the end of each tick: set by the fight, walked between.
	const pos = new Array(loop).fill(null);
	const hold = (from, to, tile) => {
		for (let t = Math.max(0, from); t < to && t < loop; t++) pos[t] = tile;
	};
	if (id !== 'blood') steps.push({ at: 0, actor: 'boss', form: moon.npc });
	// She leaves with her disappear seq, is gone 2 ticks on and comes back on `back` (into the next loop: then gone
	// from its first tick).
	const away = (at, back) => {
		steps.push({ at, actor: 'boss', seq: moon.disappear }, { at: at + 2, hide: ['boss'] });
		if (back >= loop) steps.push({ at: 0, hide: ['boss'] });
		steps.push({ at: wrap(back), actor: 'boss', seq: moon.appear }, { at: wrap(back), show: ['boss'] });
	};

	// The blocks: the glyph on each sigil in turn, her combos, him on the sigil.
	let glyphN = 0;
	const glyphActor = (g, at, until) => {
		const gid = `glyph${glyphN++}`;
		actors.push({ id: gid, npc: M.glyph.npc, at: S(...g), hidden: true, fit: false });
		steps.push({ at, show: [gid] }, { at, actor: gid, seq: M.glyph.spawn });
		if (until < loop) steps.push({ at: until, hide: [gid] });
	};
	const combos = [];
	const onSigil = g => S(...(melee ? besideOf(g) : outerOf(g)));
	for (const [c0, sigils] of [
		[0, M.waning],
		[b2, M.waxing],
	]) {
		const moves = [c0, c0 + M.glyphMoves[0], c0 + M.glyphMoves[1], c0 + block + 1];
		// Two ticks to walk to each new sigil (the glyph hurts only from 3 ticks after it moves).
		sigils.forEach((g, i) => {
			glyphActor(g, moves[i], moves[i + 1]);
			hold(moves[i] + 2, moves[i + 1] + 1, onSigil(g));
		});
		for (let k = 0; k < M.attacks; k++) combos.push(c0 + M.first + k * M.speed);
	}
	const home = onSigil(M.waning[0]);
	for (const T of combos) {
		steps.push({ at: T, actor: 'boss', seq: moon.combo });
		let live = true;
		M.chain.forEach((max, i) => {
			const dmg = live && r() < 0.8 ? int(r, 1, max) : 0;
			live = live && dmg > 0;
			hits.push({ at: T + 1 + i, amount: dmg });
			if (id === 'blood' && dmg) steps.push({ at: wrap(T + 3 + i), actor: 'boss', hit: { amount: i < 2 ? dmg * (i + 1) : 30 + int(r, 0, dmg), kind: 'heal' } });
		});
	}
	const swingAt = [];
	const blockTicks = t => (t >= M.first - 1 && t < n0) || (t >= b2 + M.first - 1 && t < f0);

	const shoves = new Set();
	// A shove: the game's exact move with seq 9799 and 245.
	const shove = (at, to) => {
		steps.push({ at, actor: 'me', move: { to, exact: M.shove.cycles } }, { at, actor: 'me', seq: M.shove.seq, spot: { id: M.shove.spot, height: 124 } });
		pos[at] = to;
		shoves.add(at);
	};
	// Moonfire, pools: one loc a tile, shown and hidden by steps.
	const locIds = new Map();
	const locOn = (loc, at, from, life, rotation = 0) => {
		const k = `${loc}:${key(at)}`;
		if (!locIds.has(k)) {
			locIds.set(k, `l${locIds.size}`);
			locs.push({ id: locIds.get(k), loc, at, rotation, hidden: true, fit: false });
		}
		steps.push({ at: wrap(from), show: [locIds.get(k)] }, { at: wrap(from + life), hide: [locIds.get(k)] });
	};
	// Hazards: standing on a tile at the end of tick t - 1 hurts on t.
	const hazards = new Map();
	const hazard = (t, tiles, max) => {
		const h = hazards.get(wrap(t)) || { tiles: new Set(), max };
		for (const u of tiles) h.tiles.add(key(u));
		hazards.set(wrap(t), h);
	};
	const hazardAt = (t, u) => !!hazards.get(wrap(t))?.tiles.has(key(u));
	const FLOOR = [];
	for (let y = -12; y <= 12; y++) for (let x = -16; x <= 16; x++) if (!inMoon(O([x, y]))) FLOOR.push([x, y]);
	// From the last tile the fight set at or before tick a.
	const MOON = [];
	for (let dx = 0; dx <= 4; dx++) for (let dy = 0; dy <= 4; dy++) MOON.push(S(dx, dy));
	const walk = (a, b, to, idle) => {
		while (a > 0 && !pos[a]) a--;
		const path = walkBetween({ a, b, from: pos[a], to, tiles: FLOOR, hazardAt, idle });
		path.forEach((u, i) => (pos[a + 1 + i] = u));
	};

	if (id === 'blood') {
		// Jaguars (new moon): they and their glyph on J - 1, her drain and magic from J.
		const J = n0 + 1;
		const sig = [...M.waning, ...M.waxing][int(r, 0, 5)];
		const jag = M.jaguar;
		glyphActor(sig, J - 1, J + jag.glyphEnd);
		const outer = S(...outerOf(sig));
		hold(J + 2, J + jag.glyphEnd, outer);
		let mine = null;
		Object.entries(jag.at).forEach(([g, at], i) => {
			const jid = `jaguar${i}`;
			if (g === key(sig)) mine = jid;
			actors.push({ id: jid, npc: jag.npc, at: S(...at), face: 'boss', hidden: true, fit: false });
			steps.push({ at: J - 1, show: [jid] }, { at: J - 1, actor: jid, seq: jag.spawn });
			for (let k = 0; k < jag.attacks; k++) steps.push({ at: J + jag.attackFirst - 1 + k * M.speed, actor: jid, seq: jag.melee });
			steps.push({ at: J + jag.deathAt - 1, actor: jid, seq: jag.death }, { at: J + jag.gone - 1, hide: [jid] });
		});
		// His jaguar swings at the glyph he stands on.
		for (let k = 0; k < jag.attacks; k++) hits.push({ at: J + jag.attackFirst + k * M.speed, amount: int(r, 0, jag.attackMax) });
		for (let k = 0; k < jag.magicTimes; k++) steps.push({ at: J + k * M.speed, actor: 'boss', seq: moon.magic });
		hits.push({ at: J, amount: jag.drain });
		const ring = [];
		for (let dx = -1; dx <= 5; dx++) for (let dy = -1; dy <= 5; dy++) if (dx === -1 || dx === 5 || dy === -1 || dy === 5) ring.push(S(dx, dy));
		for (let k = 0; k < jag.pools; k++) {
			const at = J + jag.poolFirst - 1 + k * jag.poolEvery;
			for (const u of ring) locOn(M.pool, u, at, jag.poolLife);
			hazard(at + jag.poolHit, ring, jag.poolMax);
		}
		swingAt.push({ from: J + 2, to: J + jag.deathAt - 3, foe: mine });

		// Rain (full moon): H = the shove, she leaves 5 ticks on, the pools fall from H + 4 a tick at a time.
		const H = f0;
		const R = M.rain;
		const square = [];
		for (let dx = R.min; dx <= R.max; dx++) for (let dy = R.min; dy <= R.max; dy++) square.push([dx, dy]);
		const open = square.filter(u => !inMoon(u));
		steps.push({ at: H, actor: 'boss', seq: moon.magic });
		shove(H, S(...open[int(r, 0, open.length - 1)]));
		for (let d = R.fireMin + 1; d < R.fireMax; d++) {
			for (const x of [R.fireMin, R.fireMax]) locOn(R.fire, S(x, d), H + R.fireAt, R.fireLife, 2);
			for (const y of [R.fireMin, R.fireMax]) locOn(R.fire, S(d, y), H + R.fireAt, R.fireLife, 3);
		}
		away(H + R.leave, H + R.appear);
		R.counts.forEach((n, i) => {
			const at = H + R.poolsFrom + i;
			const free = [...square];
			const set = [];
			for (let k = 0; k < n; k++) set.push(free.splice(int(r, 0, free.length - 1), 1)[0]);
			for (const u of set) locOn(M.pool, S(...u), at, R.life);
			hazard(at + R.hitAge, set.map(u => S(...u)), R.max);
		});
		// He dodges the pools on the floor (her middle is open while she is gone) and is on the first glyph's sigil
		// as the loop restarts.
		const rainFloor = [...FLOOR, ...square.filter(inMoon).map(u => S(...u))];
		const path = walkBetween({ a: H, b: loop - 1, from: pos[H], to: home, tiles: rainFloor, hazardAt });
		path.forEach((u, i) => (pos[H + 1 + i] = u));
	}

	if (id === 'blue') {
		// Frost storm (new moon): moonfire on S - 2, her storm on S.
		const St = n0 + M.storm.at;
		for (const y of M.storm.fireRows) for (let x = M.storm.fireMin; x <= M.storm.fireMax; x++) locOn(M.storm.fire, S(x, y), n0, M.storm.fireLife, 1);
		steps.push({ at: St, actor: 'boss', seq: moon.magic, spot: { id: M.storm.spot, height: 255 } });
		shove(St, S(...M.storm.shove));
		const brz = M.storm.braziers.map((b, i) => {
			const lit = `brz${i}lit`;
			const unlit = `brz${i}out`;
			locs.push({ id: lit, loc: M.storm.lit, at: S(...b.sw), rotation: b.rot, fit: false }, { id: unlit, loc: M.storm.unlit, at: S(...b.sw), rotation: b.rot, hidden: true, fit: false });
			steps.push({ at: St, projectile: { id: M.storm.proj, from: S(2, 2), to: S(b.sw[0] + 1, b.sw[1] + 1), ticks: 5, delay: 80, cycles: 150, startHeight: 830, endHeight: 50, slope: 140, progress: 60 } });
			steps.push({ at: St + M.storm.out, hide: [lit], show: [unlit] });
			// The tile beside it, on her side, he lights it from.
			return { lit, unlit, side: S(b.sw[0] + (b.sw[0] < 0 ? 3 : -1), b.sw[1] + 1) };
		});
		// The storms: a tile a tick north or south from where they rise to the room's end; one on his tile hits him.
		M.storm.spawns.forEach(([dt, dx, dy, step], i) => {
			const sid = `storm${i}`;
			const at = St + dt;
			const end = step > 0 ? M.storm.north : M.storm.south;
			const n = Math.abs(end - dy);
			actors.push({ id: sid, npc: M.storm.npc, at: S(dx, dy), hidden: true, fit: false });
			steps.push({ at, show: [sid] }, { at, actor: sid, move: { to: S(dx, end), click: false } }, { at: Math.min(loop - 1, at + n), hide: [sid] });
			for (let k = 1; k <= n; k++) hazard(at + k, [S(dx, dy + step * k)], M.storm.hit[1]);
		});
		// He runs to the nearer brazier, lights it (811 the tick after he is there, lit the tick after), then the other.
		const lights = [];
		let t = St;
		for (const b of [...brz].sort((x, y) => cheb(x.side, pos[St]) - cheb(y.side, pos[St]))) {
			const arrive = t + Math.ceil(cheb(pos[t], b.side) / 2) + 2;
			walk(t, arrive, b.side);
			steps.push({ at: arrive + 1, actor: 'me', seq: M.storm.light });
			steps.push({ at: arrive + 2, hide: [b.unlit], show: [b.lit] });
			hold(arrive, arrive + 3, b.side);
			lights.push(arrive + 2);
			t = arrive + 2;
		}
		for (let k = 0; k < M.storm.heals; k++) {
			const at = St + M.storm.healFirst + k * M.storm.healEvery;
			const out = lights.filter(l => l > at).length;
			if (out) steps.push({ at, actor: 'boss', hit: { amount: out * M.storm.healPer, kind: 'heal' } });
		}
		walk(t, b2 + 1, onSigil(M.waxing[0]));

		// Weapon freeze (full moon): the blocks on F - 4, his weapon taken on F - 2, she leaves on F.
		const B = f0;
		const F = B + M.freeze.disappear;
		const Z = M.freeze;
		const target = int(r, 0, 2);
		const blocks = Z.blocks.map((b, i) => {
			const bid = `ice${i}`;
			actors.push({ id: bid, npc: Z.npc, at: S(...b), hidden: true, fit: false });
			steps.push({ at: B, show: [bid] });
			if (i !== target) steps.push({ at: B + Z.explodeAt, actor: bid, seq: Z.explode });
			return bid;
		});
		const weapon = o.slots.weapon;
		const worn = Object.values(o.slots).filter(Boolean);
		// His weapon flies from him into the block that holds it (A t250, t824: 2756 from his tile to that block, start 0,
		// end 90, 70 -> 100, slope 150, progress 10), 2754 on him at its start (height 0).
		steps.push({ at: B + Z.take, actor: 'me', projectile: { id: Z.proj, to: blocks[target], ticks: 3, delay: 0, cycles: 90, startHeight: 70, endHeight: 100, slope: 150, progress: 10 } });
		steps.push({ at: B + Z.take, actor: 'me', spot: { id: Z.impact, height: 0 } }, { at: B + Z.take, actor: 'me', wear: worn.filter(w => w !== weapon) });
		away(F, B + Z.appear);
		// The ice floor: each block a cross or a ring round itself every 8 ticks, shattering 3 ticks on.
		for (let k = 0; k < Z.waves; k++) {
			const at = B + Z.waveFirst + k * Z.waveEvery;
			const tiles = new Map();
			for (const b of Z.blocks) for (const [ox, oy] of Z.shapes[r() < Z.ringOdds ? 1 : 0]) tiles.set(key([b[0] + ox, b[1] + oy]), S(b[0] + ox, b[1] + oy));
			for (const u of tiles.values()) steps.push({ at, mapAnim: { id: Z.spawn, at: u, height: 0 } }, { at, mapAnim: { id: Z.shatter, at: u, height: 0, delay: 90 } });
			hazard(at + Z.shatterAfter, [...tiles.values()], Z.max);
		}
		// He stays beside his block (off the ice as it shatters) and punches it 8 at a time to 72.
		const tb = Z.blocks[target];
		const sides = [[tb[0] - 1, tb[1]], [tb[0] - 1, tb[1] + 1], [tb[0] + 2, tb[1]], [tb[0] + 2, tb[1] + 1], [tb[0], tb[1] - 1], [tb[0] + 1, tb[1] - 1], [tb[0], tb[1] + 2], [tb[0] + 1, tb[1] + 2]]
			.filter(u => !inMoon(u))
			.map(u => S(...u));
		const isSide = u => sides.some(s => key(s) === key(u));
		const end = B + Z.explodeAt;
		walk(B, end - 5, null, (t, u) => (isSide(u) ? 0 : 3));
		const nPunch = Z.punch.hp / Z.punch.dmg;
		const punches = [];
		for (let t = F; t < end - 5 && punches.length < nPunch; t++) {
			if (!isSide(pos[t]) || key(pos[t - 1]) !== key(pos[t]) || key(pos[t + 1] || pos[t]) !== key(pos[t])) continue;
			if (punches.length && t - punches[punches.length - 1] < Z.punch.speed) continue;
			punches.push(t);
		}
		for (const t of punches) steps.push({ at: t, actor: 'me', seq: Z.punch.seq, face: blocks[target] }, { at: t + 1, actor: blocks[target], hit: { amount: Z.punch.dmg }, by: 'me' });
		const broke = punches.length === nPunch ? punches[nPunch - 1] + 1 : end;
		steps.push({ at: broke, actor: blocks[target], seq: Z.crack }, { at: broke, actor: 'me', wear: worn, face: 'boss' });
		for (const [i, bid] of blocks.entries()) steps.push({ at: i === target ? Math.min(loop - 1, broke + 2) : Math.min(loop - 1, end + 1), hide: [bid] });
		walk(end - 5, loop - 1, home);
	}

	if (id === 'eclipse') {
		// Searing rays (new moon): the shield on Y, its walk round her, a ray every 3 ticks; he keeps behind it.
		const Y = n0;
		const R = M.rays;
		actors.push({ id: 'shield', npc: R.npc, at: S(...R.start), hidden: true, fit: false });
		steps.push({ at: Y, show: ['shield'] }, { at: Y, actor: 'shield', seq: R.spawn });
		let at = [...R.start];
		const shieldAt = [];
		for (let t = Y; t <= Y + R.end; t++) {
			const leg = R.legs.find(([s]) => t >= Y + s && t < Y + s + R.legSteps);
			if (leg) at = [at[0] + leg[1][0], at[1] + leg[1][1]];
			shieldAt[t] = [...at];
		}
		for (const [s] of R.legs) steps.push({ at: Y + s, actor: 'shield', move: { to: S(...shieldAt[Y + s + R.legSteps - 1]), click: false } });
		steps.push({ at: Y + R.end, actor: 'shield', seq: R.gone }, { at: Y + R.end + 2, hide: ['shield'] });
		// Behind it: the tile out from its 2 x 2 on the side away from her middle.
		const behind = u => {
			const c = [u[0] - 1.5, u[1] - 1.5];
			return Math.abs(c[0]) >= Math.abs(c[1]) ? [c[0] > 0 ? u[0] + 2 : u[0] - 1, u[1]] : [u[0], c[1] > 0 ? u[1] + 2 : u[1] - 1];
		};
		walk(Y - 1 > 0 ? Y - 1 : 0, Y + R.shoveAt - 1, null);
		shove(Y + R.shoveAt, S(...R.shove));
		for (let t = Y + R.shoveAt + 2; t < Y + R.end; t++) pos[t] = S(...behind(shieldAt[t]));
		for (let k = 0; k < R.count; k++) steps.push({ at: Y + R.first + k * R.every, actor: 'boss', seq: moon.rays, spot: { id: R.spot, height: 0 } });
		walk(Y + R.end - 1, b2 + 1, onSigil(M.waxing[0]));

		// Clones (full moon): her 11017, him shoved into her middle 2 ticks on and rooted, her 11021 and gone.
		const X0 = f0;
		const C = M.clones;
		const X = X0 + C.disappear;
		steps.push({ at: X0, actor: 'boss', seq: moon.magic });
		shove(X0 + C.shoveAt, S(...C.centre));
		const mid = S(...C.centre);
		hold(X0 + C.shoveAt, loop, mid);
		away(X, f0 + fBlock + 3);
		let n = 0;
		for (let c = 0; c < C.rounds; c++)
			K.shuffled(C.dirs, r)
				.slice(0, C.per)
				.forEach((d, i) => {
					const cid = `clone${n++}`;
					const t = X + C.first + c * C.every + i * C.between;
					actors.push({ id: cid, npc: C.npc, at: [mid[0] - d[0], mid[1] + d[1]], face: 'me', hidden: true, fit: false });
					steps.push({ at: t, show: [cid] }, { at: t + C.melee, actor: cid, seq: C.melee }, { at: t + C.vanish, actor: cid, seq: moon.disappear }, { at: t + C.gone, hide: [cid] });
					// The parry: he turns to it and swings as it does (a melee weapon only).
					steps.push({ at: t + C.melee, actor: 'me', face: cid });
					if (melee) K.attack(steps, r, p, t + C.melee, loop, { foe: cid });
					else hits.push({ at: t + C.land, amount: int(r, 1, 15) });
				});
		steps.push({ at: 1, actor: 'me', face: 'boss' });
	}

	// The rest: walk between what the fight set (from the loop's last tick into its first ticks too).
	if (!pos[loop - 1]) pos[loop - 1] = home;
	for (let t = 0; t < loop; t++) {
		if (pos[t]) continue;
		let e = t;
		while (!pos[e]) e++;
		// Before a shove he stays put (it moves him).
		if (shoves.has(e)) {
			hold(t, e, t === 0 ? pos[loop - 1] : pos[t - 1]);
			continue;
		}
		// Out of her middle (the clones) over her own tiles, else round her.
		const path = walkBetween({ a: t - 1, b: e, from: t === 0 ? pos[loop - 1] : pos[t - 1], to: pos[e], tiles: [...FLOOR, ...MOON], hazardAt, idle: (_, u) => (inMoon(O(u)) ? 1e4 : 0) });
		path.forEach((u, i) => (pos[t + i] = u));
	}
	const start = pos[loop - 1];
	for (let t = 0; t < loop; t++) {
		const prev = t === 0 ? start : pos[t - 1];
		const d = cheb(prev, pos[t]);
		if (d && !steps.some(s => s.at === t && s.actor === 'me' && s.move)) steps.push({ at: t, actor: 'me', move: { to: pos[t], ...(d > 1 ? { run: true } : {}), click: false } });
	}
	// The hits on him: her chains, her mechanics', every hazard he stood on.
	for (const [t, h] of hazards) if (h.tiles.has(key(pos[wrap(t - 1)]))) hits.push({ at: t, amount: int(r, 1, h.max) });
	for (const h of hits) steps.push({ at: wrap(h.at), actor: 'me', hit: { amount: h.amount } });
	// His attacks at her through the blocks (and at the jaguar behind his sigil), standing.
	const stepped = new Set(steps.filter(s => s.actor === 'me' && s.move).flatMap(s => [s.at, s.at - 1]));
	let last = -99;
	for (let t = 0; t < loop; t++) {
		const jag = swingAt.find(w => t >= w.from && t <= w.to);
		if (!(blockTicks(t) || jag) || stepped.has(t) || t - last < p.speed) continue;
		if (!jag && melee && (key(pos[t]) !== key(pos[wrap(t - 1)]) || !besideMoon(pos[t]))) continue;
		last = t;
		if (jag) steps.push({ at: t, actor: 'me', face: jag.foe });
		K.attack(steps, r, p, t, loop, jag ? { foe: jag.foe } : {});
		if (jag && t + p.land >= swingAt[0].to) steps.push({ at: t + p.land + 1, actor: 'me', face: 'boss' });
	}
	for (let i = 0; i < steps.length; i++) if (steps[i].at >= loop) steps[i] = { ...steps[i], at: wrap(steps[i].at) };
	// The card opens a tick or two before one of her combos or a special.
	const opens = [...combos.filter((_, i) => i % 2 === 0), n0, f0];
	const open = opens[int(r, 0, opens.length - 1)];
	return {
		loop,
		start,
		actors,
		locs,
		sceneStart: Math.max(0, open - int(r, 1, 2)),
		// The Blue and Eclipse Moons in their own rooms (the ring slot's arena is the Blood Moon's).
		...(id === 'blood' ? {} : { ground: { from: [moon.sw[0] + 2 - 20, moon.sw[1] + 2 - 20, 0], size: [41, 41], place: [moon.sw[0] + 2, moon.sw[1] + 3], view: 2, open: true } }),
	};
}
