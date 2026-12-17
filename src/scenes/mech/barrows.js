// The Barrows brothers on the recap's boss cards: one brother a showing (Ahrim, Dharok, Guthan, Karil, Torag or
// Verac), at a random stage of his fight, on the game's clock. Sources: sim barrows/data.ts and docs/bosses/barrows.md
// (eight recordings, replays/bosses/OSRS-Barrows and replays/community/bosses/OSRS-Barrows-*), the cache map of region
// 14231 and its loc defs, and the chest-room fights in those recordings' transcripts.
//
// Where: in his crypt (plane 3, his sarcophagus behind him), or in the chest room under the mounds (plane 0), where
// the last brother rises as the player opens the Chest (20973 at 3551,9695, 2 x 2; varbit 1394 turns it to the open
// form 20724 on the rise tick, the brother says "You dare steal from us!"; 22 chest-room rises recorded, all within
// two tiles of the opening tile 3551,9694: 3553,9694 and 3550,9694 among them).
//
// His attacks, every `speed` ticks: melee lands on the attack tick (Torag's two hammers both on it); Karil's bolt (seq
// 2075, projectile 27 from cycle 41 to 46 + 5 a tile, heights 155 -> 146) lands 1 + floor((3 + d) / 6) on; Ahrim's
// Fire Wave (1167, 155 on him, 156 from cycle 51 to 46 + 10 a tile, 172 -> 124, impact 157 or splash 85) lands
// 1 + floor((1 + d) / 3) on, and one cast in four is Confuse / Weaken / Curse (1163-1165, 102-110, no damage). The
// prayer read on the attack tick decides every one. Set effects, rolled on the attack tick, gfx at height 92 on the
// player: Ahrim's Blighted Aura 400 (1 in 5), Karil's Tainted Shot 401 (1 in 4), Torag's Corruption 399 (1 in 4),
// all through prayer; Verac's Defiler (1 in 4, no gfx) hits through Protect from Melee for up to 15; Guthan's
// Infestation (gfx 398 and a heal splat on him by the damage) and Dharok's Wretched Strength (29 at full hp, up to 57
// as his hitpoints fall) only land unprayed, here when the crypt's drain has just emptied the prayer points (prayer
// off, the hit lands, he drinks a dose, prayer back on).
//
// Scene tiles: the brother (size 1) on [0, -1], the player beside him; map -> scene by the sim's placeAt for the view.

export const BROTHERS = {
	ahrim: { npc: 1672, speed: 6, seq: 1167, pray: 'magic', effect: 400, effectOneIn: 5 },
	dharok: { npc: 1673, speed: 7, seq: 2067, pray: 'melee' },
	guthan: { npc: 1674, speed: 5, seq: 2080, pray: 'melee', effect: 398 },
	karil: { npc: 1675, speed: 4, seq: 2075, pray: 'missiles', effect: 401, effectOneIn: 4 },
	torag: { npc: 1676, speed: 5, seq: 2068, pray: 'melee', effect: 399, effectOneIn: 4 },
	verac: { npc: 1677, speed: 5, seq: 2062, pray: 'melee', effectOneIn: 4 },
};
// The stage slot's lobby npc is Dharok: the others are his form changed (sim `form`).
const SLOT_NPC = 1673;
export const BOLT = {
	proj: 27,
	delay: 41,
	base: 46,
	perTile: 5,
	startHeight: 155,
	endHeight: 146,
	slope: 5,
	progress: 11,
};
export const SPELL = { delay: 51, base: 46, perTile: 10, startHeight: 172, endHeight: 124, slope: 16, progress: 64 };
export const WAVE = { cast: 155, travel: 156, impact: 157, splash: 85 };
export const STAT_SPELLS = [
	{ seq: 1163, cast: 102, travel: 103, impact: 104 },
	{ seq: 1164, cast: 105, travel: 106, impact: 107 },
	{ seq: 1165, cast: 108, travel: 109, impact: 110 },
];
const DRINK = 829;
const VERAC_PRAYED_MAX = 15;
export const boltLand = d => 1 + Math.floor((3 + d) / 6);
export const spellLand = d => 1 + Math.floor((1 + d) / 3);

