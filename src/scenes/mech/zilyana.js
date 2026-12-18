// Commander Zilyana on the recap's boss cards: a random stage of her fight each showing, on the game's clock (sim
// zilyana/data.ts, fight.ts, docs/bosses/zilyana.md; numbers there are from recordings).
//
// She attacks every 2 ticks, only from melee range, an even pick of melee (6967, landing on its tick, up to 27) and
// magic (6970; no gfx on her). Players keep Protect from Magic up (every recorded cast under it splashed): a cast puts
// the splash 1221 on the player 30 cycles on and does nothing, while her melee comes through. Her bodyguards fight
// beside her (scenes.js BOSS_GUARDS); one or two may already be down at this stage of the fight.

import { GWD_LOOP, guardsAt, int, swingTicks } from './_gwd.js';

const Z = {
	speed: 2,
	seq: { melee: 6967, magic: 6970 },
	splash: { spot: 1221, height: 0, after: 1 },
	melee: { max: 27, miss: 0.4 },
};

export function zilyanaFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const loop = GWD_LOOP;
	const half = K.meleeHalf(slot);
	// She walks to whoever is out of her reach, so every fighter stands at her front.
	const home = [int(r, -half, half), 0];
	const set = guardsAt(K.placeGuards(slot, home), r);
	swingTicks(steps, r, p, loop, K);
	// She swings every other tick, so he never has a free tick to step on: he stands his ground.
	for (let t = int(r, 1, Z.speed); t < loop; t += Z.speed) {
		if (r() < 0.5) {
			steps.push({ at: t, actor: 'boss', seq: Z.seq.melee });
			steps.push({ at: t, actor: 'me', hit: { amount: r() < Z.melee.miss ? 0 : int(r, 1, Z.melee.max) } });
			continue;
		}
		steps.push({ at: t, actor: 'boss', seq: Z.seq.magic });
		steps.push({ at: (t + Z.splash.after) % loop, actor: 'me', spot: { id: Z.splash.spot, height: Z.splash.height } });
	}
	const actors = set ? K.guardFight(steps, r, set, { loop, pray: 'magic' }) : [];
	return { loop, start: home, overhead: 'magic', actors };
}
