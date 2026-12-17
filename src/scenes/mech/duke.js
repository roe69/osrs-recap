// Duke Sucellus on the recap's boss cards: a random stage of his (normal mode) fight each showing, on the game's clock
// (sim duke/data.ts, fight.ts, docs/bosses/duke.md; numbers there are from recordings, the dance from the wiki's
// Strategies page).
//
// He never moves or turns (turn speed 0). Standard attacks every 5 ticks (4 once enraged, at 25%): with the player on
// the front row (the pillar tiles beside him included) his icicles (10176, 2439 on him, the spikes 2440-2443 along
// his south edge) chip 0-5 through Protect from Melee on the tick, and the slam 2 ticks on hits whoever stood on a
// spike tile at the end of the tick before (13-42 prayed). Off the row he throws his magic (10177, 2434 from cycle 50
// to 120, 350 -> 100, slope 5, progress 32; 2435 and the hit 4 ticks on). Every fifth standard attack is the gaze
// (10180): the tile at the end of +3 must be a pillar tile or +5 hits 80-101 and freezes (369); his next attack is 6
// after it. Gas flares: after N standard attacks (5 above 75% hitpoints, 4 above 25%, else 3; never straight after a
// gaze) a volley of 1 spit (2 below half, 3 apart; 10178, 2436 from cycle 20 to 90, 350 -> 0) at the vent nearest the
// player, skipping one already erupting; the vent rises 2 on (2431), puffs 2432 every 2 ticks from 2 after that (7
// times, one less for a volley's second spit and once enraged; 10-12 on whoever stood in it the tick before), 2433 2
// after the last. After a volley of 2 his next attack is speed - 1 after the last spit, after 1 a full speed.
// Players pray melee all fight and stand on a pillar tile, stepping in to swing (melee) and out before each slam,
// across to the other pillar for the gaze and the gas, so he never casts magic.
//
// The stage is drawn at twice the world's size beside him (stage scale 2): a scene tile is two world tiles, so the
// spike tiles (x 3036-3042) are scene x -1..1 on row 0, the pillar tiles (3034-3035, 3043-3044) x -2 and 2, and each
// vent is the scene tiles its 3 x 3 covers (x -2..-1, 0 or 1..2 by rows 0-1, 2-3, 4-5), its graphics on one of them.
// Not shown: the poison preparation before he wakes (a ring boss cannot be drawn asleep and change form).

import { attackTicks, dodgePath } from '../dodge.js';

const D = {
	speed: 5,
	enragedSpeed: 4,
	afterGaze: 6,
	gazeEvery: 5,
	spitGap: 3,
	seq: { melee: 10176, magic: 10177, spit: 10178, gaze: 10180 },
	spot: { melee: 2439, ventSpawn: 2431, puff: 2432, ventGone: 2433, frozen: 369 },
	// Spike graphic by world tiles from his middle column: 0 = 2443 .. 3 = 2440.
	spikes: [2443, 2442, 2441, 2440],
	slam: 2,
	gazeRead: 3,
	gazeHit: 5,
	magic: { proj: 2434, impact: 2435, delay: 50, cycles: 120, sh: 350, eh: 100, slope: 5, progress: 32, hit: 4 },
	spit: { proj: 2436, delay: 20, cycles: 90, sh: 350, eh: 0, slope: 5, progress: 32 },
	vent: { rise: 2, firstGas: 2, gasEvery: 2, puffs: 7, goneAfter: 2, spawnDelay: 30 },
	dmg: { icicle: [0, 5], slam: [13, 42], magic: [10, 48], gaze: [80, 101], gas: [10, 12] },
};
// Stages of the fight by his hitpoints: standard attacks to the next volley, spits a volley, enraged.
const STAGES = [
	{ share: 0.9, every: 5, spits: 1, enraged: false },
	{ share: 0.62, every: 4, spits: 1, enraged: false },
	{ share: 0.38, every: 4, spits: 2, enraged: false },
	{ share: 0.15, every: 3, spits: 2, enraged: true },
];
// The nine vents: world centre (x from his middle, y toward the viewer from the front row) and the scene tiles under it.
const VENTS = [1, 5, 9].flatMap(wy =>
	[-3, 0, 3].map(wx => {
		const xs = wx < 0 ? [-2, -1] : wx > 0 ? [1, 2] : [0];
		const ys = [(wy - 1) / 2, (wy + 1) / 2];
		return { c: [wx, wy], at: [Math.sign(wx) * 2, (wy + 1) / 2], cover: xs.flatMap(x => ys.map(y => [x, y])) };
	}),
);
const TILES = [];
for (let y = 0; y <= 3; y++) for (let x = -2; x <= 2; x++) TILES.push([x, y]);
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const onSpikes = u => u[1] === 0 && Math.abs(u[0]) <= 1;
const onPillar = u => u[1] === 0 && Math.abs(u[0]) === 2;
const onRow = u => u[1] === 0;

