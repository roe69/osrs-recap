// Zulrah on the recap's boss cards: three phases of one of her rotations, a random stage of them each showing, on the
// game's clock (sim zulrah/data.ts, fight.ts, docs/bosses/zulrah.md; numbers there are from a recording of seven kills).
//
// She surfaces (5073) as one of her three forms at one of her spots and acts 3 ticks later, then every 3 ticks: a spit
// (5069) of a ranged (1044) or magic (1046) orb landing 3 ticks on (read against the prayer up as she spits), a venom
// cloud volley (two 1045 orbs to two tiles, landing 3 and 4 ticks on as 3 x 3 clouds, loc 11700, for 30 ticks), or an
// egg (1047, 4 ticks) that hatches a snakeling (2045 melee / 2046 magic, seq 2413). The red form swings her tail (5806
// left / 5807 right, a coin flip) at the tile he stood on, landing 6 ticks on, 4 after a spit and 8 / 7 between swings.
// She sinks (5072) 3 ticks before surfacing again and is gone the tick before; she surfaces 6 ticks after a shot, 7
// after a spit, 12 / 11 after a left / right swing. An orb that would land as she sinks lands 3 ticks after she
// surfaces. Green shoots ranged, blue mostly magic (3 in 4); the Jad phase alternates them. The player prays missiles
// at green, magic at blue (switching before each Jad shot), steps out of the clouds and off the tail's tile, and kills
// the snakelings with one hit each.
//
// Scene tiles (her arena seen from the south, where he starts): x = map x - 2268, y = 3072 - map y; her centre 5 x 5
// is x -2..2, y -5..-1, the west and east spots 10 tiles to either side and 2 toward him. He stands on the shrine: the
// south arm x -6..6, y 2..4, and the arms x -6..-4 and 4..6, y -2..1 (their nearer half).

import { attackTicks, dodgePath } from '../dodge.js';

const Z = {
	form: { green: 2042, red: 2043, blue: 2044 },
	pray: { green: 'missiles', red: null, blue: 'magic' },
	seq: { rise: 5073, spit: 5069, sink: 5072, tail: { left: 5806, right: 5807 } },
	spot: { centre: [0, 0], west: [-10, 2], east: [10, 2] },
	shot: {
		ranged: { proj: 1044, delay: 40, cycles: 90, sh: 370, eh: 50, slope: 0, progress: 0, land: 3 },
		magic: { proj: 1046, delay: 40, cycles: 90, sh: 370, eh: 50, slope: 0, progress: 0, land: 3 },
	},
	cloud: {
		loc: 11700,
		life: 30,
		fast: { proj: 1045, delay: 40, cycles: 90, sh: 370, eh: 20, slope: 0, progress: 0, ticks: 3 },
		slow: { proj: 1045, delay: 45, cycles: 120, sh: 370, eh: 20, slope: 10, progress: 0, ticks: 4 },
	},
	egg: { proj: 1047, delay: 40, cycles: 120, sh: 370, eh: 20, slope: 0, progress: 0, ticks: 4 },
	snakeling: { melee: 2045, magic: 2046, spawn: 2413, death: 2408, gone: 2 },
	first: 3,
	gap: 3,
	afterSpitTail: 4,
	tailNext: { left: 8, right: 7 },
	afterTail: { left: 9, right: 8 },
	riseAfter: { shot: 6, spit: 7 },
	sinkBefore: 3,
	goneBefore: 1,
	tailLand: 6,
	blueMagic: 0.75,
};

// Map tiles (data.ts) to scene tiles.
const S = (x, y) => [x - 2268, 3072 - y];
const cloud = (a, b, gap) => ({ k: 'cloud', fast: S(...a), slow: S(...b), ...(gap ? { gap } : {}) });
const egg = (x, y, gap) => ({ k: 'egg', tile: S(x, y), ...(gap ? { gap } : {}) });
const shots = (n, style, gap) => Array.from({ length: n }, (_, i) => ({ k: 'shot', style, ...(i === 0 && gap ? { gap } : {}) }));
const alternate = (n, first) =>
	Array.from({ length: n }, (_, i) => ({ k: 'shot', style: (i % 2 === 0) === (first === 'ranged') ? 'ranged' : 'magic' }));
