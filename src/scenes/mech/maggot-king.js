// The Maggot King on the recap's boss cards: the month card's fight (maggotFight in _scenes.js; sim maggot-king/
// data.ts, fight.ts, docs/bosses/maggot-king.md and its recording) played with the stage's own Maggot King in his
// lair. A random stage of it each showing: he opens far off past the bones (ranged or magic spits, their bile on the
// floor, prayed against) or near on them (head slams stepped out of and punished in a melee setup), and every screech
// (piles, their fragments, a larva shot down with a bow) takes him to the other row, the player switching setups as
// players do. He walks between his rows and along them after the player (sim maggot-king/fight.ts moveBoss).
//
// Scene tiles: the month card plays it in a real place with the tile (2911, 8035) as [0, 0]; here the lair is the
// stage slot's arena seen from the south (the player's side): x = map x - 2911, y = 8038 - map y, the king's home SW
// tile (2909, 8039) is the boss's offset [0, 0] (his far row; the near row on the bones is [x, 2]). So a place tile
// [x, y] is [x, y + 3] here and the king's SW tile [x, y] is the boss offset [x + 2, y + 4].

// The tiles the player uses (tools/test-recap-fights.mjs): his floor, map x 2904-2918, y 8033-8036.
export const maggotArea = { x0: -7, x1: 7, y0: 2, y1: 5 };
// The king's offsets: his SW tile's columns 2905-2912 on his far and near rows.
export const maggotBossBox = { x: 4, y0: 0, y1: 2 };

const TILE_KEYS = new Set(['at', 'to', 'from']);
const isTile = v => Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number');

export function maggotKingFight(steps, r, o, slot, K) {
	const sc = K.maggotFight(o, r, Math.floor(r() * 1000));
	const tile = ([x, y]) => [x, y + 3];
	const kingAt = ([x, y]) => [x + 2, y + 4];
	// A step's tiles moved to the arena, 'king' to the stage boss.
	const conv = (v, king) => {
		if (Array.isArray(v)) return v.map(x => conv(x, king));
		if (!v || typeof v !== 'object') return v === 'king' ? 'boss' : v;
		const out = {};
		for (const [k, x] of Object.entries(v)) {
			if (TILE_KEYS.has(k) && isTile(x)) out[k] = king ? kingAt(x) : tile(x);
			else if (k === 'move' && king) out[k] = { ...x, to: kingAt(x.to) };
			else out[k] = conv(x, false);
		}
		return out;
	};
	const king = sc.actors.find(a => a.id === 'king');
	const me = sc.actors.find(a => a.id === 'me');
	// His walks as the game's exact move over a tick a tile: the stage holds a boss's plain walk
	// wherever its footprint is off the players' floor, and on the bones it always is.
	let cur = kingAt(king.at);
	const walks = sc.steps.filter(s => s.actor === 'king' && s.move).sort((a, b) => a.at - b.at);
	for (const s of walks) {
		const to = kingAt(s.move.to);
		const tiles = Math.max(Math.abs(to[0] - cur[0]), Math.abs(to[1] - cur[1]));
		// (60 cycles is the longest exact move a scene takes.)
		if (tiles) steps.push({ at: s.at, actor: 'boss', move: { to, exact: Math.min(60, 30 * tiles) } });
		cur = to;
	}
	for (const s of sc.steps) {
		if (s.actor === 'king' && s.move) continue;
		const c = conv(s, s.actor === 'king');
		// (`by` names a scene actor; the stage boss is not one.)
		if (c.by === 'boss') delete c.by;
		steps.push(c);
	}
	// He opens where this fight starts him (on the loop's first tick, as the scene opens).
	steps.push({ at: 0, actor: 'boss', move: { to: kingAt(king.at), exact: 30 } });
	const actors = sc.actors.filter(a => a.id !== 'king' && a.id !== 'me').map(a => conv(a, false));
	return {
		loop: sc.loop,
		start: tile(me.at),
		...(me.overhead ? { overhead: me.overhead } : {}),
		me: conv({ ...me, face: 'boss' }, false),
		actors,
		locs: sc.locs.map(l => conv(l, false)),
	};
}
