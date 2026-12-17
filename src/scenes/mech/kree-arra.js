// Kree'arra on the recap's boss cards: a random stage of her fight each showing, on the game's clock (sim
// kree-arra/data.ts, fight.ts, docs/bosses/kree-arra.md; numbers there are from recordings).
//
// She attacks every 3 ticks with one seq (6980), a coin flip of a ranged (1199, grey) or a magic (1200, blue) tornado:
// leaving on cycle 51, ending on 68 + 8 per tile of edge distance from her 5 x 5 (heights 172 -> 124, slope 15,
// progress 64), the hit on the tick the end cycle falls in, with 160 (rolled a hit) or 85 (a miss) on the player at
// height 124. Players pray Protect from Missiles: the ranged one is a 0, the magic one comes through (up to 21). On
// 237 of 537 recorded attacks she knocks the player back on the attack tick: "stunned" 80 on him and a push of a tile
// away from her (here a scene tile, drawn as a short exact move), and he walks back. Her bodyguards fight about her
// (_scenes.js BOSS_GUARDS); one or two may already be down at this stage of the fight.

import { attackTicks } from '../dodge.js';
import { GWD_LOOP, guardsAt, int } from './_gwd.js';

const KA = {
	speed: 3,
	seq: 6980,
	tornado: { ranged: 1199, magic: 1200, delay: 51, base: 68, perTile: 8, sh: 172, eh: 124, slope: 15, progress: 64 },
	gfx: { hit: 160, miss: 85, stunned: 80, height: 124 },
	magicMax: 21,
	knock: 237 / 537,
	slide: 10,
};

export function kreeArraFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const loop = GWD_LOOP;
	const half = K.meleeHalf(slot);
	const melee = o.style === 'melee';
	// A scene tile is two world tiles here: two out to a side is about where players stand off her.
	const home = melee ? [int(r, -half, half), 0] : [r() < 0.5 ? -2 : 2, 1];
	const set = guardsAt(K.placeGuards(slot, home), r);
	// Edge distance in world tiles (a scene tile is two here): scene gap to her footprint, doubled less one.
	const gap = Math.max(Math.max(0, Math.abs(home[0]) - half), Math.max(0, home[1])) + 1;
	const end = KA.tornado.base + KA.tornado.perTile * (gap * 2 - 1);
	const land = Math.floor(end / 30);
	const first = int(r, 1, KA.speed);
	const turns = [];
	for (let t = first; t < loop; t += KA.speed) turns.push(t);
	// The knockbacks: only while he stands on his home tile, back on it before her next one and the loop's end.
	const away = [home[0] + (home[0] < 0 ? -1 : 1), home[1] + 1];
	const knocks = [];
	for (const t of turns) {
		const last = knocks[knocks.length - 1];
		if (last !== undefined && t <= last + 2) continue;
		if (t + 1 >= loop - 1 || set?.blocked?.(away) || r() >= KA.knock) continue;
		knocks.push(t);
	}
	const path = [];
	for (let t = 0; t < loop; t++) path.push(knocks.includes(t) ? away : home);
	const moves = knocks.flatMap(t => [
		{ at: t, to: away },
		{ at: t + 1, to: home },
	]);
	const can = (t, u) => !melee || (u[1] === 0 && Math.abs(u[0]) <= half);
	for (const a of attackTicks({ path, moves, speed: p.speed, start: int(r, 0, p.speed - 1), can })) K.attack(steps, r, p, a, loop);
	for (const t of turns) {
		const magic = r() < 0.5;
		steps.push({ at: t, actor: 'boss', seq: KA.seq });
		steps.push({
			at: t,
			actor: 'boss',
			projectile: {
				id: magic ? KA.tornado.magic : KA.tornado.ranged,
				to: 'me',
				ticks: Math.ceil(end / 30),
				delay: KA.tornado.delay,
				cycles: end,
				startHeight: KA.tornado.sh,
				endHeight: KA.tornado.eh,
				slope: KA.tornado.slope,
				progress: KA.tornado.progress,
			},
		});
		const rolled = r() < (magic ? 0.6 : 0.8);
		const at = (t + land) % loop;
		steps.push({ at, actor: 'me', spot: { id: rolled ? KA.gfx.hit : KA.gfx.miss, height: KA.gfx.height } });
		steps.push({ at, actor: 'me', hit: { amount: magic && rolled ? int(r, 1, KA.magicMax) : 0 } });
	}
	// The bodyguards keep to his home tile: the melee one does not follow him through a push.
	const actors = set ? K.guardFight(steps, r, set, { loop }) : [];
	if (set?.melee) {
		const away = new Set(knocks.flatMap(t => [t, t + 1]));
		for (let i = steps.length - 1; i >= 0; i--) {
			const s = steps[i];
			if ((s.actor === set.melee.id && s.seq !== undefined && away.has(s.at)) || (s.by === set.melee.id && away.has(s.at - 1))) steps.splice(i, 1);
		}
	}
	for (const t of knocks) {
		steps.push({ at: t, actor: 'me', spot: { id: KA.gfx.stunned, height: KA.gfx.height } });
		steps.push({ at: t, actor: 'me', move: { to: away, click: false, exact: KA.slide } });
		steps.push({ at: t + 1, actor: 'me', move: { to: home, click: false } });
	}
	// The card opens a couple of ticks before her first knockback.
	const open = knocks.length ? Math.max(0, knocks[0] - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: 'missiles', actors, sceneStart: open };
}
