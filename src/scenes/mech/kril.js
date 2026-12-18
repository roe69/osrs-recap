// K'ril Tsutsaroth on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim
// kril/data.ts, fight.ts, docs/bosses/kril.md; numbers there are from recordings).
//
// He attacks every 6 ticks, only from melee range: one attack in three magic (6950, 1224 on him at height 30, the ball
// 1225 from cycle 50 to 56, heights 0, slope 16, progress 155), landing 2 ticks on, 10-30 once it hits (157 on the
// player at height 124 as the ball arrives) or the splash 85; the rest his swipe (6948), landing on its tick. Players camp Protect from
// Melee, so a swipe is a 0 - except his prayer smash, 1 in 9 of his melee under that prayer, which comes through for
// 35-49 and drains the prayer. His bodyguards fight beside him (scenes.js BOSS_GUARDS); one or two may already be
// down at this stage of the fight.

import { GWD_LOOP, guardsAt, int, swingTicks } from './_gwd.js';

const KR = {
	speed: 6,
	magicOneIn: 3,
	smashOneIn: 9,
	seq: { melee: 6948, magic: 6950 },
	magic: { cast: 1224, castH: 30, proj: 1225, delay: 50, cycles: 56, sh: 0, eh: 0, slope: 16, progress: 155, land: 2, min: 10, max: 30 },
	impact: { hit: 157, splash: 85, height: 124 },
	smash: { min: 35, max: 49 },
};

export function krilFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const loop = GWD_LOOP;
	const half = K.meleeHalf(slot);
	// He walks to whoever is out of his reach, so every fighter stands at his front.
	const home = [int(r, -half, half), 0];
	const set = guardsAt(K.placeGuards(slot, home), r);
	const swings = swingTicks(steps, r, p, loop, K);
	const first = int(r, 1, KR.speed);
	const turns = [];
	for (let t = first; t < loop; t += KR.speed) turns.push(t);
	const kinds = turns.map(t =>
		t + KR.magic.land < loop && int(r, 1, KR.magicOneIn) === 1 ? 'magic' : int(r, 1, KR.smashOneIn) === 1 ? 'smash' : 'melee',
	);
	K.stroll(steps, r, 'me', o, {
		avoid: new Set([...swings, ...turns]),
		until: loop,
		to: loop,
		slot,
		base: home,
		melee: true,
		keep: true,
		blocked: set?.blocked,
	});
	turns.forEach((t, i) => {
		if (kinds[i] !== 'magic') {
			steps.push({ at: t, actor: 'boss', seq: KR.seq.melee });
			steps.push({ at: t, actor: 'me', hit: { amount: kinds[i] === 'smash' ? int(r, KR.smash.min, KR.smash.max) : 0 } });
			return;
		}
		const m = KR.magic;
		steps.push({ at: t, actor: 'boss', seq: KR.seq.magic, spot: { id: m.cast, height: m.castH } });
		steps.push({
			at: t,
			actor: 'boss',
			projectile: { id: m.proj, to: 'me', ticks: Math.ceil(m.cycles / 30), delay: m.delay, cycles: m.cycles, startHeight: m.sh, endHeight: m.eh, slope: m.slope, progress: m.progress },
		});
		const lands = r() < 0.5;
		// The splash / impact goes out on the cast tick delayed to the ball's end (kril.md), a tick before the splat.
		steps.push({ at: t + Math.floor(m.cycles / 30), actor: 'me', spot: { id: lands ? KR.impact.hit : KR.impact.splash, height: KR.impact.height, delay: m.cycles % 30 } });
		steps.push({ at: t + m.land, actor: 'me', hit: { amount: lands ? int(r, m.min, m.max) : 0 } });
	});
	const actors = set ? K.guardFight(steps, r, set, { loop, pray: 'melee' }) : [];
	// The card opens a couple of ticks before his first smash, else his first cast.
	const lead = kinds.indexOf('smash') >= 0 ? kinds.indexOf('smash') : kinds.indexOf('magic');
	const open = lead >= 0 ? Math.max(0, turns[lead] - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: 'melee', actors, sceneStart: open };
}