// His turns from a drawn point of the cycle until the cycle comes round again: that span is the loop.
function cycle(r, stage) {
	const speed = stage.enraged ? D.enragedSpeed : D.speed;
	let g = int(r, 0, D.gazeEvery - 1);
	let f = int(r, 0, stage.every - 1);
	let justGazed = false;
	let t = 0;
	const turns = [];
	const seen = new Map();
	for (;;) {
		const key = `${g},${f},${justGazed}`;
		if (seen.has(key)) {
			const from = seen.get(key);
			return { turns: turns.slice(from.i).map(u => ({ ...u, at: u.at - from.t })), loop: t - from.t };
		}
		seen.set(key, { t, i: turns.length });
		if (g === D.gazeEvery) {
			turns.push({ at: t, kind: 'gaze' });
			g = 0;
			t += D.afterGaze;
			justGazed = true;
		} else if (f >= stage.every && !justGazed) {
			for (let k = 0; k < stage.spits; k++) turns.push({ at: t + k * D.spitGap, kind: 'spit', k });
			t += (stage.spits - 1) * D.spitGap + (stage.spits > 1 ? speed - 1 : speed);
			f = 0;
			justGazed = false;
		} else {
			turns.push({ at: t, kind: 'std' });
			g++;
			f++;
			t += speed;
			justGazed = false;
		}
	}
}

