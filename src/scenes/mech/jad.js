// TzTok-Jad on the recap's boss cards: a random stage of his fight each showing, on the game's clock (sim jad/data.ts,
// fight.ts, docs/bosses/jad.md; numbers there are from recordings).
//
// He attacks every 8 ticks, a coin flip of magic and ranged out of his reach (melee joins them, one in three, beside
// him, and then his next attack comes 4 ticks on). Magic: he rears up (2656), 447 on him at height 512 three ticks in
// and the fireball (448, 449, 450 from cycles 2, 6 and 10 to 2, 6 and 12 + 8 per tile from his middle; heights 512 ->
// 124, slope 16, progress 32), 157 on the player as it ends, the hit on the tick that end falls in. Ranged: he slams
// down (2652), the rock 451 on the player's tile three ticks in (height 92), 157 on him 60 cycles on, the hit 5 ticks
// after the slam. Both are read against the prayer up 3 ticks in, so the player switches between the tell and then;
// melee lands on its own tick, read then. Below half his hitpoints four Yt-HurKot (3128) come to his sides and heal
// him every 4 ticks each (2639 and 444 on him at height 256); this card shows either stage.

import { attackTicks } from '../dodge.js';

const J = {
	speed: 8,
	meleeSpeed: 4,
	seq: { magic: 2656, ranged: 2652, melee: 2655 },
	read: 3,
	magic: { launch: 447, launchH: 512, shots: [[448, 2, 2], [449, 6, 6], [450, 10, 12]], perTile: 8, sh: 512, eh: 124, slope: 16, progress: 32 },
	ranged: { rock: 451, rockH: 92, impactDelay: 60, hit: 5 },
	impact: { id: 157, height: 0 },
	max: { melee: 97, ranged: 97, magic: 95 },
	healers: { npc: 3128, seq: 2639, spot: 444, spotH: 256, every: 4 },
};
const LOOP = 40;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const PRAY = { magic: 'magic', ranged: 'missiles', melee: 'melee' };

export function jadFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const half = K.meleeHalf(slot);
	const melee = o.style === 'melee';
	const home = melee ? [int(r, -half, half), 0] : [-3, 2];
	// World tiles from his middle (his 5 x 5 stands on rows -5..-1, so his middle is row -3) to the player.
	const d = Math.max(Math.abs(home[0]), home[1] + 3);
	const magicLand = J.read + Math.floor((J.magic.shots[0][2] + J.magic.perTile * d) / 30);
	// His turns over the loop: 8 ticks apart, 4 after a melee; the last one's gap closes the loop.
	const first = int(r, 1, 4);
	const turns = [];
	for (let t = first; t < LOOP + first; ) {
		const left = LOOP + first - t;
		let kind = melee && int(r, 1, 3) === 1 ? 'melee' : r() < 0.5 ? 'magic' : 'ranged';
		if (left === J.meleeSpeed) kind = 'melee';
		else if (left < J.speed + J.meleeSpeed && kind === 'melee' && left !== J.meleeSpeed) kind = r() < 0.5 ? 'magic' : 'ranged';
		turns.push({ at: t % LOOP, kind });
		t += kind === 'melee' ? J.meleeSpeed : J.speed;
	}
	// The player's prayer: up a tick or two after each tell, now and then a tick too late (the hit then lands).
	let pray = PRAY[[...turns].reverse().find(u => u.kind !== 'melee')?.kind || 'magic'];
	const wrap = t => t % LOOP;
	for (const { at, kind } of turns) {
		const want = PRAY[kind];
		const late = kind !== 'melee' && want !== pray && r() < 0.15;
		const prayed = kind === 'melee' ? pray === want : !late;
		if (kind !== 'melee' && want !== pray) {
			steps.push({ at: wrap(at + (late ? J.read + 1 : int(r, 1, 2))), actor: 'me', overhead: want });
			pray = want;
		}
		const amount = prayed ? 0 : r() < 0.4 ? 0 : int(r, 10, J.max[kind]);
		if (kind === 'melee') {
			steps.push({ at, actor: 'boss', seq: J.seq.melee });
			steps.push({ at, actor: 'me', hit: { amount } });
			continue;
		}
		steps.push({ at, actor: 'boss', seq: J.seq[kind] });
		if (kind === 'magic') {
			const m = J.magic;
			steps.push({ at: wrap(at + J.read), actor: 'boss', spot: { id: m.launch, height: m.launchH } });
			for (const [id, delay, base] of m.shots) {
				const cycles = base + m.perTile * d;
				steps.push({
					at: wrap(at + J.read),
					actor: 'boss',
					projectile: { id, to: 'me', ticks: Math.max(1, Math.ceil(cycles / 30)), delay, cycles, startHeight: m.sh, endHeight: m.eh, slope: m.slope, progress: m.progress },
				});
			}
			steps.push({ at: wrap(at + magicLand), actor: 'me', spot: { id: J.impact.id, height: J.impact.height } });
			steps.push({ at: wrap(at + magicLand), actor: 'me', hit: { amount } });
			continue;
		}
		steps.push({ at: wrap(at + J.read), mapAnim: { id: J.ranged.rock, at: home, height: J.ranged.rockH } });
		steps.push({ at: wrap(at + J.read + J.ranged.impactDelay / 30), actor: 'me', spot: { id: J.impact.id, height: J.impact.height } });
		steps.push({ at: wrap(at + J.ranged.hit), actor: 'me', hit: { amount } });
	}
	// It opens on the prayer up as the loop ends (the last switch in time, a late one may wrap round).
	const switches = steps.filter(s => s.actor === 'me' && s.overhead).sort((a, b) => a.at - b.at);
	const opening = switches.length ? switches[switches.length - 1].overhead : pray;
	// He stands his ground and shoots (no walk: the switches are the fight).
	const path = Array.from({ length: LOOP }, () => home);
	for (const a of attackTicks({ path, moves: [], speed: p.speed, start: int(r, 0, p.speed - 1) })) K.attack(steps, r, p, a, LOOP);
	// Below half his hitpoints: his healers at his sides, each healing every 4 ticks on its own beat.
	const actors = [];
	if (r() < 0.5) {
		const side = half + 1;
		const spots = [
			[-side, -1],
			[side, -2],
			[-side, -4],
			[side, -4],
		];
		// One spot on him a tick (a heal on a tick his fireball spot is up shows only the heal seq).
		const spotted = new Set(steps.filter(s => s.actor === 'boss' && s.spot).map(s => s.at));
		spots.forEach((at, i) => {
			const id = `healer${i}`;
			actors.push({ id, npc: J.healers.npc, at, face: 'boss', fit: false });
			for (let t = int(r, 0, J.healers.every - 1); t < LOOP; t += J.healers.every) {
				steps.push({ at: t, actor: id, seq: J.healers.seq });
				if (spotted.has(t)) continue;
				spotted.add(t);
				steps.push({ at: t, actor: 'boss', spot: { id: J.healers.spot, height: J.healers.spotH } });
			}
		});
	}
	// The card opens a tick before his first attack.
	return { loop: LOOP, start: home, overhead: opening, actors, sceneStart: Math.max(0, turns[0].at - 1) };
}
