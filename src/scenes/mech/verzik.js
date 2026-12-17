// Verzik Vitur on the recap's boss cards: one of her three phases at a random stage each showing, on the game's clock.
// P2 and P3 from the sim (verzik/data.ts, fight.ts, docs/bosses/verzik.md; normal mode, solo); P1 from the one official
// normal-mode recording of it (replays/bosses/tob/OSRS-TOB-1, ticks 2229-2396).
//
// P1: she sits on her throne (8370, size 5, SW 3166,4323) and every 14 ticks casts (8109) a bolt (1580, cycles 20 to
// 110, heights 400 -> 150) at each player; a player hidden behind one of the six pillars (loc 32687, 3 x 3) has it
// strike the pillar instead (1582). The player holding the Dawnbringer (22516) specs her: 1167 with 1546 on him, the
// orb 1547 (from 51 cycles, about 5 more a tile), 1548 on her with her flinch (8110) as it lands.
// P2 (8372, size 3, the same middle as her last form): an attack every 4 ticks. Urnbombs (1583) at the tile he stood
// on, landing 60 cycles out to 4 tiles, 90 at 5, 120 at 6-7 (impact 1584), hurting only on that tile; every 5th the
// lightning ball (1585) at him. One slot is the nylo spawn: the purple crab (1586, 180 cycles out to 4 tiles, +90 a
// tile) lands where he stood as the Nylocas Athanatos (8384, 8079), which sends a blood globule (1587) to her on
// each of her later attacks, healing her 9-11; hit with a venom weapon it shows 1590, its next globule is 1588 and
// poisons her for 66-75, and it dies (8078) a tick later. An exploding nylo (8381-8383) comes from 3167,4320, walks
// at him from 3 ticks on and is killed (8005 / 7998 / 7991) before it reaches him.
// P3 (8374, size 7): autos every 7 ticks (5 enraged), magic (8124, 1594) or ranged (8125, 1593), 3 in 4 the same style
// as the last, landing 53 / 62 cycles + 15 a tile out (read on landing); beside her a third are melee (8123). Four
// autos, then a special: the webs (she walks 2 tiles south, spins (8127) from 2 ticks later, 3 webs (1601, loc 32734,
// 16 ticks) a tick for 28 ticks round his tile from 3 ticks on, the next auto 40 ticks after the spin), the yellows
// (8126, a pool (1595) at +0, 2, 5, 8, 11, the blast (1596) at +14: on the pool, 1597 and no damage; next auto +21)
// or the green ball (8125, 1598, lands +8 for 75% of his hitpoints, 1600; next auto +12). Enraged (under 20%) a
// tornado (8386) chases him a tile a tick.
//
// Scene tiles (her room seen from the south): x = map x - 3168, y = 4310 - map y; her last form's 7 x 7 is x -3..3,
// y -7..-1. P1's pillars stand round x -6 and 6, y -9, -3, 3; her throne is at y -13..-17.

import { attackTicks, dodgePath, kitePath } from '../dodge.js';