// Each crypt (plane 3): the sarcophagus footprint and the crypt floor (sim data.ts), the brother on the tile beside
// the sarcophagus's west side (every crypt has three open columns there), seen from the west so the sarcophagus
// stands behind him.
export const CRYPTS = {
	ahrim: { sarc: [3555, 3556, 9698, 9700], floor: [3552, 3559, 9697, 9702], boss: [3554, 9699] },
	dharok: { sarc: [3554, 3556, 9714, 9715], floor: [3551, 3558, 9712, 9717], boss: [3553, 9714] },
	guthan: { sarc: [3538, 3540, 9703, 9704], floor: [3535, 3543, 9701, 9706], boss: [3537, 9704] },
	karil: { sarc: [3550, 3551, 9682, 9684], floor: [3547, 3554, 9681, 9686], boss: [3549, 9683] },
	torag: { sarc: [3569, 3570, 9685, 9687], floor: [3566, 3573, 9684, 9688], boss: [3568, 9686] },
	verac: { sarc: [3573, 3574, 9705, 9707], floor: [3570, 3577, 9704, 9708], boss: [3572, 9706] },
};
// The chest room (plane 0): the Chest's SW tile, its open form, the room's open floor (inside the walls, off the
// torches 20716 and the chest), and two recorded rise tiles beside the chest's south side, seen from the west and
// from the east.
export const CHEST = { at: [3551, 9695], open: 20724, rotation: 0 };
export const CHEST_ROOM = {
	floor: [3547, 3556, 9690, 9699],
	blocked: ['3551,9695', '3552,9695', '3551,9696', '3552,9696', '3550,9693', '3550,9696', '3553,9693', '3553,9696'],
	setups: [
		{ boss: [3553, 9694], view: 1 },
		{ boss: [3550, 9694], view: 3 },
	],
};
// The player beside him (a melee brother is fought there: he does not walk here), side by side as the camera sees
// them; a bow or staff at Ahrim or Karil a tile back to one side. Scene tiles, the first open one of a shuffled list.
const MELEE_TILES = [
	[-1, -1],
	[1, -1],
];
const BACK_TILES = [
	[-1, 1],
	[1, 1],
	[-2, -1],
	[2, -1],
];

// The sim's placeAt: map tile -> scene tile for a place and view.
export const placeAt = (place, view, [x, y]) => {
	const dx = x - place[0];
	const dy = y - place[1];
	const v = view & 3;
	const [a, b] = v === 0 ? [dx, -dy] : v === 1 ? [-dy, -dx] : v === 2 ? [-dx, dy] : [dy, dx];
	return [a + 0, b + 0];
};
// Scene tile -> map tile (the inverse).
export const mapAt = (place, view, [a, b]) => {
	const v = view & 3;
	const [dx, dy] = v === 0 ? [a, -b] : v === 1 ? [-b, -a] : v === 2 ? [-a, b] : [b, a];
	return [place[0] + dx, place[1] + dy];
};

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const NAMES = Object.keys(BROTHERS);

