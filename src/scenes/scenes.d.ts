// Types for scenes.js (plain JS: the stage scenes, sent to the simulator's stage embed as sim:scene).

/** A scene as the stage embed takes it (its docs/embed.md "Scenes"); opaque here apart from these fields. */
export interface Scene {
  loop: number;
  once?: boolean;
  start?: number;
  [k: string]: unknown;
}

/** A card's scenes: one scene, or a rotation of them. */
export interface SceneRotation {
  rotate: Scene[];
  every: number;
  times?: number[];
  cardTimes?: boolean;
  kinds?: string[];
}

export type SceneSet = Scene | SceneRotation;

export interface SceneInput {
  id: string;
  slot?: string | null;
  empty?: boolean;
  kind?: string;
  from?: { id: string; kind?: string }[];
  tall?: boolean;
}

export interface Outfit {
  style: string;
  tier: string;
  [k: string]: unknown;
}

export interface OutfitStats {
  style?: string;
  topKills?: number;
  totalKills?: number;
  endgame?: boolean;
  bosses?: Record<string, { style: string; level: number; endgame: boolean }>;
}

export function outfitFor(stats?: OutfitStats): Outfit;
export function sceneFor(slide: SceneInput, outfit?: Outfit, seed?: number, showing?: number): SceneSet | null;
export function sceneMs(set: SceneSet | null): number;
export function onceStart(runs: Map<string, number>, key: string, scene: Scene, now?: number): Scene;
export function seeded(seed: number): () => number;
export function shuffled<T>(list: T[], rand: () => number): T[];
export function cardRand(seed: number, id: string, what: string): () => number;
export function soloBoss(slot: string | null | undefined): boolean;
export const SKILL_BOSS_KINDS: [string, string][];
export const DRAKAN_MS: number;
/** Where each skill is shown: the player's map tile (the ground's place). */
export const SKILL_PLACES: Record<string, { me: [number, number]; at?: [number, number]; rot?: number; view?: number; open?: boolean }>;
