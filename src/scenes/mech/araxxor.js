// Araxxor on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim araxxor/data.ts,
// fight.ts, docs/bosses/araxxor.md; numbers there are from recorded kills).
//
// He attacks every 6 ticks: a melee swing (11480) at a player beside him, the splat a tick on (0-3 through Protect from
// Melee), else magic (11479, projectile 1622, start 30, end 120, heights 69 -> 50, progress 62, the hit and its impact
// 1625 4 ticks on, half through Protect from Magic). Every seventh attack is the special his first egg's colour picked:
// the spray (11478: nine acid blobs 2924 from his middle onto free tiles within 3 of the player, never under him, each
// ending 90 + 10 cycles a tile with the splash 2923, the pool (loc 54148) a tick after it ends) or the drip (11477: a
// blob homes on him, start 30, end 120; 4 ticks on he drips (1626) for 7 ticks and the tile he stood on the tick
// before gets a pool on each of the next 6 - the player walks a line to lay them away from where he fights). A player
// ending a tick on a pool takes 4-5.
//
// Scene tiles, viewed from the east (the tunnel side): x = map y - 9817, y = map x - 3638 (his south-west map tile
// (3631, 9814)); his 7 x 7 is x -3..3, y -7..-1, his middle (0, -4).

const A = {
	speed: 6,
	seq: { melee: 11480, magic: 11479, spray: 11478, drip: 11477 },
	magic: { id: 1622, impact: 1625, delay: 30, cycles: 120, startHeight: 69, endHeight: 50, slope: 35, progress: 62, land: 4, max: 21, prayed: 10 },
	blob: { id: 2924, splash: 2923, delay: 30, base: 90, startHeight: 170, endHeight: 0, slope: 35, progress: 200 },
	drip: { cycles: 120, land: 4, spot: 1626, ticks: 7, pools: 6 },
	pool: 54148,
	mid: [0, -4],
	melee: { max: 38, prayed: 3 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const key = u => `${u[0]},${u[1]}`;
const under = ([x, y]) => Math.abs(x) <= 3 && y >= -7 && y <= -1;
// Beside him, diagonals included (his melee reach).
const beside = ([x, y]) => !under([x, y]) && Math.abs(x) <= 4 && y >= -8 && y <= 0;

export function araxxorFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = 42;
	const roll = r();
	const special = roll < 0.45 ? 'spray' : roll < 0.9 ? 'drip' : null;
	// The drip's walk goes six tiles to his right along his row and back one row nearer the viewer.
	const row = melee ? 0 : int(r, 2, 3);
	const home = special === 'drip' ? [int(r, -4, -3), row] : [melee ? int(r, -3, 3) : int(r, -4, 4), row];
	const turns = [];
	for (let t = int(r, 0, 5); t < loop; t += A.speed) turns.push(t);
	const specialAt = special ? turns[int(r, 0, 1)] : -1;
	const locs = [];
	const moves = [];
	let walking = () => false;
	if (special === 'drip') {
		const D = specialAt + A.drip.land;
		const far = [home[0] + A.drip.pools, home[1]];
		const back = [home[0], home[1] + 1];
		moves.push({ at: D, to: far }, { at: D + A.drip.pools, to: back }, { at: D + 2 * A.drip.pools, to: home });
		for (let k = 1; k <= A.drip.pools; k++) {
			const id = `pool${k}`;
			locs.push({ id, loc: A.pool, at: [home[0] + k, home[1]], hidden: true, fit: false });
			steps.push({ at: D + k, show: [id] });
			steps.push({ at: loop - 1, hide: [id] });
		}
		for (let k = 0; k < A.drip.ticks; k++) steps.push({ at: D + k, actor: 'me', spot: { id: A.drip.spot, height: 0 } });
		walking = t => t >= D - 1 && t <= D + 2 * A.drip.pools + 1;
	}
	if (special === 'spray') {
		const free = [];
		for (let x = home[0] - 3; x <= home[0] + 3; x++)
			for (let y = home[1] - 3; y <= home[1] + 3; y++) {
				const u = [x, y];
				if (key(u) !== key(home) && !under(u) && y >= -9 && y <= 5) free.push(u);
			}
		K.shuffled(free, r)
			.slice(0, 9)
			.forEach((u, i) => {
				const end = A.blob.base + 10 * cheb(A.mid, u);
				const b = A.blob;
				steps.push({ at: specialAt, projectile: { id: b.id, from: A.mid, to: u, ticks: Math.ceil(end / 30), delay: b.delay, cycles: end, startHeight: b.startHeight, endHeight: b.endHeight, slope: b.slope, progress: b.progress } });
				steps.push({ at: specialAt, mapAnim: { id: b.splash, at: u, height: 0, delay: end } });
				const id = `pool${i}`;
				locs.push({ id, loc: A.pool, at: u, hidden: true, fit: false });
				steps.push({ at: specialAt + Math.floor(end / 30) + 1, show: [id] });
				steps.push({ at: loop - 1, hide: [id] });
			});
	}
	for (const m of moves) steps.push({ at: m.at, actor: 'me', move: { to: m.to, click: false } });

	// Protect from Melee beside him, Protect from Magic at range.
	const pray = beside(home) ? 'melee' : 'magic';
	for (const t of turns) {
		if (t === specialAt) {
			steps.push({ at: t, actor: 'boss', seq: A.seq[special] });
			if (special === 'drip')
				steps.push({ at: t, actor: 'boss', projectile: { id: A.blob.id, to: 'me', ticks: A.drip.land, delay: A.blob.delay, cycles: A.drip.cycles, startHeight: A.blob.startHeight, endHeight: 30, slope: A.blob.slope, progress: A.blob.progress } });
			continue;
		}
		// A swing at him beside him (on his home tile; the drip walk takes him out of reach and back).
		if (pray === 'melee' && !walking(t)) {
			steps.push({ at: t, actor: 'boss', seq: A.seq.melee });
			if (t + 1 < loop) steps.push({ at: t + 1, actor: 'me', hit: { amount: int(r, 0, A.melee.prayed) } });
			continue;
		}
		const m = A.magic;
		steps.push({ at: t, actor: 'boss', seq: A.seq.magic });
		steps.push({ at: t, actor: 'boss', projectile: { id: m.id, to: 'me', ticks: m.land, delay: m.delay, cycles: m.cycles, startHeight: m.startHeight, endHeight: m.endHeight, slope: m.slope, progress: m.progress } });
		// A shot late in the loop lands early in the next (its flight carries over the wrap).
		steps.push({ at: (t + m.land) % loop, actor: 'me', spot: { id: m.impact, height: 50 } });
		steps.push({ at: (t + m.land) % loop, actor: 'me', hit:{ amount: int(r, 0, pray === 'magic' ? m.prayed : m.max) } });
	}
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) if (!walking(t)) K.attack(steps, r, p, t, loop);
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const open = specialAt >= 0 ? Math.max(0, specialAt - int(r, 1, 3)) : int(r, 0, 10);
	return { loop, start: home, overhead: pray, locs, sceneStart: open };
}
