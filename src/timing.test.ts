import { describe, expect, it } from 'vitest';
import { isRotation, kindView, LIST_ROWS, playedOnce, readMs, timeCards, type Card } from './cards';
import { sceneFor, sceneMs } from './scenes/scenes.js';

const skillCard = (kind: string): Omit<Card, 'ms'> => ({
  id: 'skillbosses',
  eyebrow: 'Skills',
  title: 'Skilling bosses',
  empty: true,
  boss: null,
  rotNav: true,
  views: [],
  scene: { id: 'skillbosses', empty: true, kind },
});

describe('skilling bosses card', () => {
  const kind = 'wintertodt+tempoross+zalcano+sepulchre';
  const set = sceneFor({ id: 'skillbosses', empty: true, kind }, undefined, 3);
  if (!isRotation(set)) throw new Error('not a rotation');
  const n = set.rotate.length;

  it('lasts exactly one pass of its scenes', () => {
    const [c] = timeCards([skillCard(kind)], [], 3);
    expect(c!.ms).toBe(sceneMs(set));
  });
  it('stops on its last scene', () => {
    expect(playedOnce({ set, i: n - 2 })).toBe(false);
    expect(playedOnce({ set, i: n - 1 })).toBe(true);
    expect(playedOnce({ set: { ...set, cardTimes: false }, i: n - 1 })).toBe(false);
  });
  it('keeps Tempoross on its row for both of its scenes', () => {
    expect(set.kinds).toEqual(['wintertodt', 'tempoross', 'tempoross', 'zalcano', 'sepulchre']);
    expect(set.rotate.map((_, i) => kindView(set, i))).toEqual([0, 1, 1, 2, 3]);
  });
});

describe('card pace', () => {
  it('reads more figures for longer', () => {
    const tiles = (k: number) => readMs({ kind: 'tiles', items: Array.from({ length: k }, () => ({ label: 'a', value: '1' })) });
    expect(tiles(4)).toBeGreaterThan(tiles(3));
    expect(tiles(4)).toBeLessThanOrEqual(6000);
    expect(tiles(1)).toBe(tiles(2));
  });
  it('reads a long list for its lines in view only', () => {
    const list = (k: number) => readMs({ kind: 'list', label: 'x', items: Array.from({ length: k }, () => ({ label: 'a', value: '1' })) });
    expect(list(78)).toBe(list(LIST_ROWS));
    expect(list(LIST_ROWS)).toBeGreaterThan(list(LIST_ROWS - 1));
  });
  it('cuts a decorative fight when the reading ends', () => {
    const [c] = timeCards(
      [{ id: 'clues', eyebrow: '', title: '', empty: false, boss: null, views: [{ kind: 'tiles', items: [{ label: 'hard', value: '4' }] }], scene: { id: 'top-boss' } }],
      ['vorkath', 'zulrah', 'jad', 'zuk'],
      3,
    );
    expect(c!.ms).toBe(7000);
    expect(c!.viewMs).toEqual([7000]);
  });
});
