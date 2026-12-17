// A fighter's tiles through a scene that dodges floor hazards (Sol Heredit's spears and shields, his crystals' beams,
// the Hunllef's floor and tornadoes, the Whisperer's tentacles): the cheapest walk over the loop that stands on no
// hazard, starting and ending on his home tile (the loop restarts with him there). Scene tiles, x to the viewer's
// right, y toward the viewer.

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const HIT = 1000;

/**
 * loop      ticks in the loop
 * home      his tile at the start and end
 * tiles     every tile he may stand on
 * danger    (t, tile) -> true when standing on `tile` at the end of tick t - 1 gets him hit on tick t (the game reads
 *           the tile a hit or a hazard checks at the end of the tick before)
 * idle      (t, tile) -> the cost of standing there at the end of tick t (away from where he attacks from)
 * reach     tiles a tick: 2 (a run), or 1 in a scaled scene (a scene tile there is already a run's two)
 * pass      (from, to) -> false for a step he cannot take (a run whose middle tile is the boss)
 * Returns { path: tile at the end of each tick, moves: [{ at, to, run }], hits: ticks he is hit }.
 */
export function dodgePath({ loop, home, tiles, danger, idle = () => 0, reach = 2, pass = () => true }) {
	const n = tiles.length;
	const h = tiles.findIndex(t => t[0] === home[0] && t[1] === home[1]);
	if (h < 0) throw new Error('dodgePath: home is not a tile');
	const near = tiles.map(a => tiles.map((b, j) => [j, cheb(a, b)]).filter(([j, d]) => d <= reach && pass(a, tiles[j])));
	const cost = Array.from({ length: loop }, () => new Float64Array(n).fill(Infinity));
	const from = Array.from({ length: loop }, () => new Int32Array(n).fill(-1));
	// A step costs (a run a little more), so he walks only to dodge and comes back once it is clear.
	const step = d => (d === 0 ? 0 : d === 1 ? 2 : 3);
	for (let t = 0; t < loop; t++) {
		for (let i = 0; i < n; i++) {
			const before = t === 0 ? (i === h ? 0 : Infinity) : cost[t - 1][i];
			if (before === Infinity) continue;
			const hurt = danger(t, tiles[i]) ? HIT : 0;
			for (const [j, d] of near[i]) {
				const c = before + hurt + step(d) + idle(t, tiles[j]);
				if (c < cost[t][j]) {
					cost[t][j] = c;
					from[t][j] = i;
				}
			}
		}
	}
	const idx = new Array(loop);
	idx[loop - 1] = h;
	for (let t = loop - 1; t > 0; t--) idx[t - 1] = from[t][idx[t]];
	const path = idx.map(i => tiles[i]);
	const moves = [];
	const hits = [];
	for (let t = 0; t < loop; t++) {
		const prev = t === 0 ? home : path[t - 1];
		if (danger(t, prev)) hits.push(t);
		const d = cheb(prev, path[t]);
		if (d) moves.push({ at: t, to: path[t], ...(d === 2 ? { run: true } : {}) });
	}
	return { path, moves, hits };
}

/**
 * The same walk while chasers hunt him (the Hunllef's tornadoes): each chaser steps a tile a tick (diagonals too)
 * toward the tile he ended the tick before on, from the tick after `from` through `until`, and touches him when it
 * steps onto that tile. Planned a tick at a time: he runs from them as a player kites, off the hazards, and is home
 * by the loop's end (following the hazards-only plan where no chaser is near). Returns dodgePath's result plus `contacts` (ticks a chaser touched him) and `chased` (each
 * chaser's tile per tick it stepped, a Map tick -> tile).
 */
export function kitePath({ loop, home, tiles, danger, chasers, idle = () => 0 }) {
	// The hazards alone planned ahead (dodgePath): he follows that walk unless a chaser makes him leave it.
	const guide = dodgePath({ loop, home, tiles, danger, idle }).path;
	const step = d => (d === 0 ? 0 : d === 1 ? 2 : 3);
	const sign = Math.sign;
	const pos = chasers.map(c => c.at);
	const chased = chasers.map(() => new Map());
	const path = [];
	const moves = [];
	const hits = [];
	const contacts = [];
	// Ticks from each tile to home over the tiles (a run is 2 a tick), so he can always still get back in time.
	const key = u => `${u[0]},${u[1]}`;
	const toHome = new Map([[key(home), 0]]);
	for (let frontier = [home]; frontier.length; ) {
		const next = [];
		for (const a of frontier)
			for (const b of tiles)
				if (!toHome.has(key(b)) && cheb(a, b) <= 2) {
					toHome.set(key(b), toHome.get(key(a)) + 1);
					next.push(b);
				}
		frontier = next;
	}
	let cur = home;
	for (let t = 0; t < loop; t++) {
		if (danger(t, cur)) hits.push(t);
		chasers.forEach((c, j) => {
			if (t <= c.from || t > c.until) return;
			const p = pos[j];
			pos[j] = [p[0] + sign(cur[0] - p[0]), p[1] + sign(cur[1] - p[1])];
			chased[j].set(t, pos[j]);
			if (pos[j][0] === cur[0] && pos[j][1] === cur[1]) contacts.push(t);
		});
		const live = chasers.map((c, j) => (t + 1 > c.from && t + 1 <= c.until && t >= c.from ? pos[j] : null)).filter(Boolean);
		let best = null;
		for (const u of tiles) {
			const d = cheb(cur, u);
			if (d > 2) continue;
			const away = live.length ? Math.min(...live.map(p => cheb(p, u))) : 9;
			// A hazard hurts every tick he stays on it, a chaser once: the hazards come first.
			const s =
				(danger(t + 1, u) ? HIT : 0) +
				(danger(t + 2, u) ? 5 : 0) +
				// Trapped: nowhere within a run of it is clear the tick after.
				(tiles.every(v => cheb(u, v) > 2 || danger(t + 2, v)) ? HIT / 2 : 0) +
				(away <= 1 ? HIT / 4 : 0.6 * Math.max(0, 4 - away)) +
				step(d) +
				4 * cheb(u, guide[t]) +
				((toHome.get(key(u)) ?? 1e3) > loop - 1 - t ? 1e6 : 0);
			if (!best || s < best.s) best = { s, u };
		}
		const d = cheb(cur, best.u);
		if (d) moves.push({ at: t, to: best.u, ...(d === 2 ? { run: true } : {}) });
		cur = best.u;
		path.push(cur);
	}
	return { path, moves, hits, contacts, chased };
}

/**
 * His attacks: every `speed` ticks at the most, from `start`, only where `can(t, tile)` and never on a tick he steps
 * or the tick before one (a swing plays out standing), until `until` (exclusive).
 */
export function attackTicks({ path, moves, speed, start = 0, until = path.length, can = () => true, skip = new Set() }) {
	const stepping = new Set(moves.flatMap(m => [m.at, m.at - 1]));
	const out = [];
	for (let t = start; t < until; t++) {
		if (stepping.has(t) || skip.has(t) || !can(t, path[t])) continue;
		if (out.length && t - out[out.length - 1] < speed) continue;
		out.push(t);
	}
	return out;
}
