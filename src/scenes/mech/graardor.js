// General Graardor on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim
// graardor/data.ts, fight.ts, docs/bosses/graardor.md; numbers there are from recordings).
//
// He attacks every 6 ticks, only from melee range: one attack in three the ground slam (7021, 1203 on him at height
// 30), whose shockwave 1202 leaves 31 cycles in and ends on 70 (heights 0, slope 16, progress 200), the hit 2 ticks on,
// 15-35 once it lands (gfx 160 on the player at height 124) or the splash 85; the rest his punch (7018), landing on its
// tick. Players camp Protect from Melee, so the punch is a 0 and the slam comes through. His bodyguards fight beside
// him (scenes.js BOSS_GUARDS); one or two may already be down at this stage of the fight.

import { GWD_LOOP, guardsAt, int, swingTicks } from './_gwd.js';

const G = {
	speed: 6,
	slamOneIn: 3,
	seq: { melee: 7018, slam: 7021 },
	slam: { cast: 1203, castH: 30, proj: 1202, delay: 31, cycles: 70, sh: 0, eh: 0, slope: 16, progress: 200, land: 2 },
	hit: { spot: 160, splash: 85, height: 124, min: 15, max: 35 },
};

export function graardorFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const loop = GWD_LOOP;
	const half = K.meleeHalf(slot);
	// He walks to whoever is out of his reach, so every fighter stands at his front (a bow works from there too).
	const home = [int(r, -half, half), 0];
	const set = guardsAt(K.placeGuards(slot, home), r);
	const swings = swingTicks(steps, r, p, loop, K);
	const first = int(r, 1, G.speed);
	const turns = [];
	for (let t = first; t < loop; t += G.speed) turns.push(t);
	// One in three a slam (the last turn only when its hit lands inside the loop).
	const kinds = turns.map(t => (t + G.slam.land < loop && int(r, 1, G.slamOneIn) === 1 ? 'slam' : 'melee'));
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
		if (kinds[i] === 'melee') {
			steps.push({ at: t, actor: 'boss', seq: G.seq.melee });
			steps.push({ at: t, actor: 'me', hit: { amount: 0 } });
			return;
		}
		const s = G.slam;
		steps.push({ at: t, actor: 'boss', seq: G.seq.slam, spot: { id: s.cast, height: s.castH } });
		steps.push({
			at: t,
			actor: 'boss',
			projectile: { id: s.proj, to: 'me', ticks: Math.ceil(s.cycles / 30), delay: s.delay, cycles: s.cycles, startHeight: s.sh, endHeight: s.eh, slope: s.slope, progress: s.progress },
		});
		const lands = r() < 0.7;
		steps.push({ at: t + s.land, actor: 'me', spot: { id: lands ? G.hit.spot : G.hit.splash, height: G.hit.height } });
		steps.push({ at: t + s.land, actor: 'me', hit: { amount: lands ? int(r, G.hit.min, G.hit.max) : 0 } });
	});
	const actors = set ? K.guardFight(steps, r, set, { loop, pray: 'melee' }) : [];
	// The card opens a couple of ticks before his first slam.
	const lead = kinds.indexOf('slam');
	const open = lead >= 0 ? Math.max(0, turns[lead] - int(r, 1, 2)) : 0;
	return { loop, start: home, overhead: 'melee', actors, sceneStart: open };
}
