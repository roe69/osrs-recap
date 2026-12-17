// Sarachnis on the recap's boss cards: a random stage of her fight each showing, on the game's clock (sim
// sarachnis/data.ts, fight.ts, docs/bosses/sarachnis.md; numbers there are from recordings).
//
// She attacks every 4 ticks: a bite (8147) when he stands on one of her side tiles, else barbs (4410, projectile 1686,
// start 39, end 46 + 10 a tile, landing 2 + d / 3 ticks on, d from her south-west tile). Her sticky web is on its own
// clock, 20+ ticks apart: 4410 again, projectile 1687 (end 46 + 5 a tile) landing 2 ticks on (3 from 6 tiles), the web
// (loc 34895) on his tile, binding him 6 ticks; on an attack tick she makes both. At 66% and 33% she calls one melee
// (8714) and one magic (8715) Spawn of Sarachnis (2 x 2, 30 hitpoints) on his attack tick: the melee one walks at him
// and bites (8147) on arrival and every 3 ticks (max 13), the magic one casts 1 tick after it appears and every 4
// (4410, bolt 1682 to the same flight as her barbs, the hit spot 1683 sent with the cast); both die on 8318 and are gone
// 7 ticks later. An unprayed hit of hers heals her (the heal splat a tick after).
//
// Scene tiles, viewed from the north where the player comes in: x = 1842 - map x, y = map y - 9905; her 5 x 5 is
// x -2..2, y -5..-1 (south-west map tile at x 2, y -5), the room x -8..9, y -11..5; spawn tiles melee x 1..9, magic
// x -7..1, y -9..1 (here the nearer half, the rest is under the top of the frame).

const S = {
	speed: 4,
	seq: { melee: 8147, ranged: 4410, death: 8318 },
	sw: [2, -5],
	barb: { id: 1686, start: 39, base: 46, perTile: 10, startHeight: 32, endHeight: 64, slope: 16, progress: 48 },
	web: { id: 1687, start: 39, base: 46, perTile: 5, startHeight: 32, endHeight: 64, slope: 16, progress: 16, loc: 34895, bind: 6 },
	bolt: { id: 1682, hit: 1683, startHeight: 120, endHeight: 120, progress: 48 },
	spawn: { melee: 8714, mage: 8715, hp: 30, bite: 3, cast: 4, gone: 7, max: { melee: 13, mage: 11 } },
	maxHit: 31,
	heal: { melee: 5, ranged: 10 },
};

const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
// Her side tiles: the row in front and the columns beside her, never her corners.
const beside = ([x, y]) => (y === 0 && Math.abs(x) <= 2) || (y >= -5 && y <= -1 && Math.abs(x) === 3);
const land = d => Math.floor((S.barb.base + S.barb.perTile * d + 14) / 30);
const body = u => [u, [u[0] + 1, u[1]], [u[0], u[1] - 1], [u[0] + 1, u[1] - 1]];

