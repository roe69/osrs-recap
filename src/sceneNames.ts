// Readable names for the empty-stage scenes (the summary's picker), read from the scene itself: the place its ground is
// built round, or who is in it. Kept here, not in ./scenes, so the scene copy stays a plain port.
import { SKILL_PLACES, type Scene } from './scenes/scenes.js';
import { skillName } from './model';

// Skilling boss places (scenes.js SKILL_BOSS's ground.place tiles).
const PLACES: Record<string, string> = {
  '1639,3993': 'Wintertodt',
  '3039,2849': 'Tempoross, the ship',
  '3041,2871': 'Tempoross, the island',
  '3033,6045': 'Zalcano',
  '2272,5967': 'Hallowed Sepulchre',
};

const ACTORS: Record<string, string> = { drakan: 'Lord Drakan', king: 'The Maggot King' };

export function sceneName(scene: Scene, i: number): string {
  if (scene.once) return 'Fire line';
  const actors = Array.isArray(scene.actors) ? (scene.actors as { id?: string }[]) : [];
  for (const a of actors) if (a.id && ACTORS[a.id]) return ACTORS[a.id]!;
  const place = (scene.ground as { place?: number[] } | undefined)?.place;
  if (place) {
    const key = place.join(',');
    if (PLACES[key]) return PLACES[key]!;
    for (const [skill, p] of Object.entries(SKILL_PLACES)) if (p.me.join(',') === key) return skillName(skill);
  }
  return `Scene ${i + 1}`;
}
