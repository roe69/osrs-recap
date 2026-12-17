// Bryophyta on the recap's boss cards: a random stretch of her fight each showing, on the game's clock (sim
// bryophyta/data.ts, fight.ts, docs/bosses/bryophyta.md; numbers there are from an 8-kill recording).
//
// She never walks and attacks every 6 ticks: in reach melee (4658, landing that tick) or magic half and half, out of
// it magic: the earth blast (7173, 139 from cycle 51 to 46 + 10 a tile, 172 -> 124, angle 16, progress 64), landing
// floor(end / 30) ticks on with 140 (or the splash 85 on a miss) on the player, 124 up. Below 75% hp a player's attack
// now and then brings three growthlings (8194; smoke 188 on each), that attack's hits a 0; they walk at him a tile a
// tick, swing (3262) the tick they reach him and every 4 ticks after, and she takes no damage while one is up. He
// prunes each with his axe (405, no splat): its block (3260) that tick, its death (3263) the next, gone 2 ticks later.
//
// Scene tiles: her 3 x 3 is x -1..1, y -3..-1; the lair (map x 3214..3228, y 9927..9941, seen from the west) holds
// every tile used here.

import { attackTicks } from '../dodge.js';

const B = {
	speed: 6,
	seq: { melee: 4658, magic: 7173 },
	blast: { proj: 139, impact: 140, splash: 85, impactH: 124, start: 51, base: 46, perTile: 10, sh: 172, eh: 124, slope: 16, progress: 64 },
	max: { melee: 16, magic: 10, growthling: 5 },
	growthling: { npc: 8194, swing: 3262, block: 3260, death: 3263, gone: 2, every: 4, smoke: 188 },
	prune: 405,
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const MID = [0, -2];
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 1) || (y >= -3 && y <= -1 && Math.abs(x) === 2);
// Tiles from her footprint to u (the flight's edge distance).
const edge = ([x, y]) => Math.max(Math.max(0, Math.abs(x) - 1), y > -1 ? y + 1 : y < -3 ? -3 - y : 0);

export function bryophytaFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -3, 3), int(r, 2, 3)];
	const n = 6;
	const first = int(r, 1, 3);
	const loop = n * B.speed;
	// The stage: above 75% (her attacks only) or below it, a player's attack calling the growthlings early in the loop.
	const growth = r() < 0.65;
	const path = Array.from({ length: loop }, () => home);
	const mine = attackTicks({ path, moves: [], speed: p.speed, start: int(r, 0, 2) });
	const spawnAt = growth ? mine.find(t => t >= 2) : -1;
	const sides = [[home[0] - 1, home[1]], [home[0] + 1, home[1]], [home[0], home[1] + 1]];
	const plants = [];
	if (spawnAt >= 0) {
		for (let i = 0; i < 3; i++) {
			let at;
			do at = [int(r, -4, 4), int(r, -4, 3)];
			while (cheb(at, home) < 2 || (Math.abs(at[0]) <= 1 && at[1] <= -1 && at[1] >= -3) || plants.some(g => g.at.join() === at.join()));
			plants.push({ id: `growthling${i}`, at, stop: sides[i] });
		}
		// Each reaches him, swings at once, and is pruned in turn from the first arrival on (one a tick, one a tick later).
		const arrive = plants.map(g => spawnAt + 1 + cheb(g.at, g.stop));
		let t = Math.min(...arrive) + 1;
		plants
			.map((g, i) => [g, arrive[i]])
			.sort((a, b) => a[1] - b[1])
			.forEach(([g, a]) => {
				g.arrive = a;
				g.prune = Math.max(t, a + 1);
				t = g.prune + int(r, 1, 2);
			});
	}
	const lastDeath = plants.length ? Math.max(...plants.map(g => g.prune + 1)) : -1;
	if (lastDeath + B.growthling.gone >= loop - 1) plants.length = 0;

	for (let i = 0; i < n; i++) {
		const at = first + i * B.speed;
		if (melee && r() < 0.5) {
			steps.push({ at, actor: 'boss', seq: B.seq.melee });
			steps.push({ at, actor: 'me', hit: { amount: r() < 0.3 ? 0 : int(r, 1, B.max.melee) } });
			continue;
		}
		const cycles = B.blast.base + B.blast.perTile * edge(home);
		const land = at + Math.floor(cycles / 30);
		steps.push({ at, actor: 'boss', seq: B.seq.magic });
		steps.push({
			at,
			actor: 'boss',
			projectile: { id: B.blast.proj, to: 'me', ticks: Math.ceil(cycles / 30), delay: B.blast.start, cycles, startHeight: B.blast.sh, endHeight: B.blast.eh, slope: B.blast.slope, progress: B.blast.progress },
		});
		if (land >= loop) continue;
		// Under Protect from Magic: a 0, the impact or the splash as the roll fell.
		steps.push({ at: land, actor: 'me', spot: { id: r() < 0.6 ? B.blast.impact : B.blast.splash, height: B.blast.impactH } });
		steps.push({ at: land, actor: 'me', hit: { amount: 0 } });
	}
	const actors = plants.map(g => ({ id: g.id, npc: B.growthling.npc, at: g.at, hidden: true, fit: false, face: 'me' }));
	if (plants.length) {
		steps.push({ at: spawnAt, show: actors.map(a => a.id) });
		for (const g of plants) {
			steps.push({ at: spawnAt, mapAnim: { id: B.growthling.smoke, at: g.at, height: 0 } });
			steps.push({ at: spawnAt + 1, actor: g.id, move: { to: g.stop, click: false } });
			for (let s = g.arrive; s < g.prune; s += B.growthling.every) {
				steps.push({ at: s, actor: g.id, seq: B.growthling.swing });
				steps.push({ at: s, actor: 'me', hit: { amount: int(r, 0, B.max.growthling) } });
			}
			steps.push({ at: g.prune, actor: 'me', seq: B.prune, face: g.id });
			steps.push({ at: g.prune, actor: g.id, seq: B.growthling.block });
			steps.push({ at: g.prune + 1, actor: g.id, seq: B.growthling.death });
			steps.push({ at: g.prune + 1 + B.growthling.gone, hide: [g.id] });
		}
		steps.push({ at: lastDeath + 1, actor: 'me', face: 'boss' });
	}
	// His attacks on her: none from the call until the last is pruned, every hit on her a 0 while one is up.
	const can = (k, u) => !melee || inMelee(u);
	const prunes = new Set();
	if (plants.length) for (let t = spawnAt + 1; t <= lastDeath; t++) prunes.add(t);
	for (const a of attackTicks({ path, moves: [], speed: p.speed, start: mine[0] ?? 0, can, skip: prunes })) {
		const l = (a + p.land) % loop;
		const zero = plants.length && l >= spawnAt && l <= lastDeath + 1;
		K.attack(steps, r, p, a, loop, zero ? { amount: 0 } : {});
	}
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const open = plants.length ? Math.max(0, spawnAt - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: 'magic', actors, sceneStart: open };
}