const tails = () => [{ k: 'tail' }, { k: 'tail' }];
const FILL = () => [
	cloud([2268, 3068], [2271, 3068]),
	cloud([2262, 3069], [2265, 3068]),
	cloud([2272, 3071], [2272, 3074]),
	cloud([2262, 3075], [2262, 3072]),
];
const LOWER = () => [cloud([2262, 3069], [2268, 3068]), cloud([2265, 3068], [2271, 3068])];
// Three phases in a row of a rotation (data.ts ROTATIONS), each showing all three forms, none at the south spot (in the
// water between the viewer and the shrine).
const WINDOWS = [
	// Rotation 1 (and 2), phases 1-3.
	[
		{ form: 'green', spot: 'centre', acts: FILL() },
		{ form: 'red', spot: 'centre', acts: tails() },
		{ form: 'blue', spot: 'centre', acts: shots(4, 'mixed') },
	],
	// Rotation 3, phases 2-4.
	[
		{ form: 'green', spot: 'east', acts: [...shots(5, 'ranged'), egg(2273, 3078), egg(2273, 3075), egg(2273, 3072)] },
		{
			form: 'red',
			spot: 'centre',
			acts: [cloud([2272, 3077], [2272, 3074]), egg(2273, 3072), cloud([2271, 3068], [2268, 3068]), egg(2266, 3069), cloud([2262, 3072], [2262, 3069]), egg(2263, 3076), ...tails()],
		},
		{ form: 'blue', spot: 'west', acts: shots(5, 'mixed') },
	],
	// Rotation 4, phases 4-6.
	[
		{ form: 'blue', spot: 'west', acts: [egg(2263, 3076), egg(2263, 3073), egg(2266, 3069), egg(2269, 3069), ...shots(4, 'mixed', 4)] },
		{ form: 'red', spot: 'centre', acts: [...tails(), ...LOWER()] },
		{ form: 'green', spot: 'east', acts: shots(4, 'ranged') },
	],
	// Rotations 1 and 2, phases 9-11: the Jad phase (ranged first), the red form, the green form back in the centre.
	[
		{ form: 'green', spot: 'west', jad: true, acts: [...alternate(10, 'ranged'), ...FILL()] },
		{ form: 'red', spot: 'centre', acts: tails() },
		{ form: 'green', spot: 'centre', acts: [...shots(5, 'ranged'), ...FILL()] },
	],
];

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
// Her 5 x 5 at a spot: x -2..2, y -5..-1 moved by the spot's offset.
const footprint = spot => {
	const [dx, dy] = Z.spot[spot];
	return { x0: dx - 2, x1: dx + 2, y0: dy - 5, y1: dy - 1 };
};
const toFoot = (u, f) =>
	Math.max(Math.max(0, f.x0 - u[0], u[0] - f.x1), Math.max(0, f.y0 - u[1], u[1] - f.y1));
const inCloud = (c, u) => u[0] >= c.x && u[0] <= c.x + 2 && u[1] <= c.y && u[1] >= c.y - 2;

// A phase's actions on its ticks from its surfacing at `rise` (fight.ts planPhase), and the tick she surfaces again.
const planPhase = (ph, rise, r) => {
	const plan = [];
	let tick = rise + Z.first;
	ph.acts.forEach((act, i) => {
		if (i > 0) {
			const prev = plan[i - 1];
			if (prev.side) tick += act.k === 'tail' ? Z.tailNext[prev.side] : Z.afterTail[prev.side];
			else if (act.k === 'tail') tick += prev.act.k === 'shot' ? Z.gap : Z.afterSpitTail;
			else tick += act.gap ?? Z.gap;
		}
		const style = act.k !== 'shot' ? null : act.style === 'mixed' ? (r() < Z.blueMagic ? 'magic' : 'ranged') : act.style;
		const side = act.k === 'tail' ? (r() < 0.5 ? 'left' : 'right') : null;
		plan.push({ tick, act, style, side });
	});
	const last = plan[plan.length - 1];
	const after = last.side ? Z.afterTail[last.side] + Z.sinkBefore : last.act.k === 'shot' ? Z.riseAfter.shot : Z.riseAfter.spit;
	return { plan, next: last.tick + after };
};

