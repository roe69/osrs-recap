// The Balance Elemental (While Guthix Sleeps) on the recap's boss cards: its cycle of styles, from the quest's one
// recorded fight (replays/community/quests/OSRS-WhileGuthixSleeps-1696-rev226, its transcript t600-990) and the wiki
// (Balance Elemental: 750 hitpoints, "a special drain attack, followed by ... normal attacks", the first attack after
// each style change the drain; the head shows the style, white = melee despite the projectile).
//
// It changes style with a seq (to magic 11338, to ranged 11350, to melee 11344; the recording also has 11339, 11351,
// 11345 for the same changes) and its head (here its forms: ranged 13528, melee 13529, magic 13530); 3 ticks later
// (2 later in the fight's last stretch) comes the drain, then three standard attacks 5 ticks apart (6 early in the fight,
// 4 late) and 5 ticks on the next change. Each attack is a projectile, its impact sent with it delayed to its end
// cycle and its splat ceil(end / 30) ticks on (start, end at d tiles from its 3 x 3):
// - ranged: standard 11354, 2881 (40 -> 50 + 10d, progress 128), 2882 on the player as it lands (height 124); drain
//   11355, 2889 on the player as it is cast, 2890 (75 -> 95 + 10d, progress 255), 2891 as it lands;
// - magic: standard 11342, 2878 on the player as it is cast, 2879 (43 -> 63 + 10d, slope 10, progress 175), 2880 as
//   it lands (124); drain 11343, 2883 as cast, 2884 (75 -> 95 + 10d, progress 255), 2885 as it lands;
// - melee: every attack 11349, 2886 as cast, 2887 (75 -> 95 + 10d, progress 255), 2888 as it lands.
// The player switches prayer to the new head a tick or two after it changes (the wiki: about 2 ticks to react).
// UNVERIFIED: which of a pair of change seqs goes with which change (the recording plays both; the first is used),
// the damage under the right prayer (taken as 0) and the order of the three styles (random in the recording).
//
// Scene tiles: the temple seen from the east (the players' side): x = map y - 4383, y = map x - 4135; its 3 x 3 is
// x -1..1, y -3..-1.

const B = {
	forms: { missiles: 13528, melee: 13529, magic: 13530 },
	change: { magic: 11338, missiles: 11350, melee: 11344 },
	drainAfter: 3,
	speed: 5,
	standards: 3,
	shot: { startHeight: 75, endHeight: 30 },
	missiles: {
		std: { seq: 11354, proj: 2881, start: 40, base: 50, slope: 0, progress: 128, impact: 2882, impactH: 124 },
		drain: { seq: 11355, cast: 2889, proj: 2890, start: 75, base: 95, slope: 0, progress: 255, impact: 2891, impactH: 0 },
	},
	magic: {
		std: { seq: 11342, cast: 2878, proj: 2879, start: 43, base: 63, slope: 10, progress: 175, impact: 2880, impactH: 124 },
		drain: { seq: 11343, cast: 2883, proj: 2884, start: 75, base: 95, slope: 0, progress: 255, impact: 2885, impactH: 0 },
	},
	melee: {
		std: { seq: 11349, cast: 2886, proj: 2887, start: 75, base: 95, slope: 0, progress: 255, impact: 2888, impactH: 0 },
		drain: { seq: 11349, cast: 2886, proj: 2887, start: 75, base: 95, slope: 0, progress: 255, impact: 2888, impactH: 0 },
	},
	max: 40,
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

export function balanceFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -2, 2), int(r, 3, 4)];
	const d = Math.max(Math.max(0, Math.abs(home[0]) - 1), home[1] + 1);
	// Three styles, each once, in a random order (the loop's first never the last).
	const order = K.shuffled(['magic', 'missiles', 'melee'], r);
	const segment = B.drainAfter + B.speed * B.standards + B.speed;
	const loop = segment * 3;
	const prays = [];
	const attackOn = new Set();
	order.forEach((style, i) => {
		const T = i * segment;
		steps.push({ at: T, actor: 'boss', form: B.forms[style], seq: B.change[style] });
		const right = r() < 0.9;
		const switchAt = T + int(r, 1, 2);
		prays.push([switchAt, right ? style : order[(i + 2) % 3]]);
		for (let k = 0; k <= B.standards; k++) {
			const at = T + B.drainAfter + k * B.speed;
			const a = B[style][k === 0 ? 'drain' : 'std'];
			const end = a.base + 10 * d;
			const land = at + Math.ceil(end / 30);
			steps.push({ at, actor: 'boss', seq: a.seq });
			if (a.cast) steps.push({ at, actor: 'me', spot: { id: a.cast, height: 0 } });
			steps.push({ at, actor: 'boss', projectile: { id: a.proj, to: 'me', ticks: Math.ceil(end / 30), delay: a.start, cycles: end, ...B.shot, slope: a.slope, progress: a.progress } });
			// Its impact goes out with it, delayed to its end cycle, so it pops as the shot arrives; the splat comes on the
			// tick after (ceil: 1696 t612-1058, every shot's [spotanim] delay = its endtime).
			const pop = end % 30;
			steps.push({ at: (at + Math.floor(end / 30)) % loop, actor: 'me', spot: { id: a.impact, height: a.impactH, ...(pop ? { delay: pop } : {}) } });
			// Its own prayer up as it lands blocks it; a late switch (1 in 10) lets the change's first hits through.
			const prayed = right || land >= switchAt + 3;
			steps.push({ at: land % loop, actor: 'me', hit: { amount: prayed ? 0 : int(r, 1, Math.min(B.max, K.HIT_CAP)) } });
			attackOn.add(at);
		}
		if (!right) prays.push([switchAt + 3, style]);
	});
	const ups = prays.map(([t, s]) => [t % loop, s]).sort((a, b) => a[0] - b[0]);
	const opening = ups[ups.length - 1][1];
	let up = opening;
	for (const [t, s] of ups) {
		if (s !== up) steps.push({ at: t, actor: 'me', overhead: s });
		up = s;
	}
	// He stands and fights it (it never needs to come to him: every style it has reaches him).
	for (let t = int(r, 0, p.speed - 1); t + p.speed <= loop; t += p.speed) K.attack(steps, r, p, t, loop);
	return { loop, start: home, overhead: opening, sceneStart: int(r, 0, loop - 12) };
}
