// What the God Wars generals' boss cards share (graardor.js, kree-arra.js, zilyana.js, kril.js): the stage of the
// fight (which bodyguards are already down) and the player's swings and steps about his home tile.

export const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
export const weighted = (r, table) => {
	let n = r() * table.reduce((s, [, w]) => s + w, 0);
	for (const [name, w] of table) {
		if (n < w) return name;
		n -= w;
	}
	return table[0][0];
};

// A whole number of the generals' 2, 3 and 6 tick turns, the bodyguards' 5 and the player's 2-6.
export const GWD_LOOP = 60;

// The bodyguards at this stage of the fight: all three up about half the time, else one or two already killed (they
// come back only with their general, so a dead one stays down for the rest of the fight).
export const guardsAt = (set, r) => {
	if (!set) return null;
	const down = r() < 0.5 ? 0 : int(r, 1, set.guards.length - 1);
	const dead = new Set(
		set.guards
			.map(g => [g, r()])
			.sort((a, b) => a[1] - b[1])
			.slice(0, down)
			.map(([g]) => g),
	);
	const guards = set.guards.filter(g => !dead.has(g));
	const melee = set.melee && !dead.has(set.melee) ? set.melee : null;
	return { ...set, guards, melee };
};

// The player's swings from a drawn start every `speed` ticks, on the boss (one splat each, wrapped into the loop).
export const swingTicks = (steps, r, p, loop, K) => {
	const out = [];
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) {
		K.attack(steps, r, p, t, loop);
		out.push(t);
	}
	return out;
};
