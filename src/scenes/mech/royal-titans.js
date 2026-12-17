// The Royal Titans on the recap's boss cards (Branda the Fire Queen on the ring, Eldric the Ice King across the strip
// from her): their front phase at a random point of each showing, on the game's clock (sim royal-titans/data.ts,
// fight.ts, docs/bosses/royal-titans.md; numbers there are from recordings).
//
// In the front phase both stand on their front columns with the player's row through their middle rows and stomp
// every 7 ticks, Eldric 2 ticks after her (11974 / 11973): 3211 on the 5 strip columns in front of each by her 3
// rows, 2 cycles later a tile further out, the splat a tick on, 0 through Protect from Melee while the other titan
// still fights. 4 or 5 stomps a phase. Left over from their back phase: a wall on one strip row (fire 56001 or icicles
// 56002 with its 3218 / 3221; it goes 39 ticks after it formed with 3220 / 3223), and three elementals in a line
// summoned up to 40 ticks before (fire 14150 from her rows, ice 14151 from his), swinging at the player every 4 ticks
// (0 through the prayer) until they blow up 16-40 ticks after their summon (11961 / 11959 and 3207 / 3206 on their
// tile, 3-10 on a player within a tile a tick later) or a mage's water or fire spell kills all three (40 each, the
// death seq, gone 3 ticks later). Not shown: the back phase's walks, the enrage teleports and the elemental blasts
// (the titans would stand off their tiles when the loop restarts).
//
// Scene tiles, seen from the north (where the player crawls in): x = 2907 - map x, y = map y - 9569, both titans' rows
// on y -3..-1 (the player's row y -2). Branda (the ring boss) is x -1..1, the strip x -2..-6, Eldric x -7..-9.

const T = {
	speed: 7,
	eldricLag: 2,
	stomps: [4, 5],
	seq: { branda: 11974, eldric: 11973 },
	stomp: { spot: 3211, perTile: 2, hit: 1 },
	npc: { eldric: 14147, fire: 14150, ice: 14151 },
	fire: { loc: 56001, cast: 3218, gone: 3220, attack: 11947, death: 11957, explode: 11961, burst: 3207, goneAfter: 2 },
	ice: { loc: 56002, cast: 3221, gone: 3223, attack: 11950, death: 11951, explode: 11959, burst: 3206, goneAfter: 1 },
	wallLife: 39,
	elemental: { speed: 4, explode: [16, 40], hit: [3, 10], deathGone: 3, hp: 40 },
};
const STRIP = [-2, -3, -4, -5, -6];
const ROWS = [-3, -2, -1];
const ROW = -2;
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

export function royalTitansFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const style = o.style;
	// Beside her (melee), or further along the strip.
	const home = style === 'melee' ? [-2, ROW] : [r() < 0.5 ? -4 : -5, ROW];
	const n = T.stomps[int(r, 0, 1)];
	const loop = n * T.speed;
	const b0 = int(r, 0, T.speed - 1);
	const wrap = t => ((t % loop) + loop) % loop;
	const actors = [{ id: 'eldric', npc: T.npc.eldric, at: [-8, ROW], face: 'boss' }];
	// Their stomps: the graphic out along her rows, a 0 on him (Protect from Melee, the other titan still up).
	for (let k = 0; k < n; k++) {
		for (const [who, at, seq] of [
			['boss', b0 + k * T.speed, T.seq.branda],
			['eldric', wrap(b0 + T.eldricLag + k * T.speed), T.seq.eldric],
		]) {
			steps.push({ at, actor: who, seq });
			STRIP.forEach((x, i) => {
				const out = who === 'boss' ? i + 1 : STRIP.length - i;
				for (const y of ROWS) steps.push({ at, mapAnim: { id: T.stomp.spot, at: [x, y], height: 0, delay: out * T.stomp.perTile } });
			});
			steps.push({ at: wrap(at + T.stomp.hit), actor: 'me', hit: { amount: 0 } });
		}
	}
	// A wall from the back phase on a strip row off his, going some time in the loop.
	const kind = r() < 0.5 ? T.fire : T.ice;
	const wallRow = [-7, -6, -5, 0, 1, 2, 3][int(r, 0, 6)];
	const wallGoes = int(r, 1, loop - 1);
	const locs = STRIP.map((x, i) => ({ id: `wall${i}`, loc: kind.loc, at: [x, wallRow], fit: false }));
	steps.push({ at: wallGoes, hide: locs.map(l => l.id) });
	for (const x of STRIP) steps.push({ at: wallGoes, mapAnim: { id: kind.gone, at: [x, wallRow], height: 0 } });
	// Three elementals in a line beside him, from the titan whose rows they rose from, swinging every 4 ticks.
	const elem = r() < 0.5 ? T.fire : T.ice;
	const elemNpc = elem === T.fire ? T.npc.fire : T.npc.ice;
	const col = home[0] === -2 ? -3 : home[0] + (r() < 0.5 ? 1 : -1);
	const line = [ROW - 1, ROW, ROW + 1].map(y => [col, y]);
	const ids = line.map((at, i) => {
		const id = `elemental${i}`;
		actors.push({ id, npc: elemNpc, at, face: 'me', fit: false });
		return id;
	});
	// Their end: a mage's water / fire spell kills all three; otherwise they blow up.
	const end = int(r, 6, loop - 6);
	const mage = style === 'magic';
	for (const [i, id] of ids.entries())
		for (let t = int(r, 0, T.elemental.speed - 1) + i; t < end; t += T.elemental.speed) {
			steps.push({ at: t, actor: id, seq: elem.attack });
			steps.push({ at: wrap(t + 1), actor: 'me', hit: { amount: 0 }, by: id });
		}
	if (mage) {
		// His cast at the middle one, three 40s as it lands, each dies and is gone 3 ticks on.
		K.attack(steps, r, p, end - p.land, loop, { foe: ids[1], amount: T.elemental.hp });
		for (const id of [ids[0], ids[2]]) steps.push({ at: end, actor: id, hit: { amount: T.elemental.hp }, by: 'me' });
		for (const id of ids) steps.push({ at: end, actor: id, seq: elem.death });
		steps.push({ at: wrap(end + T.elemental.deathGone), hide: ids });
	} else {
		for (const id of ids) steps.push({ at: end, actor: id, seq: elem.explode });
		for (const at of line) steps.push({ at: end, mapAnim: { id: elem.burst, at, height: 0 } });
		if (line.some(at => cheb(at, home) <= 1)) steps.push({ at: wrap(end + 1), actor: 'me', hit: { amount: int(r, ...T.elemental.hit) } });
		steps.push({ at: wrap(end + elem.goneAfter), hide: ids });
	}
	// His own attacks on her, from where he stands (melee beside her), not while casting at the elementals.
	const busy = new Set(mage ? [end - p.land, end - p.land - 1] : []);
	for (let t = int(r, 0, p.speed - 1); t < loop; t += p.speed) if (!busy.has(t) && !busy.has(t + 1)) K.attack(steps, r, p, t, loop);
	return { loop, start: home, overhead: 'melee', actors, locs, sceneStart: Math.max(0, b0 - 1) };
}
