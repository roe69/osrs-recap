import { describe, expect, it } from 'vitest';
import { BOSSES, SKILL_SLOT, otherBosses } from './bosses';
import { bossChoices, ringFrom } from './cards';

const slotOf = (k: string) => BOSSES[k]!.slot!;

describe('skilling bosses are never fought', () => {
  it('maps Tempoross, Wintertodt and Zalcano to their scenes', () => {
    expect(SKILL_SLOT[slotOf('tempoross')]).toBe('tempoross');
    expect(SKILL_SLOT[slotOf('wintertodt')]).toBe('wintertodt');
    expect(SKILL_SLOT[slotOf('zalcano')]).toBe('zalcano');
    expect(SKILL_SLOT[slotOf('vorkath')]).toBeUndefined();
  });
  it('keeps them off the ring', () => {
    const ring = ringFrom([slotOf('tempoross'), slotOf('vorkath'), slotOf('wintertodt'), slotOf('zalcano')], 7);
    expect(ring).toContain(slotOf('vorkath'));
    expect(ring.some((s) => SKILL_SLOT[s])).toBe(false);
  });
  it('keeps them out of the boss picker', () => {
    const rows = ['tempoross', 'vorkath', 'wintertodt'].map((k) => ({ slot: slotOf(k), name: k }));
    expect(bossChoices(rows, []).map((c) => c.slot)).toEqual([slotOf('vorkath')]);
  });
  it('lists every other stage boss once after the player\'s own, never a skilling one', () => {
    const rest = otherBosses([{ slot: slotOf('vorkath') }]);
    const slots = rest.map((c) => c.slot);
    expect(slots).toContain('ocellus');
    expect(slots).not.toContain(slotOf('vorkath'));
    expect(slots.some((s) => SKILL_SLOT[s])).toBe(false);
    expect(new Set(slots).size).toBe(slots.length);
    expect(rest.find((c) => c.slot === 'olm')?.name).toBe('Chambers of Xeric');
  });
});
