// Skotizo on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim
// skotizo/data.ts, fight.ts, docs/bosses/skotizo.md; numbers there are from 5 recorded kills).
//
// He casts every 6 ticks (69, projectile 1242 from his south-west tile, launch 30, end 30 + 10 a tile, heights
// 300 -> 124, slope 16, progress 226; the hit and its impact 1243 land floor(end / 30) ticks on), and in melee reach
// stabs instead (4680, the hit that tick), max 38; the player holds Protect from Magic. Under half his hitpoints he
// chants and summons up to three Reanimated demon spawns (7287) 6-10 tiles west of his south-west tile, each with the
// smoke puff 188; they walk at the player and swing (64) the tick they reach him and every 4 ticks, max 8, slash. A
// spawn has 85 hitpoints, dies on 67 and is gone 5 ticks later. He flinches (4676) on a hit off his attack tick.
//
// Scene tiles, viewed from the south: x = map x - 2274, y = 5668 - map y (his south-west map tile (2272, 5669)); his
// 5 x 5 is x -2..2, y -5..-1; the spawns come up at x -8..-12.

const Z = {
	speed: 6,
	seq: { magic: 69, melee: 4680, defend: 4676 },
	proj: { id: 1242, impact: 1243, delay: 30, base: 30, perTile: 10, startHeight: 300, endHeight: 124, slope: 16, progress: 226 },
	sw: [-2, -1],
	max: 38,
	spawn: { npc: 7287, puff: 188, swing: 64, death: 67, gone: 5, speed: 4, max: 8, hp: 85 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const inReach = ([x, y]) => (y === 0 && Math.abs(x) <= 2) || (y >= -5 && y <= -1 && Math.abs(x) === 3);

export function skotizoFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	// The stage: above half his hitpoints (him alone), or under it with his demon spawns summoned.
	const spawns = r() < 0.65;
	const loop = spawns ? 60 : 42;
	const home = melee ? [int(r, -1, 2), 0] : [int(r, -3, 3), int(r, 2, 4)];
	const mine = [];
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) mine.push(t);
	const actors = [];
	const busy = new Map();
	if (spawns) {
		const chant = int(r, 3, 6);
		// They stand on his left, beside and behind him, wherever they came up.
		const beside = [
			[home[0] - 1, home[1]],
			[home[0] - 1, home[1] + 1],
			[home[0], home[1] + 1],
		];
		const rows = K.shuffled([-3, -1, 1, 3, 4], r);
		beside.forEach((stop, i) => {
			const at = [int(r, -12, -8), rows[i]];
			const id = `spawn${i}`;
			actors.push({ id, npc: Z.spawn.npc, at, hidden: true, fit: false, face: 'me' });
			steps.push({ at: chant, actor: id, spot: { id: Z.spawn.puff, height: 0 } });
			steps.push({ at: chant + 1, actor: id, move: { to: stop, click: false } });
			const arrive = chant + cheb(at, stop);
			// He kills them in the order they reach him, two hits each.
			const two = mine.filter(t => t > arrive && !busy.has(t)).slice(0, 2);
			two.forEach((t, j) => busy.set(t, { foe: id, amount: j ? Z.spawn.hp - 45 : 45 }));
			const dead = two.length === 2 ? two[1] + p.land : loop - Z.spawn.gone - 1;
			for (let t = arrive; t < dead; t += Z.spawn.speed) {
				steps.push({ at: t, actor: id, seq: Z.spawn.swing });
				steps.push({ at: t, actor: 'me', hit: { amount: int(r, 0, Z.spawn.max) } });
			}
			steps.push({ at: dead, actor: id, seq: Z.spawn.death });
			steps.push({ at: dead + Z.spawn.gone, hide: [id] });
		});
		steps.push({ at: chant, show: actors.map(a => a.id) });
	}
	// His turns: a stab in reach, else the bolt; under Protect from Magic the bolt does nothing.
	const turns = [];
	for (let t = int(r, 0, 5); t < loop; t += Z.speed) turns.push(t);
	const d = cheb(Z.sw, home);
	const end = Z.proj.base + Z.proj.perTile * d;
	for (const t of turns) {
		if (inReach(home)) {
			steps.push({ at: t, actor: 'boss', seq: Z.seq.melee });
			steps.push({ at: t, actor: 'me', hit: { amount: r() < 0.3 ? 0 : int(r, 1, Z.max) } });
			continue;
		}
		steps.push({ at: t, actor: 'boss', seq: Z.seq.magic });
		steps.push({
			at: t,
			projectile: { id: Z.proj.id, from: Z.sw, to: 'me', ticks: Math.ceil(end / 30), delay: Z.proj.delay, cycles: end, startHeight: Z.proj.startHeight, endHeight: Z.proj.endHeight, slope: Z.proj.slope, progress: Z.proj.progress },
		});
		const land = t + Math.floor(end / 30);
		if (land >= loop) continue;
		steps.push({ at: land, actor: 'me', spot: { id: Z.proj.impact, height: 0 } });
		steps.push({ at: land, actor: 'me', hit: { amount: 0 } });
	}
	const theirs = new Set(turns);
	for (const t of mine) {
		const b = busy.get(t);
		K.attack(steps, r, p, t, loop, b || {});
		const land = (t + p.land) % loop;
		if (!b && !theirs.has(land)) steps.push({ at: land, actor: 'boss', seq: Z.seq.defend });
	}
	for (let j = steps.length - 1; j >= 0; j--) if (steps[j].at >= loop) steps.splice(j, 1);
	const open = spawns ? Math.max(0, steps.find(s => s.show)?.at - int(r, 1, 2)) : int(r, 0, 10);
	return { loop, start: home, overhead: 'magic', actors, sceneStart: open };
}
