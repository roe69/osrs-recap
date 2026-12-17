// Galvek (Dragon Slayer II) on the recap's boss cards, from the wiki (Galvek: size 7, 1,200 hitpoints in four phases,
// attack speed 6; phase I (fire, the stage's form 8095) attacks with melee and magic, and like Vorkath throws a
// dragonfire ball onto the tile the player stands on as it is thrown, which he steps off; a melee hit only beside him)
// and the cache's names for his ids: slash 7900 (GALVEK_GROUNDED_SLASH), breath 7901 (GROUNDED_BREATH) with the
// magic shot 1490 (GALVEK_MAGIC_TRAVEL), the ball thrown with 7910 (GROUNDED_LAUNCH_SPECIAL) as 1495
// (GALVEK_FIRE_PROJ) and bursting as 1467 (GALVEK_BOOM). No recording of the fight was found (replay index: no npc
// 8094-8098). A random stretch of phase I each showing: his magic every 6 ticks under Protect from Magic, a slash at
// a player beside him, and one ball he steps off.
// UNVERIFIED: the breath seq for his magic shot, every flight, the ball's 4 ticks to land (Vorkath's), its burst id;
// left out: the fire bombs (placed on fixed tiles the wiki does not give), the pull, the later phases (other forms).
//
// Scene tiles: the stage boss's own (no lair drawn): his 7 x 7 is x -3..3, y -7..-1.

const G = {
	speed: 6,
	slash: 7900,
	magic: { seq: 7901, proj: 1490, delay: 30, startHeight: 120, endHeight: 40, slope: 16 },
	ball: { seq: 7910, proj: 1495, land: 4, cycles: 120, startHeight: 300, endHeight: 0, slope: 40, burst: 1467 },
	max: 28,
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

export function galvekFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -2, 2), 0] : [int(r, -3, 3), int(r, 3, 4)];
	const loop = G.speed * 5;
	const ballAt = G.speed * int(r, 1, 3);
	// Off the ball's tile and the tiles beside it by its landing, back as it bursts.
	const side = home[0] > 0 ? -1 : 1;
	const off = [home[0] + side * 2, home[1]];
	const land = ballAt + 1 + G.ball.land;
	steps.push({ at: ballAt + 1, actor: 'me', move: { to: off, run: true } });
	steps.push({ at: land + 1, actor: 'me', move: { to: home, run: true } });
	const away = new Set();
	for (let t = ballAt; t <= land + 2; t++) away.add(t);
	for (let k = 0; k < 5; k++) {
		const at = k * G.speed;
		if (at === ballAt) {
			steps.push({ at, actor: 'boss', seq: G.ball.seq });
			steps.push({ at: at + 1, actor: 'boss', projectile: { id: G.ball.proj, to: home, ticks: G.ball.land, delay: 0, cycles: G.ball.cycles, startHeight: G.ball.startHeight, endHeight: G.ball.endHeight, slope: G.ball.slope } });
			steps.push({ at: land, mapAnim: { id: G.ball.burst, at: home, height: 0 } });
			continue;
		}
		if (melee && r() < 0.4) {
			steps.push({ at, actor: 'boss', seq: G.slash });
			steps.push({ at: at + 1, actor: 'me', hit: { amount: int(r, 0, Math.min(G.max, K.HIT_CAP)) } });
			continue;
		}
		const d = Math.max(1, home[1] + 1);
		const cycles = 60 + 10 * d;
		steps.push({ at, actor: 'boss', seq: G.magic.seq });
		steps.push({ at, actor: 'boss', projectile: { id: G.magic.proj, to: 'me', ticks: Math.ceil(cycles / 30), delay: G.magic.delay, cycles, startHeight: G.magic.startHeight, endHeight: G.magic.endHeight, slope: G.magic.slope } });
		steps.push({ at: at + Math.ceil(cycles / 30), actor: 'me', hit: { amount: 0 } });
	}
	// His attacks from home, never while he steps off the ball.
	for (let t = int(r, 1, 3); t + p.speed <= loop; t += p.speed) if (!away.has(t) && !away.has(t + p.land)) K.attack(steps, r, p, t, loop);
	for (const s of steps) if (s.at >= loop) s.at %= loop;
	return { loop, start: home, overhead: 'magic', sceneStart: Math.max(0, ballAt - int(r, 2, 4)) };
}
