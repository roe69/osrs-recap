// Scorpia on the recap's boss cards: a random stretch of her fight each showing, on the game's clock (sim
// scorpia/data.ts, fight.ts, docs/bosses/scorpia.md; the wiki's numbers, no recording of her exists).
//
// She stabs (6254) every 4 ticks from a side tile, the hit on the swing tick, Protect from Melee blocking it. Below
// half her hp the player's next attack brings her two guardians (6617), up to 2 tiles off her south-west tile; each
// heals her 8 every 3 ticks from within 3 tiles, a projectile (118, cycle 57 to 75 + 5 a tile, 43 -> 25) with no
// splat, the first 3 ticks after they come, until the player kills them (70 hitpoints; death 6260, gone 5 ticks
// later). A ranged or magic player fights her from range, where she does not reach him (the wiki's freeze kill).
//
// Scene tiles: her 5 x 5 is x -2..2, y -5..-1 (her cave seen from the south); her south-west tile (-2, -1).

import { attackTicks } from '../dodge.js';

const S = {
	speed: 4,
	seq: 6254,
	guardian: { npc: 6617, death: 6260, gone: 5, hp: 70, every: 3, first: 3 },
	heal: { proj: 118, start: 57, base: 75, perTile: 5, sh: 43, eh: 25 },
	sw: [-2, -1],
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const key = u => `${u[0]},${u[1]}`;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const under = ([x, y]) => Math.abs(x) <= 2 && y >= -5 && y <= -1;
const inMelee = ([x, y]) => (y === 0 && Math.abs(x) <= 2) || (y >= -5 && y <= -1 && Math.abs(x) === 3);
// Tiles from her footprint to u (the heal's reach).
const gap = ([x, y]) => Math.max(Math.max(0, Math.abs(x) - 2), y > -1 ? y + 1 : y < -5 ? -5 - y : 0);

export function scorpiaFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -2, 0), 0] : [int(r, -5, 1), int(r, 2, 3)];
	// The stage: above half (her stabs only) or the guardians' call on the player's first attack below it (always at
	// range, where nothing else happens); a longer loop then, so both are down before it restarts.
	const guarded = !melee || r() < 0.65;
	const n = guarded ? 16 : 10;
	const first = int(r, 1, 3);
	const loop = n * S.speed;
	const path = Array.from({ length: loop }, () => home);
	const mine = attackTicks({ path, moves: [], speed: p.speed, start: int(r, 0, 2) });
	const callAt = guarded ? mine.find(t => t >= 2) : -1;
	const guards = [];
	if (callAt >= 0) {
		// Up to 2 tiles off her south-west tile, off her footprint and his tile; a melee player's are next to him.
		const box = [];
		for (let x = S.sw[0] - 2; x <= S.sw[0] + 2; x++)
			for (let y = S.sw[1] - 2; y <= S.sw[1] + 2; y++) {
				const u = [x, y];
				if (!under(u) && key(u) !== key(home) && (!melee || cheb(u, home) === 1)) box.push(u);
			}
		for (let i = 0; i < 2 && box.length; i++) guards.push({ id: `guardian${i}`, at: box.splice(int(r, 0, box.length - 1), 1)[0], hp: S.guardian.hp, dead: -1 });
	}
	// His attacks: the guardians first once they are up (in reach of him), then her.
	for (const a of mine) {
		const g = callAt >= 0 && a > callAt ? guards.find(x => x.dead < 0) : null;
		if (g && a + p.land + S.guardian.gone < loop - 1) {
			const amount = Math.min(g.hp, int(r, 18, 35));
			g.hp -= amount;
			K.attack(steps, r, p, a, loop, { foe: g.id, amount });
			if (!g.hp) g.dead = a + p.land;
			continue;
		}
		if (melee && !inMelee(home)) continue;
		K.attack(steps, r, p, a, loop);
	}
	// A guardian not down in time is dropped (none is left up as the loop restarts).
	for (let i = guards.length - 1; i >= 0; i--) if (guards[i].dead < 0) guards.splice(i, 1);
	if (callAt >= 0 && guards.length < 2) {
		// Undo the hits on the dropped one: rebuild his attacks on her alone.
		for (let i = steps.length - 1; i >= 0; i--) if (steps[i].actor === 'me' || steps[i].by === 'me') steps.splice(i, 1);
		guards.length = 0;
		for (const a of mine) if (!melee || inMelee(home)) K.attack(steps, r, p, a, loop);
	}
	// Her stabs at a melee player.
	if (melee)
		for (let i = 0; i < n; i++) {
			const at = first + i * S.speed;
			steps.push({ at, actor: 'boss', seq: S.seq });
			steps.push({ at, actor: 'me', hit: { amount: 0 } });
		}
	const actors = guards.map(g => ({ id: g.id, npc: S.guardian.npc, at: g.at, hidden: true, fit: false, face: 'boss' }));
	if (guards.length) {
		steps.push({ at: callAt, show: actors.map(a => a.id) });
		for (const g of guards) {
			const cycles = S.heal.base + S.heal.perTile * Math.max(1, gap(g.at));
			for (let h = callAt + S.guardian.first; h < g.dead; h += S.guardian.every)
				steps.push({ at: h, actor: g.id, projectile: { id: S.heal.proj, to: 'boss', ticks: Math.ceil(cycles / 30), delay: S.heal.start, cycles, startHeight: S.heal.sh, endHeight: S.heal.eh } });
			steps.push({ at: g.dead, actor: g.id, seq: S.guardian.death });
			steps.push({ at: g.dead + S.guardian.gone, hide: [g.id] });
		}
	}
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	return { loop, start: home, overhead: melee ? 'melee' : 'missiles', actors, sceneStart: Math.max(0, (callAt >= 0 && guards.length ? callAt : first) - int(r, 1, 2)) };
}