export function zulrahFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const shoots = o.style !== 'melee';
	const win = WINDOWS[Math.floor(r() * WINDOWS.length)];
	// The phases on the loop's clock: each surfaces where the one before rose again.
	const phases = [];
	let rise = 0;
	for (const ph of win) {
		const { plan, next } = planPhase(ph, rise, r);
		phases.push({ ...ph, rise, plan, next, sink: next - Z.sinkBefore, gone: next - Z.goneBefore });
		rise = next;
	}
	const loop = rise;
	const phaseAt = t => phases.find(ph => t >= ph.rise && t < ph.next) || phases[phases.length - 1];
	// An orb that would land as she sinks lands 3 ticks after she surfaces (the next phase, or the loop's first).
	const landAt = (ph, t) => (t >= ph.sink ? (ph.next % loop) + Z.first : t);

	// Her form, spot and surfacing: gone from the tick before, the form and spot changed while she is under water.
	phases.forEach((ph, i) => {
		if (i === 0) {
			steps.push({ at: 0, actor: 'boss', form: Z.form[ph.form] });
			if (ph.spot !== 'centre') steps.push({ at: 0, actor: 'boss', move: { to: Z.spot[ph.spot], exact: 1 } });
		} else {
			steps.push({ at: ph.rise - 1, actor: 'boss', form: Z.form[ph.form] });
			if (ph.spot !== phases[i - 1].spot) steps.push({ at: ph.rise - 1, actor: 'boss', move: { to: Z.spot[ph.spot], exact: 1 } });
			steps.push({ at: ph.rise, show: ['boss'] });
		}
		steps.push({ at: ph.rise, actor: 'boss', seq: Z.seq.rise });
		steps.push({ at: ph.sink, actor: 'boss', seq: Z.seq.sink });
		if (ph.gone < loop) steps.push({ at: ph.gone, hide: ['boss'] });
	});

	// The clouds (3 x 3 from the tile given, their middle a tile in and a tile up) and the eggs, with their landing ticks.
	const clouds = [];
	const eggs = [];
	for (const ph of phases)
		for (const pa of ph.plan) {
			if (pa.act.k === 'cloud')
				for (const [tile, f] of [
					[pa.act.fast, Z.cloud.fast],
					[pa.act.slow, Z.cloud.slow],
				])
					clouds.push({ at: pa.tick, tile, f, land: landAt(ph, pa.tick + f.ticks), x: tile[0], y: tile[1] });
			if (pa.act.k === 'egg') eggs.push({ at: pa.tick, tile: pa.act.tile, hatch: landAt(ph, pa.tick + Z.egg.ticks) });
		}
	// A cloud's ticks on the loop (its 30 ticks can run past the loop's end into the next).
	const cloudUp = (c, t) => {
		const d = (((t - c.land) % loop) + loop) % loop;
		return d < Z.cloud.life;
	};

	// The tails: aimed at the tile he stands on as she swings, so he is held there that tick and steps off after.
	const tailsAt = phases.flatMap(ph => ph.plan.filter(pa => pa.act.k === 'tail').map(pa => ({ ...pa, ph })));

	const tiles = [];
	for (let x = -6; x <= 6; x++) for (let y = 2; y <= 4; y++) tiles.push([x, y]);
	for (const x of [-6, -5, -4, 4, 5, 6]) for (let y = -2; y <= 1; y++) tiles.push([x, y]);
	const open = tiles.filter(u => !clouds.some(c => inCloud(c, u)));
	const homes = open.length ? open : tiles;
	const home = homes[Math.floor(r() * homes.length)];
	const hold = new Map(tailsAt.map(pa => [pa.tick, home]));
	const tailTiles = [];
	const danger = (t, u) =>
		clouds.some(c => cloudUp(c, t) && inCloud(c, u)) || tailTiles.some(x => t === x.land && key(x.tile) === key(u));
	const idle = (t, u) => {
		const h = hold.get(t);
		if (h) return key(h) === key(u) ? 0 : 1e5;
		// Within his weapon's reach of where she is (about 8 tiles off her), else a little cost.
		const ph = phaseAt(t);
		return (toFoot(u, footprint(ph.spot)) > 8 ? 0.5 : 0) + 0.05 * cheb(u, home);
	};
	let plan = dodgePath({ loop, home, tiles, danger, idle });
	// Each swing at the tile he holds, then planned off it.
	for (const pa of tailsAt) {
		const tile = plan.path[pa.tick] || home;
		hold.set(pa.tick, tile);
		tailTiles.push({ tile, land: pa.tick + Z.tailLand });
	}
	plan = dodgePath({ loop, home, tiles, danger, idle });
	const path = plan.path;
	const tileAt = t => (t <= 0 ? home : path[Math.min(t - 1, loop - 1)]);
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false, ...(m.run ? { run: true } : {}) } });
	// A cloud he could not leave in time: its poison splat.
	for (const h of plan.hits) steps.push({ at: h, actor: 'me', hit: { amount: int(r, 1, 4), kind: 'poison' } });

	// Her actions.
	const prayer = [];
	for (const ph of phases) {
		let pray = Z.pray[ph.form];
		for (const pa of ph.plan) {
			const at = pa.tick;
			if (pa.act.k === 'tail') {
				steps.push({ at, actor: 'boss', seq: Z.seq.tail[pa.side] });
				continue;
			}
			steps.push({ at, actor: 'boss', seq: Z.seq.spit });
			if (pa.act.k === 'shot') {
				const s = Z.shot[pa.style];
				const want = pa.style === 'ranged' ? 'missiles' : 'magic';
				// The Jad phase: he switches right after each shot to the next one's style, so it is up as she spits.
				if (ph.jad && want !== pray) {
					prayer.push([Math.max(ph.rise + 1, at - int(r, 1, 2)), want]);
					pray = want;
				}
				steps.push({
					at,
					actor: 'boss',
					projectile: { id: s.proj, to: 'me', ticks: s.land, delay: s.delay, cycles: s.cycles, startHeight: s.sh, endHeight: s.eh, slope: s.slope, progress: s.progress },
				});
				const land = at + s.land;
				if (land < loop) steps.push({ at: land, actor: 'me', hit: { amount: pray === want ? 0 : int(r, 5, K.HIT_CAP) } });
				continue;
			}
			if (pa.act.k === 'cloud') {
				for (const c of clouds.filter(x => x.at === at)) {
					const f = c.f;
					steps.push({
						at,
						actor: 'boss',
						projectile: { id: f.proj, to: c.tile, ticks: f.ticks, delay: f.delay, cycles: f.cycles, startHeight: f.sh, endHeight: f.eh, slope: f.slope, progress: f.progress },
					});
				}
				continue;
			}
			const e = Z.egg;
			steps.push({
				at,
				actor: 'boss',
				projectile: { id: e.proj, to: pa.act.tile, ticks: e.ticks, delay: e.delay, cycles: e.cycles, startHeight: e.sh, endHeight: e.eh, slope: e.slope, progress: e.progress },
			});
		}
		if (Z.pray[ph.form] !== undefined && Z.pray[ph.form] !== null && !ph.jad) prayer.push([ph.rise + int(r, 1, 2), Z.pray[ph.form]]);
	}
	// The prayer he opens on: whatever he last had up (the loop's last switch), as it carries over the wrap.
	prayer.sort((a, b) => a[0] - b[0]);
	const opening = prayer.length ? prayer[prayer.length - 1][1] : 'missiles';
	for (const [at, s] of prayer) if (at < loop) steps.push({ at, actor: 'me', overhead: s });

	// The clouds as locs: shown as they land, gone 30 ticks on (a second copy carries one over the loop's end).
	const locs = [];
	clouds.forEach((c, i) => {
		const mid = [c.x + 1, c.y - 1];
		const rotation = int(r, 0, 3);
		const end = c.land + Z.cloud.life;
		locs.push({ id: `cloud${i}`, loc: Z.cloud.loc, at: mid, rotation, hidden: true, fit: false });
		steps.push({ at: c.land % loop, show: [`cloud${i}`] });
		if (end < loop) steps.push({ at: end, hide: [`cloud${i}`] });
		else if (end - loop > 0) {
			locs.push({ id: `cloud${i}w`, loc: Z.cloud.loc, at: mid, rotation, fit: false });
			steps.push({ at: end - loop, hide: [`cloud${i}w`] });
		}
	});

	// His attacks while she is up and in reach; the first after each hatch goes to the snakeling (one hit kills it).
	const up = t => {
		const ph = phaseAt(t);
		return t > ph.rise && t < ph.sink - 1;
	};
	const can = (t, u) => shoots && up(t) && toFoot(u, footprint(phaseAt(t).spot)) <= 9;
	const swings = attackTicks({ path, moves: plan.moves, speed: p.speed, start: int(r, 1, 3), can });
	const actors = [];
	const taken = new Set();
	eggs.forEach((e, i) => {
		const id = `snake${i}`;
		if (e.hatch >= loop - 2) return;
		const t = swings.find(x => x > e.hatch && !taken.has(x));
		const kind = r() < 0.5 ? 'melee' : 'magic';
		actors.push({ id, npc: Z.snakeling[kind], at: e.tile, hidden: true, fit: false, face: 'me' });
		steps.push({ at: e.hatch, show: [id] });
		steps.push({ at: e.hatch, actor: id, seq: Z.snakeling.spawn });
		const land = t === undefined ? loop : t + p.land;
		if (t === undefined || land + Z.snakeling.gone >= loop) {
			steps.push({ at: loop - 1, hide: [id] });
			return;
		}
		taken.add(t);
		steps.push({ at: t, actor: 'me', face: id });
		K.attack(steps, r, { ...p, sweep: false }, t, loop, { foe: id, amount: 1 });
		steps.push({ at: land, actor: id, seq: Z.snakeling.death });
		steps.push({ at: land + Z.snakeling.gone, hide: [id] });
		steps.push({ at: land, actor: 'me', face: 'boss' });
	});
	for (const t of swings) if (!taken.has(t)) K.attack(steps, r, p, t, loop);
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	return {
		loop,
		start: home,
		overhead: opening,
		actors,
		locs,
		sceneStart: int(r, 0, Math.max(0, loop - 14)),
		pitch: 1300,
		frame: [
			[-12, -5],
			[12, -5],
			[-12, 4],
			[12, 4],
		],
	};
}