export function dukeFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const stage = STAGES[int(r, 0, STAGES.length - 1)];
	const c = cycle(r, stage);
	const loop = c.loop;
	const puffCount = u => D.vent.puffs - u.k - (stage.enraged ? 1 : 0);
	// Ticks from a spit to its vent's last graphic.
	const life = u => D.vent.rise + D.vent.firstGas + D.vent.gasEvery * puffCount(u);
	// The loop opens with no vent erupting (so each volley is planned in the order he meets them).
	const shifts = [];
	for (let s = 0; s < loop; s++) if (c.turns.every(u => u.kind !== 'spit' || ((u.at + s) % loop >= 1 && ((u.at + s) % loop) + life(u) < loop))) shifts.push(s);
	const shift = shifts.length ? shifts[int(r, 0, shifts.length - 1)] : int(r, 1, 3);
	const turns = c.turns.map(u => ({ ...u, at: (u.at + shift) % loop })).sort((a, b) => a.at - b.at);
	const wrap = t => ((t % loop) + loop) % loop;
	const home = [r() < 0.5 ? -2 : 2, 0];
	const spits = turns.filter(u => u.kind === 'spit');
	const ventOf = (u, at) => {
		// Erupting: risen before this tick and not gone yet.
		const busy = spits.filter(s => {
			const d = wrap(u.at - s.at - D.vent.rise);
			return s !== u && s.vent && d > 0 && d < D.vent.firstGas + D.vent.gasEvery * puffCount(s) + D.vent.goneAfter;
		});
		const w = [at[0] * 2, at[1] * 2];
		let best = null;
		let bd = Infinity;
		for (const v of VENTS) {
			if (busy.some(s => s.vent === v)) continue;
			const d = (v.c[0] - w[0]) ** 2 + (v.c[1] - w[1]) ** 2;
			if (d < bd) [best, bd] = [v, d];
		}
		return best;
	};
	const puffTicks = u => Array.from({ length: puffCount(u) }, (_, i) => wrap(u.at + D.vent.rise + D.vent.firstGas + i * D.vent.gasEvery));
	const danger = (t, u) => {
		for (const s of turns) {
			if (s.kind === 'std' && (t === s.at ? !onRow(u) : t === wrap(s.at + D.slam) && onSpikes(u))) return true;
			if (s.kind === 'gaze' && t === wrap(s.at + D.gazeRead + 1) && !onPillar(u)) return true;
			if (s.kind === 'spit' && s.vent && s.vent.cover.some(v => same(v, u)) && puffTicks(s).includes(t)) return true;
			// Where he stood when a spit was aimed stays put (he cannot know where the next one goes).
			if (s.kind === 'spit' && s.from && t === s.at && !same(u, s.from)) return true;
		}
		return false;
	};
	const idle = (t, u) => (melee ? (onSpikes(u) ? 0 : 1) : same(u, home) ? 0 : 1);
	// Each spit in turn is aimed at where he stands planning for only the spits before it.
	for (const s of spits) {
		const before = dodgePath({ loop, home, tiles: TILES, danger, idle, reach: 1 });
		s.from = before.path[wrap(s.at - 1)];
		s.vent = ventOf(s, s.from);
	}
	const plan = dodgePath({ loop, home, tiles: TILES, danger, idle, reach: 1 });
	const at = t => plan.path[wrap(t)];
	for (const m of plan.moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false } });

	for (const u of turns) {
		const t = u.at;
		if (u.kind === 'gaze') {
			steps.push({ at: t, actor: 'boss', seq: D.seq.gaze });
			if (!onPillar(at(t + D.gazeRead))) {
				steps.push({ at: wrap(t + D.gazeHit), actor: 'me', spot: { id: D.spot.frozen, height: 0 } });
				steps.push({ at: wrap(t + D.gazeHit), actor: 'me', hit: { amount: int(r, ...D.dmg.gaze) } });
			}
			continue;
		}
		if (u.kind === 'spit') {
			const v = u.vent;
			const s = D.spit;
			steps.push({ at: t, actor: 'boss', seq: D.seq.spit });
			steps.push({
				at: t,
				actor: 'boss',
				projectile: { id: s.proj, to: v.at, ticks: Math.ceil(s.cycles / 30), delay: s.delay, cycles: s.cycles, startHeight: s.sh, endHeight: s.eh, slope: s.slope, progress: s.progress },
			});
			steps.push({ at: wrap(t + D.vent.rise), mapAnim: { id: D.spot.ventSpawn, at: v.at, height: 0, delay: D.vent.spawnDelay } });
			const puffs = puffTicks(u);
			for (const pt of puffs) {
				steps.push({ at: pt, mapAnim: { id: D.spot.puff, at: v.at, height: 0 } });
				if (v.cover.some(c => same(c, at(pt - 1)))) steps.push({ at: pt, actor: 'me', hit: { amount: int(r, ...D.dmg.gas) } });
			}
			steps.push({ at: wrap(puffs[puffs.length - 1] + D.vent.gasEvery), mapAnim: { id: D.spot.ventGone, at: v.at, height: 0 } });
			continue;
		}
		// A standard attack: his icicles at a player on the front row, else his magic.
		if (onRow(at(t - 1))) {
			steps.push({ at: t, actor: 'boss', seq: D.seq.melee, spot: { id: D.spot.melee, height: 0 } });
			for (const x of [-1, 0, 1]) steps.push({ at: t, mapAnim: { id: D.spikes[Math.min(3, Math.abs(x) * 2)], at: [x, 0], height: 0 } });
			steps.push({ at: t, actor: 'me', hit: { amount: int(r, ...D.dmg.icicle) } });
			if (onSpikes(at(t + D.slam - 1))) steps.push({ at: wrap(t + D.slam), actor: 'me', hit: { amount: int(r, ...D.dmg.slam) } });
			continue;
		}
		const m = D.magic;
		steps.push({ at: t, actor: 'boss', seq: D.seq.magic });
		steps.push({
			at: t,
			actor: 'boss',
			projectile: { id: m.proj, to: 'me', ticks: Math.ceil(m.cycles / 30), delay: m.delay, cycles: m.cycles, startHeight: m.sh, endHeight: m.eh, slope: m.slope, progress: m.progress },
		});
		steps.push({ at: wrap(t + m.hit), actor: 'me', spot: { id: m.impact, height: 0 } });
		steps.push({ at: wrap(t + m.hit), actor: 'me', hit: { amount: int(r, ...D.dmg.magic) } });
	}
	// His swings: melee only from a spike tile (the tiles straight in front of him).
	const can = (t, u) => !melee || onSpikes(u);
	for (const a of attackTicks({ path: plan.path, moves: plan.moves, speed: p.speed, start: int(r, 0, p.speed - 1), can })) K.attack(steps, r, p, a, loop);
	// The card opens a couple of ticks before the first gaze or volley a few ticks in.
	const lead = turns.find(u => u.kind !== 'std' && u.at >= 3) || turns.find(u => u.kind !== 'std');
	return { loop, start: home, overhead: 'melee', sceneStart: lead ? Math.max(0, lead.at - int(r, 1, 2)) : 0 };
}
