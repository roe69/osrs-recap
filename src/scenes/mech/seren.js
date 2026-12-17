// The Fragment of Seren (Song of the Elves) on the recap's boss cards, from the wiki (Fragment of Seren: size 3,
// attack speed 7; "Mechanics": a ranged attack of two projectiles, 0-12 each, 0-3 under Protect from Missiles; a
// special every three normal attacks, in turn: she teleports the player beside her and swings (5 hits in 5 ticks,
// stepped away from; 4 ticks after the teleport in the first phase), her healing beams round her that any attack
// breaks, and her power blast after teleporting the player close, max hitpoints - 5 in the first phase, unblockable)
// and the cache's names for her ids. No recording of the fight was found (replay index: no npc 8917, 8918 or 8921).
// A random stage each showing: three normal attacks and one special (the teleport and swing, the beams or the blast).
// Ids by gameval name: ranged 8375 (DARK_LORD_ATTACK_RANGED) with 1698 and 1699 (DARK_LORD_RANGED_PROJ_01 / 02),
// melee 8379, healers' summon 8378 (ATTACK_HEALER), power blast 8380 with 1700 (DARK_LORD_POWERBLAST), the teleport
// 1695 (DARK_SEREN_TELEPORT) and pull 1694 on the player, a beam npc 8921 (DARK_SEREN_HEALER) and the heal 1696.
// UNVERIFIED: every flight and delay (no recording), the two projectiles a tick apart, which of the teleport / pull
// spots goes where, the beams' tiles and heals (4-8), the clones special (left out: she leaves the stage for it).
//
// Scene tiles: the stage boss's own (no lair drawn): its 3 x 3 is x -1..1, y -3..-1.

const S = {
	speed: 7,
	ranged: { seq: 8375, projs: [1698, 1699], delay: 30, startHeight: 90, endHeight: 40, slope: 16, max: 12, prayed: 3 },
	melee: { seq: 8379, after: 4, hits: 5 },
	beams: { npc: 8921, summon: 8378, heal: 1696, n: 2, amount: [4, 8] },
	blast: { seq: 8380, spot: 1700, delay: 30, cycles: 120, startHeight: 90, endHeight: 40, under: 5 },
	teleport: 1695,
	pull: 1694,
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

export function serenFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -1, 1), 0] : [int(r, -2, 2), int(r, 3, 4)];
	const special = pick(r, ['pull', 'beams', 'blast']);
	const loop = S.speed * 4;
	// The special opens the loop; her three normal attacks follow, 7 ticks apart.
	const sp = 0;
	const busy = new Set();
	// Her normal attacks: two shots, under Protect from Missiles.
	for (let k = 0; k < 3; k++) {
		const at = (k + 1) * S.speed;
		steps.push({ at, actor: 'boss', seq: S.ranged.seq });
		S.ranged.projs.forEach((id, i) => {
			const d = Math.max(1, home[1] + 1);
			const cycles = 60 + 10 * d;
			steps.push({ at: at + i, actor: 'boss', projectile: { id, to: 'me', ticks: Math.ceil(cycles / 30), delay: S.ranged.delay, cycles, startHeight: S.ranged.startHeight, endHeight: S.ranged.endHeight, slope: S.ranged.slope } });
			steps.push({ at: at + i + Math.ceil(cycles / 30), actor: 'me', hit: { amount: int(r, 0, S.ranged.prayed) } });
		});
	}
	const next = [];
	if (special === 'pull' || special === 'blast') {
		// She takes him to the tile beside her front (a jump), then swings or blasts.
		const beside = [home[0] === 0 ? pick(r, [-1, 1]) : Math.sign(home[0]), 0];
		steps.push({ at: sp, actor: 'me', spot: { id: S.teleport, height: 0 } });
		steps.push({ at: sp + 1, actor: 'me', move: { to: beside, exact: 15 } });
		steps.push({ at: sp + 1, actor: 'me', spot: { id: S.pull, height: 0 } });
		for (let k = sp; k < sp + S.speed; k++) busy.add(k);
		if (special === 'pull') {
			// He steps straight back out of reach before her swing (wiki: walk away quickly).
			const away = [beside[0] + Math.sign(beside[0]) * 2, 2];
			steps.push({ at: sp + 2, actor: 'me', move: { to: away, run: true } });
			steps.push({ at: sp + 1 + S.melee.after, actor: 'boss', seq: S.melee.seq });
			next.push([sp + 1 + S.melee.after + 1, away]);
		} else {
			steps.push({ at: sp + 2, actor: 'boss', seq: S.blast.seq });
			steps.push({ at: sp + 2, actor: 'boss', projectile: { id: S.blast.spot, to: 'me', ticks: S.blast.cycles / 30, delay: S.blast.delay, cycles: S.blast.cycles, startHeight: S.blast.startHeight, endHeight: S.blast.endHeight } });
			steps.push({ at: sp + 2 + S.blast.cycles / 30, actor: 'me', hit: { amount: 99 - S.blast.under } });
			next.push([sp + 2 + S.blast.cycles / 30 + 1, beside]);
		}
	} else {
		// Her beams stand round her and heal her until he breaks them (one hit each).
		steps.push({ at: sp, actor: 'boss', seq: S.beams.summon });
		// Round her; a melee player breaks the ones on the tiles beside him (he swings at them where he stands).
		const round = melee
			? [[home[0] - 1, home[1]], [home[0] + 1, home[1]], [home[0], home[1] + 1]].filter(u => !(Math.abs(u[0]) <= 1 && u[1] < 0))
			: [[-3, -2], [3, -2], [-3, 0], [3, 0], [0, 2], [-2, 2], [2, 2]].filter(u => cheb(u, home) >= 1);
		const spots = K.shuffled(round, r).slice(0, S.beams.n);
		const actors = spots.map((at, i) => ({ id: `beam${i}`, npc: S.beams.npc, at, hidden: true, fit: false }));
		let t = sp + 2;
		actors.forEach((a, i) => {
			steps.push({ at: sp + 1, show: [a.id] });
			steps.push({ at: sp + 2, actor: 'boss', spot: { id: S.beams.heal, height: 0 } });
			steps.push({ at: t, actor: 'me', face: a.id });
			K.attack(steps, r, p, t, loop, { foe: a.id, amount: 1 });
			steps.push({ at: t + p.land + 1, hide: [a.id] });
			for (let k = t - 1; k <= t + p.land; k++) busy.add(k);
			t += p.speed;
		});
		steps.push({ at: t, actor: 'me', face: 'boss' });
		return finish(steps, r, p, o, K, loop, home, busy, actors, melee);
	}
	// Back to where he fights from.
	for (const [at] of next) steps.push({ at, actor: 'me', move: { to: home, run: true } });
	return finish(steps, r, p, o, K, loop, home, busy, [], melee);
}

function finish(steps, r, p, o, K, loop, home, busy, actors, melee) {
	// His attacks between hers (a melee player from beside her front).
	for (let t = 1 + Math.floor(r() * 3); t + p.speed <= loop; t += p.speed) if (!busy.has(t) && !busy.has(t + p.land)) K.attack(steps, r, p, t, loop);
	for (const s of steps) if (s.at >= loop) s.at %= loop;
	void melee;
	return { loop, start: home, overhead: 'missiles', actors };
}
