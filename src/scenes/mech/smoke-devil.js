// The Thermonuclear smoke devil on the recap's boss cards: a random stage of its fight each showing, on the game's
// clock (sim smoke-devil/data.ts, fight.ts, docs/bosses/smoke-devil.md; numbers there are from 49 recorded kills).
//
// It is not aggressive: it stands until the player's first hit lands and throws its smoke 1 tick later, then every 2
// ticks (3847, projectile 644 from its middle, start cycle 32, end 46 + 10 a tile of edge distance, heights 246 -> 160,
// slope 5, progress 0), the smoke (643 at height 92) on him as it ends and the splat floor(end / 30) ticks on (at
// least 1), max 8, typeless: no protection prayer blocks it, his mask keeps the dungeon's smoke out. It flinches (3848)
// on a tick his attack launches at it when it does not attack.
//
// Scene tiles, viewed from the east (the crevice the player comes in by): x = map y - 9454, y = map x - 2364; its
// 4 x 4 (south-west map tile (2360, 9452)) is x -2..1, y -4..-1.

const T = {
	speed: 2,
	seq: { attack: 3847, defend: 3848 },
	proj: { id: 644, delay: 32, base: 46, perTile: 10, startHeight: 246, endHeight: 160, slope: 5, progress: 0 },
	smoke: 643,
	max: 8,
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const edge = ([x, y]) => Math.max(Math.max(0, -1 - x, x - 1), Math.max(0, y + 1, -4 - y));

export function smokeDevilFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const loop = 40;
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -3, 3), int(r, 2, 4)];
	// The stage: the opening (it stands until his first hit lands) or the middle of the fight.
	const opening = r() < 0.4;
	const mine = [];
	// In an opening none of his hits may land past the loop's end (it would land on the next loop's quiet start).
	for (let t = opening ? int(r, 1, 3) : int(r, 0, p.speed - 1); t < (opening ? loop - p.land : loop); t += p.speed) mine.push(t);
	const firstLand = mine[0] + p.land;
	const from = opening ? firstLand + 1 : int(r, 0, 1);
	const smoke = [];
	for (let t = from; t < loop; t += T.speed) smoke.push(t);
	const d = Math.max(1, edge(home));
	const end = T.proj.base + T.proj.perTile * d;
	const land = Math.max(1, Math.floor(end / 30));
	for (const t of smoke) {
		steps.push({ at: t, actor: 'boss', seq: T.seq.attack });
		steps.push({
			at: t,
			actor: 'boss',
			projectile: { id: T.proj.id, to: 'me', ticks: Math.ceil(end / 30), delay: T.proj.delay, cycles: end, startHeight: T.proj.startHeight, endHeight: T.proj.endHeight, slope: T.proj.slope, progress: T.proj.progress },
		});
		if (t + land >= loop) continue;
		steps.push({ at: t + land, actor: 'me', spot: { id: T.smoke, height: 92 } });
		steps.push({ at: t + land, actor: 'me', hit: { amount: r() < 0.35 ? 0 : int(r, 1, T.max) } });
	}
	const busy = new Set(smoke);
	for (const t of mine) {
		K.attack(steps, r, p, t, loop);
		if (!busy.has(t)) steps.push({ at: t, actor: 'boss', seq: T.seq.defend });
	}
	// An opening shows from just before his first hit; the middle of a fight from any tick.
	const open = opening ? Math.max(0, mine[0] - 1) : int(r, 0, 8);
	return { loop, start: home, overhead: null, sceneStart: open };
}