const V = {
	npc: { p1: 8370, p2: 8372, p3: 8374, athanatos: 8384, nylos: [8381, 8382, 8383], tornado: 8386 },
	p1: {
		at: [0, -11], // her throne: map SW 3166,4323 for a size-5 form drawn about the size-7 slot's middle
		speed: 14,
		seq: 8109,
		bolt: { proj: 1580, delay: 20, cycles: 110, sh: 400, eh: 150, slope: 20, progress: 0, ticks: 4 },
		pillarHit: 1582,
		pillar: 32687,
		pillars: [
			[-6, -9],
			[-6, -3],
			[-6, 3],
			[6, -9],
			[6, -3],
			[6, 3],
		],
		dawnbringer: 22516,
		spec: { seq: 1167, cast: 1546, castH: 92, proj: 1547, delay: 51, perTile: 5, sh: 92, eh: 60, slope: 16, progress: 64, impact: 1548, impactH: 60, flinch: 8110, every: 5 },
	},
	p2: {
		speed: 4,
		seq: 8114,
		source: [0, -4],
		bomb: { proj: 1583, impact: 1584, delay: 21, sh: 280, eh: 0, slope: 12 },
		lightning: { proj: 1585, delay: 21, sh: 280, eh: 96, slope: 12 },
		crab: { proj: 1586, delay: 21, sh: 280, eh: 5, slope: 0 },
		athanatos: { spawn: 8079, death: 8078, aura: 1590, auraH: 64, globule: 1587, poisoned: 1588, heal: [9, 11], poison: [66, 75] },
		globule: { delay: 0, cycles: 22, sh: 20, eh: 280, slope: 2 },
		nylo: { from: [0, -11], move: 3, killed: { 8381: 8005, 8382: 7998, 8383: 7991 }, gone: 2 },
		venom: new Set([12926, 28688, 12899, 22292, 5698, 5680, 1231, 13271]),
	},
	p3: {
		speed: 7,
		enraged: 5,
		auto: {
			magic: { seq: 8124, proj: 1594, base: 53 },
			ranged: { seq: 8125, proj: 1593, base: 62 },
			sh: 400,
			eh: 100,
			slope: 20,
		},
		melee: 8123,
		webs: { seq: 8127, walk: 5, spin: 7, from: 3, ticks: 28, each: 3, after: 40, life: 16, proj: 1601, loc: 32734, sh: 350, eh: 0, slope: 15, source: [0, -2] },
		yellows: { seq: 8126, pool: 1595, pools: [0, 2, 5, 8, 11], blast: 1596, land: 14, safe: 1597, after: 21, flight: { delay: 261, cycles: 405, sh: 1000, eh: 120, slope: 50 } },
		green: { seq: 8125, proj: 1598, land: 8, hit: 1600, after: 12, flight: { delay: 62, cycles: 242, sh: 400, eh: 120, slope: 20 }, damage: 74 },
		tornado: { hit: 1602 },
	},
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const p2End = d => (d <= 4 ? 60 : d === 5 ? 90 : d <= 7 ? 120 : d === 8 ? 150 : 180);
const crabEnd = d => (d <= 4 ? 180 : Math.min(450, 180 + 90 * (d - 4)));
const p3End = (base, d) => Math.min(179, base + 15 * Math.max(1, d));
const webEnd = d => (d <= 5 ? 60 : 60 + 30 * Math.ceil((d - 5) / 2));
// Tiles from a scene tile to a footprint x0..x1, y0..y1.
const toBox = (u, b) => Math.max(Math.max(0, b.x0 - u[0], u[0] - b.x1), Math.max(0, b.y0 - u[1], u[1] - b.y1));
const P3_BOX = { x0: -3, x1: 3, y0: -7, y1: -1 };
const P2_BOX = { x0: -1, x1: 1, y0: -5, y1: -3 };
const shot = (id, to, ticks, f) => ({ id, to, ticks, delay: f.delay, cycles: f.cycles, startHeight: f.sh, endHeight: f.eh, slope: f.slope, progress: f.progress ?? 0 });
// The fight's floor tiles the player walks (his box on the boss cards).
const floor = (y0, y1) => {
	const out = [];
	for (let x = -9; x <= 9; x++) for (let y = y0; y <= y1; y++) out.push([x, y]);
	return out;
};
const walk = (from, to) => {
	const out = [];
	for (let [x, y] = from; x !== to[0] || y !== to[1]; ) {
		x += Math.sign(to[0] - x);
		y += Math.sign(to[1] - y);
		out.push([x, y]);
	}
	return out;
};

// ---- P1: the throne, the pillars and the Dawnbringer ----
const phase1 = (steps, r, o, K) => {
	const P = V.p1;
	const s = P.spec;
	const side = r() < 0.5 ? -1 : 1;
	const pillar = [6 * side, -3];
	// Behind the pillar from her: its south side, the column under it or the one outside it.
	const home = [6 * side, -1];
	const other = [7 * side, -1];
	const loop = 2 * P.speed;
	steps.push({ at: 0, actor: 'boss', form: V.npc.p1 });
	steps.push({ at: 0, actor: 'boss', move: { to: P.at, exact: 1 } });
	steps.push({ at: 0, actor: 'me', wear: Object.values({ ...o.slots, weapon: P.dawnbringer, shield: 0 }).filter(Boolean) });
	const first = int(r, 2, 6);
	const casts = [first, first + P.speed];
	for (const a of casts) {
		steps.push({ at: a, actor: 'boss', seq: P.seq });
		steps.push({ at: a, actor: 'boss', projectile: shot(P.bolt.proj, pillar, P.bolt.ticks, P.bolt) });
		steps.push({ at: a, mapAnim: { id: P.pillarHit, at: pillar, height: 0, delay: P.bolt.cycles } });
	}
	// His specs, a cast every 5 ticks, his steps between them (both tiles stay behind the pillar).
	const start = int(r, 0, 4);
	const specs = [];
	for (let t = start; t < loop; t += s.every) specs.push(t);
	const busy = new Set(specs.flatMap(t => [t, t + 1]));
	const free = [];
	for (let t = 1; t < loop - 1; t++) if (!busy.has(t) && !busy.has(t - 1)) free.push(t);
	if (free.length >= 2) {
		const a = free[int(r, 0, Math.floor(free.length / 2) - 1)];
		const b = free.find(t => t > a + 3) ?? free[free.length - 1];
		if (b > a) {
			steps.push({ at: a, actor: 'me', move: { to: other, click: false } });
			steps.push({ at: b, actor: 'me', move: { to: home, click: false } });
		}
	}
	// Tiles from him to her throne (her 5 x 5 from y -13 north).
	const d = Math.max(Math.abs(home[0]) - 2, -13 - home[1]) + 1;
	const cycles = s.delay + s.perTile * d;
	const ticks = Math.ceil(cycles / 30);
	for (const t of specs) {
		steps.push({ at: t, actor: 'me', seq: s.seq, spot: { id: s.cast, height: s.castH } });
		steps.push({ at: t, actor: 'me', projectile: shot(s.proj, 'boss', ticks, { delay: s.delay, cycles, sh: s.sh, eh: s.eh, slope: s.slope, progress: s.progress }) });
		const land = (t + Math.floor(cycles / 30)) % loop;
		steps.push({ at: land, actor: 'boss', by: 'me', spot: { id: s.impact, height: s.impactH } });
		if (!casts.some(a => land >= a && land < a + 3)) steps.push({ at: land, actor: 'boss', seq: s.flinch });
		steps.push({ at: land, actor: 'boss', by: 'me', hit: { amount: int(r, 70, 150) } });
	}
	const locs = P.pillars.map((at, i) => ({ id: `pillar${i}`, loc: P.pillar, at, rotation: 0, fit: false }));
	return {
		loop,
		start: home,
		locs,
		pitch: 1500,
		frame: [
			[-9, -16],
			[9, -16],
			[-9, 4],
			[9, 4],
		],
	};
};

// ---- P2: urnbombs, lightning, the nylos ----
const phase2 = (steps, r, o, K) => {
	const P = V.p2;
	const p = K.profileOf(o);
	steps.push({ at: 0, actor: 'boss', form: V.npc.p2 });
	// Her slots: bomb-type attacks with every 5th the lightning ball, the nylo spawn on one of the first five.
	const kinds = ['bomb', 'bomb', 'bomb', 'bomb', 'lightning', 'bomb', 'bomb', 'bomb', 'bomb', 'lightning'];
	kinds.splice(int(r, 0, 4), 0, 'spawn');
	const first = int(r, 1, 3);
	const loop = kinds.length * P.speed;
	const slots = kinds.map((k, i) => ({ at: first + i * P.speed, k }));
	const tiles = floor(1, 4);
	const home = tiles[Math.floor(r() * tiles.length)];
	// Each bomb and crab at the tile he stood on as she threw it (held there that tick), then planned off it.
	const hold = new Map();
	const hurts = [];
	const danger = (t, u) => hurts.some(h => h.land === t && key(h.tile) === key(u));
	const idle = (t, u) => {
		const h = hold.get(t);
		if (h) return key(h) === key(u) ? 0 : 1e5;
		return 0.05 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	const tileAt = t => (t <= 0 ? home : plan.path[Math.min(t - 1, loop - 1)]);
	const aimed = new Map();
	for (const s of slots) {
		if (s.k === 'lightning') continue;
		const tile = tileAt(s.at);
		hold.set(s.at - 1, tile);
		const d = cheb(tile, P.source);
		const cycles = s.k === 'spawn' ? crabEnd(d) : p2End(d);
		const land = s.at + Math.round(cycles / 30);
		aimed.set(s.at, { tile, cycles, land });
		hurts.push({ tile, land });
		plan = dodgePath({ loop, home, tiles, danger, idle });
	}
	const path = plan.path;
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 11, K.HIT_CAP) } });
	const actors = [];
	const spawn = slots.find(s => s.k === 'spawn');
	const atha = aimed.get(spawn.at);
	const athaUp = atha.land < loop - 4;
	for (const s of slots) {
		steps.push({ at: s.at, actor: 'boss', seq: P.seq });
		if (s.k === 'lightning') {
			const d = cheb(tileAt(s.at), P.source);
			const cycles = p2End(d);
			steps.push({ at: s.at, actor: 'boss', projectile: shot(P.lightning.proj, 'me', Math.ceil(cycles / 30), { ...P.lightning, cycles }) });
			const land = s.at + Math.round(cycles / 30);
			if (land < loop) steps.push({ at: land, actor: 'me', hit: { amount: int(r, 8, K.HIT_CAP) } });
		} else {
			const a = aimed.get(s.at);
			const f = s.k === 'spawn' ? P.crab : P.bomb;
			steps.push({ at: s.at, actor: 'boss', projectile: shot(f.proj, a.tile, Math.ceil(a.cycles / 30), { ...f, cycles: a.cycles }) });
			if (s.k === 'bomb' && a.land < loop) steps.push({ at: a.land, mapAnim: { id: P.bomb.impact, at: a.tile, height: 0 } });
		}
		// The Athanatos' globule on each of her attacks after it landed.
		if (athaUp && s.at > atha.land) s.globule = true;
	}
	// The Athanatos: lands where the crab was aimed; a venom weapon's hit makes its next globule poison her.
	const A = P.athanatos;
	if (athaUp) {
		actors.push({ id: 'atha', npc: V.npc.athanatos, at: atha.tile, hidden: true, fit: false, face: 'boss' });
		steps.push({ at: atha.land, show: ['atha'] });
		steps.push({ at: atha.land, actor: 'atha', seq: A.spawn });
	}
	// The exploding nylo: from its tile toward him from 3 ticks after the spawn; his next attacks kill it.
	const nyloId = V.npc.nylos[int(r, 0, 2)];
	const can = (t, u) => toBox(u, P2_BOX) <= 9;
	const swings = attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can });
	const taken = new Set();
	const walkFrom = spawn.at + P.nylo.move;
	const kill = swings.find(t => t >= walkFrom && t + p.land + P.nylo.gone < loop);
	if (kill !== undefined) {
		taken.add(kill);
		const land = kill + p.land;
		const target = tileAt(walkFrom);
		const line = walk(P.nylo.from, target);
		const end = line[Math.min(line.length, land - walkFrom) - 1] || P.nylo.from;
		actors.push({ id: 'nylo', npc: nyloId, at: P.nylo.from, hidden: true, fit: false, face: 'me' });
		steps.push({ at: spawn.at, show: ['nylo'] });
		if (land > walkFrom) {
			steps.push({ at: walkFrom, actor: 'nylo', move: { to: end, click: false } });
		}
		steps.push({ at: kill, actor: 'me', face: 'nylo' });
		K.attack(steps, r, { ...p, sweep: false }, kill, loop, { foe: 'nylo', amount: 25 });
		steps.push({ at: land, actor: 'nylo', seq: P.nylo.killed[nyloId] });
		steps.push({ at: land + P.nylo.gone, hide: ['nylo'] });
		steps.push({ at: land, actor: 'me', face: 'boss' });
	}
	// His venom weapon on the Athanatos (blowpipe, toxic trident...): its next globule poisons her and it dies.
	let poisonAt = Infinity;
	if (athaUp && P.venom.has(o.slots?.weapon)) {
		const hit = swings.find(t => t > atha.land && !taken.has(t) && t + p.land < loop - 6);
		if (hit !== undefined) {
			taken.add(hit);
			steps.push({ at: hit, actor: 'me', face: 'atha' });
			K.attack(steps, r, { ...p, sweep: false }, hit, loop, { foe: 'atha', amount: int(r, 8, 20) });
			steps.push({ at: hit + p.land, actor: 'atha', by: 'me', spot: { id: A.aura, height: A.auraH } });
			steps.push({ at: hit + p.land, actor: 'me', face: 'boss' });
			poisonAt = hit + p.land;
		}
	}
	let dead = false;
	for (const s of slots.filter(x => x.globule)) {
		if (dead) break;
		const poisoned = s.at > poisonAt;
		steps.push({ at: s.at, actor: 'atha', projectile: shot(poisoned ? A.poisoned : A.globule, 'boss', 1, P.globule) });
		steps.push({ at: s.at, actor: 'boss', hit: poisoned ? { amount: int(r, A.poison[0], A.poison[1]), kind: 'poison' } : { amount: int(r, A.heal[0], A.heal[1]), kind: 'heal' } });
		if (poisoned && s.at + 3 < loop) {
			steps.push({ at: s.at + 1, actor: 'atha', seq: A.death });
			steps.push({ at: s.at + 3, hide: ['atha'] });
			dead = true;
		}
	}
	if (athaUp && !dead) steps.push({ at: loop - 1, hide: ['atha'] });
	for (const t of swings) if (!taken.has(t)) K.attack(steps, r, p, t, loop);
	return { loop, start: home, overhead: 'missiles', actors };
};