export function barrowsFight(steps, r, o, slot, K) {
	const p = K.profileOf(o);
	const name = NAMES[int(r, 0, NAMES.length - 1)];
	const b = BROTHERS[name];
	const chest = r() < 0.5;
	// The place: scene [0, 0] the tile in front of the brother, who stands on [0, -1].
	const s = chest ? CHEST_ROOM.setups[int(r, 0, CHEST_ROOM.setups.length - 1)] : { boss: CRYPTS[name].boss, view: 1 };
	const view = s.view;
	const off = mapAt([0, 0], view, [0, -1]);
	const place = [s.boss[0] - off[0], s.boss[1] - off[1]];
	const plane = chest ? 0 : 3;
	const locs = chest
		? [{ id: 'chest', loc: CHEST.open, at: placeAt(place, view, CHEST.at), rotation: CHEST.rotation }]
		: [];
	// A crypt's patch stops two tiles past its west wall: the black cave rock filling the map beyond (20737, objects
	// the cutaway keeps) would stand between the camera and the crypt.
	const [cx0, cx1, cy0, cy1] = chest ? [] : CRYPTS[name].floor;
	const ground = chest
		? { from: [place[0] - 9, place[1] - 9, plane], size: [19, 19], place, view, open: true }
		: { from: [cx0 - 2, cy0 - 3, plane], size: [cx1 - cx0 + 6, cy1 - cy0 + 7], place, view, open: true };
	const blocked = new Set(chest ? CHEST_ROOM.blocked : []);
	if (!chest) {
		const [x0, x1, y0, y1] = CRYPTS[name].sarc;
		for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) blocked.add(`${x},${y}`);
	}
	const [fx0, fx1, fy0, fy1] = chest ? CHEST_ROOM.floor : CRYPTS[name].floor;
	const open = u => {
		const [x, y] = mapAt(place, view, u);
		return x >= fx0 && x <= fx1 && y >= fy0 && y <= fy1 && !blocked.has(`${x},${y}`);
	};
	const back = (name === 'ahrim' || name === 'karil') && o.style !== 'melee';
	const me = K.shuffled(back ? BACK_TILES : MELEE_TILES, r).find(open);
	const d = Math.max(Math.abs(me[0]), Math.abs(me[1] + 1));
	const n = Math.round(40 / b.speed);
	const loop = n * b.speed;
	const first = int(r, 1, 3);
	const attacks = Array.from({ length: n }, (_, k) => first + k * b.speed);
	// The set effect shows early in the loop (the card is up for its first seconds).
	const shown = int(r, 0, 1);
	const drained = name === 'dharok' || name === 'guthan';
	const busy = new Set();
	if (b.npc !== SLOT_NPC) steps.push({ at: 0, actor: 'boss', form: b.npc });
	// Dharok's stage: his hitpoints share, which sets his max hit.
	const hp = int(r, 10, 100);
	const dharokMax = Math.floor(29 * (1 + (100 - hp) / 100));
	attacks.forEach((A, k) => {
		const forced = k === shown;
		if (name === 'ahrim') {
			const stat = !forced && r() < 0.25 ? STAT_SPELLS[int(r, 0, 2)] : null;
			const cycles = SPELL.base + SPELL.perTile * d;
			const land = (A + spellLand(d)) % loop;
			const hit = r() < 0.7 || forced;
			const flight = {
				delay: SPELL.delay,
				cycles,
				startHeight: SPELL.startHeight,
				endHeight: SPELL.endHeight,
				slope: SPELL.slope,
				progress: SPELL.progress,
			};
			steps.push({
				at: A,
				actor: 'boss',
				seq: stat ? stat.seq : b.seq,
				spot: { id: stat ? stat.cast : WAVE.cast, height: 92 },
			});
			steps.push({
				at: A,
				actor: 'boss',
				projectile: { id: stat ? stat.travel : WAVE.travel, to: 'me', ticks: Math.ceil(cycles / 30), ...flight },
			});
			if (!stat && hit && (forced || r() < 1 / b.effectOneIn))
				steps.push({ at: A, actor: 'me', spot: { id: b.effect, height: 92 } });
			steps.push({
				at: land,
				actor: 'me',
				spot: { id: hit ? (stat ? stat.impact : WAVE.impact) : WAVE.splash, height: 124 },
			});
			if (!stat) steps.push({ at: land, actor: 'me', hit: { amount: 0 } });
			return;
		}
		if (name === 'karil') {
			const cycles = BOLT.base + BOLT.perTile * d;
			steps.push({ at: A, actor: 'boss', seq: b.seq });
			steps.push({
				at: A,
				actor: 'boss',
				projectile: {
					id: BOLT.proj,
					to: 'me',
					ticks: Math.ceil(cycles / 30),
					delay: BOLT.delay,
					cycles,
					startHeight: BOLT.startHeight,
					endHeight: BOLT.endHeight,
					slope: BOLT.slope,
					progress: BOLT.progress,
				},
			});
			if (forced || r() < 1 / b.effectOneIn) steps.push({ at: A, actor: 'me', spot: { id: b.effect, height: 92 } });
			steps.push({ at: (A + boltLand(d)) % loop, actor: 'me', hit: { amount: 0 } });
			return;
		}
		steps.push({ at: A, actor: 'boss', seq: b.seq });
		if (name === 'torag') {
			steps.push({ at: A, actor: 'me', hit: { amount: 0 } });
			steps.push({ at: A, actor: 'me', hit: { amount: 0 } });
			if (forced || r() < 1 / b.effectOneIn) steps.push({ at: A, actor: 'me', spot: { id: b.effect, height: 92 } });
			return;
		}
		if (name === 'verac') {
			const through = forced || r() < 1 / b.effectOneIn;
			steps.push({ at: A, actor: 'me', hit: { amount: through ? int(r, 1, VERAC_PRAYED_MAX) : 0 } });
			return;
		}
		// Dharok and Guthan: blocked, but for the one the drain leaves unprayed.
		if (!(drained && forced)) {
			steps.push({ at: A, actor: 'me', hit: { amount: 0 } });
			return;
		}
		const dmg = name === 'dharok' ? int(r, Math.ceil(dharokMax / 2), dharokMax) : int(r, 4, 24);
		steps.push({ at: A - 1, actor: 'me', overhead: null });
		steps.push({ at: A, actor: 'me', hit: { amount: dmg } });
		if (name === 'guthan') {
			steps.push({ at: A, actor: 'me', spot: { id: b.effect, height: 92 } });
			steps.push({ at: A, actor: 'boss', hit: { amount: dmg, kind: 'heal' } });
		}
		steps.push({ at: A + 1, actor: 'me', seq: DRINK });
		steps.push({ at: A + 2, actor: 'me', overhead: b.pray });
		for (const t of [A + 1, A + 2]) busy.add(t);
	});
	// His own attacks from where he stands, every weapon speed, never through the dose, the wrap's gap a whole speed.
	const start = int(r, 0, p.speed - 1);
	for (let t = start; t + p.speed <= loop + start; t += p.speed) if (!busy.has(t)) K.attack(steps, r, p, t, loop);
	const opening = Math.max(0, attacks[shown] - int(r, 1, 2));
	// Framed on the room round the pair (the open chest in front in the chest room; a crypt's floor ends a row
	// nearer), at the ring's pitch: the default fit put their heads at the stage's top edge.
	const frame = [
		[-2, -3],
		[2, -3],
		[-2, chest ? 2 : 1],
		[2, chest ? 2 : 1],
	];
	return { loop, start: me, overhead: b.pray, locs, ground, sceneStart: opening, pitch: 1450, frame };
}
