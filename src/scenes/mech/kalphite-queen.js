// The Kalphite Queen on the recap's boss cards: her grounded form (the one on the stage) at a random stretch each
// showing, on the game's clock (sim kalphite-queen/data.ts, fight.ts, docs/bosses/kalphite-queen.md; numbers there
// are from 52 recorded kills).
//
// She attacks every 4 ticks, max 31: on a side tile melee, ranged or magic at equal odds, elsewhere ranged or magic.
// Melee (jaws 6241 or claws 1185) lands that tick. Ranged (6240, spines 288, start 30, end 26 + 8 a tile, heights
// 30 -> 31, slope 20, progress 255) lands floor(end / 30) ticks on. Magic (1172 with 278 on her, the orb 280, start 45,
// end 40 + 15 a tile, heights 65 -> 43, slope 10, progress 144) lands 2 + ceil(3 (d - 1) / 4) ticks on with 281 on
// the player. Each is blocked by its protection prayer: a melee fighter on her side camps Protect from Magic (her
// overheads stand for nothing), a ranger a few tiles off flicks Missiles and Magic as each attack lands.
//
// Scene tiles, viewed from the east: x = map y - 9498, y = map x - 3479 (her south-west map tile (3474, 9496)); her
// 5 x 5 is x -2..2, y -5..-1.

const Q = {
	speed: 4,
	seq: { jaws: 6241, claws: 1185, ranged: 6240, magic: 1172 },
	spines: { id: 288, delay: 30, base: 26, perTile: 8, startHeight: 30, endHeight: 31, slope: 20, progress: 255 },
	orb: { id: 280, cast: 278, impact: 281, delay: 45, base: 40, perTile: 15, startHeight: 65, endHeight: 43, slope: 10, progress: 144 },
	max: 31,
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const side = ([x, y]) => (y === 0 && Math.abs(x) <= 2) || (y >= -5 && y <= -1 && Math.abs(x) === 3);
const edge = ([x, y]) => Math.max(Math.max(0, Math.abs(x) - 2), Math.max(0, y + 1, -5 - y));

export function kalphiteQueenFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = 40;
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), 4];
	const near = side(home);
	const d = Math.max(1, edge(home));
	// Her attacks first, then his prayer.
	const lands = [];
	for (let t = int(r, 0, 3); t < loop; t += Q.speed) {
		const kinds = near ? ['melee', 'ranged', 'magic'] : ['ranged', 'magic'];
		const k = kinds[int(r, 0, kinds.length - 1)];
		if (k === 'melee') {
			steps.push({ at: t, actor: 'boss', seq: r() < 0.5 ? Q.seq.jaws : Q.seq.claws });
			steps.push({ at: t, actor: 'me', hit: { amount: r() < 0.3 ? 0 : int(r, 1, Q.max) } });
			continue;
		}
		const s = k === 'ranged' ? Q.spines : Q.orb;
		const end = s.base + s.perTile * d;
		const land = t + (k === 'ranged' ? Math.max(1, Math.floor(end / 30)) : 2 + Math.ceil((3 * (d - 1)) / 4));
		steps.push({ at: t, actor: 'boss', seq: Q.seq[k], ...(k === 'magic' ? { spot: { id: Q.orb.cast, height: 0 } } : {}) });
		steps.push({ at: t, actor: 'boss', projectile: { id: s.id, to: 'me', ticks: Math.ceil(end / 30), delay: s.delay, cycles: end, startHeight: s.startHeight, endHeight: s.endHeight, slope: s.slope, progress: s.progress } });
		// A shot late in the loop lands early in the next (its flight carries over the wrap). The orb's impact goes out
		// with it, delayed to its end cycle (sim fight.ts, as the game sends it), so it pops as the orb arrives, ticks
		// before the splat.
		lands.push({ land: land % loop, want: k === 'ranged' ? 'missiles' : 'magic', orb: k === 'magic' ? (t + Math.floor(end / 30)) % loop : -1, delay: end % 30 });
	}
	// A ranger has each style up on the tick its attack lands; a melee fighter keeps Protect
	// from Magic up and takes the spines.
	const clicks = new Map();
	if (!melee) for (const l of lands) clicks.set(l.land, l.want);
	const upAt = [];
	for (let t = 0, cur = 'magic'; t < loop; t++) upAt.push((cur = clicks.get(t) ?? cur));
	for (const [t, w] of clicks) if (t >= 0) steps.push({ at: t, actor: 'me', overhead: w });
	for (const l of lands) {
		if (l.orb >= 0) steps.push({ at: l.orb, actor: 'me', spot: { id: Q.orb.impact, height: 0, ...(l.delay ? { delay: l.delay } : {}) } });
		steps.push({ at: l.land, actor: 'me', hit: { amount: upAt[l.land] === l.want ? 0 : int(r, 0, Q.max) } });
	}
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) K.attack(steps, r, p, t, loop);
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	return { loop, start: home, overhead: 'magic', sceneStart: int(r, 0, 12) };
}