// ---- P3: autos, then the webs, the yellows or the green ball; enraged, the tornado ----
const phase3 = (steps, r, o, K) => {
	const P = V.p3;
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const enraged = r() < 0.3;
	const special = enraged ? null : ['webs', 'yellows', 'green'][int(r, 0, 2)];
	const speed = enraged ? P.enraged : P.speed;
	// Her turns: autos, the special, autos, closing on the next auto's slot.
	const turns = [];
	let t = int(r, 1, 3);
	const first = t;
	const before = enraged ? 6 : int(r, 1, 4);
	for (let i = 0; i < before; i++, t += speed) turns.push({ at: t, k: 'auto' });
	let web = null;
	if (special === 'webs') {
		const last = turns[turns.length - 1].at;
		web = { walk: last + P.webs.walk, spin: last + P.webs.spin };
		turns.push({ at: web.spin, k: 'webs' });
		t = web.spin + P.webs.after;
	} else if (special) {
		turns.push({ at: t, k: special });
		t += P[special].after;
	}
	if (special) for (let i = 0; i < 4 - before; i++, t += speed) turns.push({ at: t, k: 'auto' });
	const loop = t - first;

	// Where he stands: melee beside her front row, else a few tiles out; off her while she walks for the webs.
	const tiles = floor(0, 4);
	const home = melee ? [int(r, -3, 3), 0] : [int(r, -8, 8), int(r, 2, 4)];
	const moved = k => web && k >= web.walk && k <= web.spin + P.webs.from + P.webs.ticks + 4;
	const fixed = new Map();
	const hurts = [];
	const webTiles = [];
	const danger = (k, u) =>
		hurts.some(h => h.land === k && key(h.tile) === key(u)) || webTiles.some(w => k > w.land && k <= w.land + P.webs.life && key(w.tile) === key(u));
	const idle = (k, u) => {
		const f = fixed.get(k);
		if (f) return key(f) === key(u) ? 0 : 1e5;
		if (moved(k) && Math.abs(u[0]) <= 3 && u[1] <= 1) return 1e5;
		return (melee ? (u[1] === 0 && Math.abs(u[0]) <= 3 ? 0 : 0.6) : 0) + 0.05 * cheb(u, home);
	};
	// The yellows: a pool 3+ tiles from her, one he can reach and still be home by the loop's end, that he stands on
	// through the blast's landing.
	let pool = null;
	const yellow = turns.find(x => x.k === 'yellows');
	if (yellow) {
		const out = tiles.filter(u => u[1] >= 2 && toBox(u, P3_BOX) >= 3);
		const near = out.filter(u => cheb(u, home) <= Math.min(6, loop - yellow.at - 14));
		const choices = near.length ? near : [out.reduce((a, b) => (cheb(b, home) < cheb(a, home) ? b : a))];
		pool = choices[Math.floor(r() * choices.length)];
		for (let k = yellow.at + 11; k <= yellow.at + P.yellows.land - 1; k++) fixed.set(k, pool);
	}
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	// The webs: 3 a tick round his tile, each landing on its own flight; then planned off them, and any web still on
	// his walk moved to another tile of its box.
	const webs = [];
	if (web) {
		const W = P.webs;
		for (let k = 0; k < W.ticks; k++) {
			const at = web.spin + W.from + k;
			const me = plan.path[Math.min(at, loop - 1)] || home;
			for (let j = 0; j < W.each; j++) {
				const tile = [me[0] + int(r, -3, 2), me[1] + int(r, -3, 2)];
				webs.push({ at, tile });
			}
		}
		const land = w => w.at + Math.round(webEnd(cheb(w.tile, W.source)) / 30);
		for (const w of webs) w.land = land(w);
		webTiles.push(...webs.filter(w => w.tile[1] >= 0 && w.land < loop));
		plan = dodgePath({ loop, home, tiles, danger, idle });
		const on = (w, path) => {
			for (let k = w.land; k < Math.min(loop, w.land + W.life); k++) if (key(path[k] || home) === key(w.tile)) return true;
			return false;
		};
		for (const w of webs)
			for (let n = 0; n < 12 && on(w, plan.path); n++) {
				const me = plan.path[Math.min(w.at, loop - 1)] || home;
				w.tile = [me[0] + int(r, -3, 2), me[1] + int(r, -3, 2)];
				w.land = land(w);
			}
	}
	// The enraged tornado: on a floor tile 2+ from him, chasing him a tile a tick.
	let tornado = null;
	let chased = null;
	let contacts = [];
	if (enraged) {
		const far = tiles.filter(u => cheb(u, home) >= 4 && toBox(u, P3_BOX) >= 1);
		tornado = { at: far[Math.floor(r() * far.length)], from: int(r, 0, 3) };
		const k = kitePath({ loop, home, tiles, danger, idle, chasers: [{ at: tornado.at, from: tornado.from, until: loop - 3 }] });
		plan = k;
		chased = k.chased[0];
		contacts = k.contacts;
	}
	const path = plan.path;
	const tileAt = k => (k <= 0 ? home : path[Math.min(k - 1, loop - 1)]);
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });

	// Her turns. The player prays each auto's style a tick after she starts it (read as it lands).
	const prayer = [];
	let style = r() < 0.5 ? 'magic' : 'ranged';
	const actors = [];
	const locs = [];
	for (const turn of turns) {
		const at = turn.at;
		if (turn.k === 'auto') {
			const me = tileAt(at);
			if (melee && me[1] === 0 && Math.abs(me[0]) <= 3 && !moved(at) && r() < 1 / 3) {
				steps.push({ at, actor: 'boss', seq: P.melee });
				steps.push({ at, actor: 'me', hit: { amount: r() < 0.3 ? 0 : int(r, 5, K.HIT_CAP) } });
				continue;
			}
			if (r() >= 0.75) style = style === 'magic' ? 'ranged' : 'magic';
			const a = P.auto[style];
			const cycles = p3End(a.base, toBox(me, P3_BOX));
			steps.push({ at, actor: 'boss', seq: a.seq });
			steps.push({ at, actor: 'boss', projectile: shot(a.proj, 'me', Math.ceil(cycles / 30), { delay: a.base, cycles, sh: P.auto.sh, eh: P.auto.eh, slope: P.auto.slope }) });
			const pray = style === 'magic' ? 'magic' : 'missiles';
			prayer.push([at + 1, pray]);
			const land = at + Math.floor(cycles / 30);
			if (land < loop) steps.push({ at: land, actor: 'me', hit: { amount: r() < 0.6 ? 0 : int(r, 1, 16) } });
			continue;
		}
		if (turn.k === 'yellows') {
			const Y = P.yellows;
			steps.push({ at, actor: 'boss', seq: Y.seq });
			for (const d of Y.pools) steps.push({ at: at + d, mapAnim: { id: Y.pool, at: pool, height: 0 } });
			steps.push({ at, actor: 'boss', projectile: shot(Y.blast, 'me', Y.land, Y.flight) });
			steps.push({ at: at + Y.land, actor: 'me', spot: { id: Y.safe, height: 0 } });
			continue;
		}
		if (turn.k === 'green') {
			const G = P.green;
			steps.push({ at, actor: 'boss', seq: G.seq });
			steps.push({ at, actor: 'boss', projectile: shot(G.proj, 'me', Math.ceil(G.flight.cycles / 30), G.flight) });
			steps.push({ at: at + G.land, actor: 'me', spot: { id: G.hit, height: 92 } });
			steps.push({ at: at + G.land, actor: 'me', hit: { amount: G.damage } });
			continue;
		}
		// The webs: she walks two tiles toward him, spins, and walks back once they are out.
		const W = P.webs;
		steps.push({ at: web.walk, actor: 'boss', move: { to: [0, 2] } });
		steps.push({ at, actor: 'boss', seq: W.seq });
		webs.forEach((w, i) => {
			const d = cheb(w.tile, W.source);
			const cycles = webEnd(d);
			steps.push({ at: w.at, actor: 'boss', projectile: shot(W.proj, w.tile, Math.ceil(cycles / 30), { delay: 0, cycles, sh: W.sh, eh: W.eh, slope: W.slope }) });
			if (w.land >= loop) return;
			locs.push({ id: `web${i}`, loc: W.loc, at: w.tile, rotation: int(r, 0, 3), hidden: true, fit: false });
			steps.push({ at: w.land, show: [`web${i}`] });
			if (w.land + W.life < loop) steps.push({ at: w.land + W.life, hide: [`web${i}`] });
			else steps.push({ at: loop - 1, hide: [`web${i}`] });
		});
		steps.push({ at: at + W.from + W.ticks + 2, actor: 'boss', move: { to: [0, 0] } });
	}
	prayer.sort((a, b) => a[0] - b[0]);
	const opening = prayer.length ? prayer[prayer.length - 1][1] : 'magic';
	for (const [k, s] of prayer) if (k < loop) steps.push({ at: k, actor: 'me', overhead: s });
	// The tornado: its walk from the kite plan; a touch is half his hitpoints, and heals her.
	if (tornado) {
		actors.push({ id: 'torn', npc: V.npc.tornado, at: tornado.at, hidden: true, fit: false });
		steps.push({ at: tornado.from, show: ['torn'] });
		for (const [k, tile] of chased) if (k < loop - 1) steps.push({ at: k, actor: 'torn', move: { to: tile, click: false } });
		steps.push({ at: loop - 1, hide: ['torn'] });
		for (const k of contacts) {
			steps.push({ at: k, actor: 'me', spot: { id: P.tornado.hit, height: 0 } });
			steps.push({ at: k, actor: 'me', hit: { amount: int(r, 15, K.HIT_CAP) } });
		}
	}
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 5, K.HIT_CAP) } });
	// His attacks between his steps, in reach of her.
	const can = (k, u) => !moved(k) && (melee ? u[1] === 0 && Math.abs(u[0]) <= 3 : toBox(u, P3_BOX) <= 9);
	for (const a of attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 0, 2), can })) K.attack(steps, r, p, a, loop);
	return { loop, start: home, overhead: opening, actors, locs };
};

export function verzikFight(steps, r, o, slot, K) {
	const melee = o.style === 'melee';
	const roll = r();
	// A random phase each showing (melee fighters stand beside her last form, never at range in P2).
	const stage = melee ? (roll < 0.35 ? 1 : 3) : roll < 0.3 ? 1 : roll < 0.6 ? 2 : 3;
	const f = stage === 1 ? phase1(steps, r, o, K) : stage === 2 ? phase2(steps, r, o, K) : phase3(steps, r, o, K);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= f.loop) steps.splice(i, 1);
	return { ...f, sceneStart: int(r, 0, Math.max(0, f.loop - 14)) };
}