export function sarachnisFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const melee = o.style === 'melee';
	const wave = r() < 0.7;
	// Long enough for a wave to come, be killed and fade out before the loop starts over.
	const loop = wave ? 48 : 40;
	const home = melee ? [wave ? -2 : int(r, -2, 2), 0] : [int(r, -4, 4), int(r, 2, 3)];
	const pray = melee ? 'melee' : 'missiles';
	const first = int(r, 0, 3);
	const turns = [];
	for (let t = first; t < loop; t += S.speed) turns.push(t);
	// The stage: a web in most loops, a spawn wave in most (her hp past 66% or 33%), now and then neither.
	const webAt = r() < 0.75 ? turns[int(r, 0, 2)] : -1;
	const webLand = webAt >= 0 ? webAt + (cheb(S.sw, home) <= 5 ? 2 : 3) : -1;

	// The player's own attacks: every weapon tick but while bound (he stands still, so he still swings) and while he
	// walks to and from a magic spawn (melee only).
	const ticks = [];
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) ticks.push(t);
	const actors = [];
	const busy = new Map(); // player attack tick -> what it hits instead of her

	if (wave) {
		// The wave comes on one of his attacks 4-10 ticks in; the magic spawn first (it hurts more), then the melee one.
		const callAt = ticks.find(t => t >= 4 + int(r, 0, melee ? 2 : 6));
		const shown = callAt;
		// A melee fighter stands at her left corner, where the magic spawn (its tiles x -7..1, y -9..1) can come up
		// beside him; at range it comes up anywhere on its side.
		const mage = melee ? [-4, 1] : [int(r, -7, -4), int(r, -5, 1)];
		const meleeAt = [int(r, 4, 8), int(r, -7, -3)];
		actors.push({ id: 'mage', npc: S.spawn.mage, at: mage, hidden: true, fit: false, face: 'me' });
		actors.push({ id: 'bite', npc: S.spawn.melee, at: meleeAt, hidden: true, fit: false, face: 'me' });
		steps.push({ at: shown, show: ['mage', 'bite'] });
		// The melee spawn walks to the tile beside him (from his right, its 2 x 2 then touches his tile) and bites.
		const stop = [home[0] + 1, home[1] + 1];
		steps.push({ at: shown + 1, actor: 'bite', move: { to: stop, click: false } });
		const arrive = shown + cheb(meleeAt, stop);
		// He turns on the magic spawn (two hits), then the melee one once it is beside him, then her again.
		const after = ticks.filter(t => t > shown);
		const m = after.slice(0, 2);
		const b = after.filter(t => t > m[1] && t > arrive).slice(0, 2);
		const mageDead = m[1] + p.land;
		const biteDead = b[1] + p.land;
		m.forEach((t, i) => busy.set(t, { foe: 'mage', amount: i ? S.spawn.hp - 15 : 15 }));
		b.forEach((t, i) => busy.set(t, { foe: 'bite', amount: i ? S.spawn.hp - 15 : 15 }));
		for (const [id, dead] of [
			['mage', mageDead],
			['bite', biteDead],
		]) {
			steps.push({ at: dead, actor: id, seq: S.seq.death });
			steps.push({ at: dead + S.spawn.gone, hide: [id] });
		}
		// The magic spawn casts 1 tick after it appears and every 4; its bolt flies like her barbs.
		for (let t = shown + 1; t < mageDead; t += S.spawn.cast) {
			const d = cheb(mage, home);
			const end = S.barb.base + S.barb.perTile * d;
			const hit = r() < 0.55;
			steps.push({ at: t, actor: 'mage', seq: S.seq.ranged });
			steps.push({
				at: t,
				actor: 'mage',
				projectile: { id: S.bolt.id, to: 'me', ticks: Math.ceil(end / 30), delay: S.barb.start, cycles: end, startHeight: S.bolt.startHeight, endHeight: S.bolt.endHeight, slope: S.barb.slope, progress: S.bolt.progress },
			});
			// The result goes out with the cast, delayed to the bolt's end cycle (sarachnis.md); the splat on its landing.
			const pop = end % 30;
			steps.push({ at: (t + Math.floor(end / 30)) % loop, actor: 'me', spot: { id: hit ? S.bolt.hit : 85, height: 124, ...(pop ? { delay: pop } : {}) }, by: 'mage' });
			if (hit) steps.push({ at: (t + land(d)) % loop, actor: 'me', hit: { amount: int(r, 0, S.spawn.max.mage) }, by: 'mage' });
		}
		// The melee spawn bites on arrival and every 3 ticks; Protect from Melee holds when he prays it.
		for (let t = arrive; t < biteDead; t += S.spawn.bite)
			if (t > shown) {
				steps.push({ at: t, actor: 'bite', seq: S.seq.melee });
				steps.push({ at: t, actor: 'me', hit: { amount: melee ? int(r, 0, 1) : int(r, 0, S.spawn.max.melee) } });
			}
	}

	// Her turns: a bite beside her, else barbs; the web its own projectile on a turn's tick.
	for (const t of turns) {
		if (t === webAt) {
			steps.push({ at: t, actor: 'boss', seq: S.seq.ranged });
			const d = cheb(S.sw, home);
			steps.push({
				at: t,
				projectile: { id: S.web.id, from: S.sw.map((v, i) => v + (i ? 2 : -2)), to: 'me', ticks: Math.max(webLand - t, Math.ceil((S.web.base + S.web.perTile * d) / 30)), delay: S.web.start, cycles: S.web.base + S.web.perTile * d, startHeight: S.web.startHeight, endHeight: S.web.endHeight, slope: S.web.slope, progress: S.web.progress },
			});
			if (webLand < loop) {
				steps.push({ at: webLand, show: ['web'] });
				steps.push({ at: Math.min(loop - 1, webLand + S.web.bind), hide: ['web'] });
			}
		}
		if (melee && beside(home)) {
			if (t !== webAt) steps.push({ at: t, actor: 'boss', seq: S.seq.melee });
			const prayed = r() < 0.85;
			steps.push({ at: t, actor: 'me', hit: { amount: prayed ? 0 : int(r, 1, S.maxHit) } });
			if (!prayed && t + 1 < loop) steps.push({ at: t + 1, actor: 'boss', hit: { amount: S.heal.melee, kind: 'heal' } });
			continue;
		}
		const d = cheb(S.sw, home);
		const at = t + land(d);
		if (t !== webAt) steps.push({ at: t, actor: 'boss', seq: S.seq.ranged });
		steps.push({
			at: t,
			actor: 'boss',
			projectile: { id: S.barb.id, to: 'me', ticks: Math.ceil((S.barb.base + S.barb.perTile * d) / 30), delay: S.barb.start, cycles: S.barb.base + S.barb.perTile * d, startHeight: S.barb.startHeight, endHeight: S.barb.endHeight, slope: S.barb.slope, progress: S.barb.progress },
		});
		// Barbs thrown late in the loop land early in the next (the flight carries over the wrap).
		const prayed = r() < 0.85;
		steps.push({ at: at % loop, actor: 'me', hit: { amount: prayed ? 0 : int(r, 1, S.maxHit) } });
		if (!prayed) steps.push({ at: (at + 1) % loop, actor: 'boss', hit: { amount: S.heal.ranged, kind: 'heal' } });
	}
	for (const t of ticks) {
		const b = busy.get(t);
		if (b) K.attack(steps, r, p, t, loop, b);
		else K.attack(steps, r, p, t, loop);
	}
	for (let i = steps.length - 1; i >= 0; i--) if (steps[i].at >= loop) steps.splice(i, 1);
	const locs = webAt >= 0 && webLand < loop ? [{ id: 'web', loc: S.web.loc, at: home, hidden: true, fit: false }] : [];
	// The card opens a few ticks before the web or the wave, whichever comes first.
	const waveAt = steps.find(s => s.show?.includes('mage'))?.at ?? -1;
	const leads = [webAt, waveAt].filter(t => t >= 0);
	const open = leads.length ? Math.max(0, Math.min(...leads) - int(r, 1, 3)) : 0;
	return { loop, start: home, overhead: pray, actors, locs, sceneStart: open };
}
