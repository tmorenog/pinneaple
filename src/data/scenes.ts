// Per-location settings: where the cat appears when entering, how far it can walk,
// camera framing, music and the room's display name.
import type { SceneId } from '../engine/types';
import type { MusicMood } from '../engine/audio';

type Spawn = [number, number, number?];

export const SPAWNS: Record<SceneId, Record<string, Spawn>> = {
  living: { default: [-2.05, -1.5, 0.6], kitchen: [2.1, -0.5, -Math.PI / 2], bedroom: [1.95, -1.4, 0], town: [-2.1, 0.6, Math.PI / 2], paradise: [-0.1, -1.3, 0] },
  kitchen: { default: [-4.2, 0.4, Math.PI / 2], living: [-4.2, 0.4, Math.PI / 2] },
  bedroom: { default: [-4.2, 0.6, Math.PI / 2], living: [-4.2, 0.6, Math.PI / 2], bathroom: [4.2, 0.6, -Math.PI / 2] },
  bathroom: { default: [-4.2, 0.6, Math.PI / 2], bedroom: [-4.2, 0.6, Math.PI / 2] },
  paradise: { default: [0, 3, Math.PI] },
  town: { default: [-7.2, 1.2, Math.PI / 2], living: [-7.2, 1.2, Math.PI / 2], festival: [8.6, 1.4, -Math.PI / 2], museum: [8.6, 1.4, -Math.PI / 2] },
  festival: { default: [-8.4, 1.6, Math.PI / 2], town: [-8.4, 1.6, Math.PI / 2] },
  contest: { default: [0, 0.7, 0] },
  // Chapter 2
  museum: { default: [-4.5, 1.6, Math.PI / 2], town: [-4.5, 1.6, Math.PI / 2], planetpineapple: [3.4, 1.4, -Math.PI / 2] },
  planetpineapple: { default: [-3.5, 2.4, Math.PI / 2], museum: [-3.5, 2.4, Math.PI / 2] },
  // Chapter 3
  space: { default: [-2.0, 1.4, Math.PI / 2], town: [-2.0, 1.4, Math.PI / 2] },
};

export interface SceneConfig {
  name: string;
  music: MusicMood;
  /** walkable rectangle: [minX, maxX, minZ, maxZ] */
  bounds: [number, number, number, number];
  cam: { pos: [number, number, number]; target: [number, number, number]; fov: number };
  sky: string;
}

const roomCam = { pos: [0, 8.2, 11.6] as [number, number, number], target: [0, 0.7, -0.5] as [number, number, number], fov: 34 };

export const SCENES: Record<SceneId, SceneConfig> = {
  living: { name: 'Living Room', music: 'house', bounds: [-2.4, 2.4, -1.7, 2.1], cam: { pos: [0, 5.3, 7.8], target: [0, 0.85, -0.3], fov: 34 }, sky: '#ffe9a8' },
  kitchen: { name: 'Kitchen', music: 'house', bounds: [-4.6, 4.6, -2.2, 2.8], cam: roomCam, sky: '#ffe9a8' },
  bedroom: { name: 'Bedroom', music: 'house', bounds: [-4.6, 4.6, -1.8, 2.8], cam: roomCam, sky: '#ffe9a8' },
  bathroom: { name: 'Bathroom', music: 'house', bounds: [-4.6, 4.6, -1.9, 2.8], cam: roomCam, sky: '#ffe9a8' },
  paradise: { name: 'Pineapple Paradise', music: 'paradise', bounds: [-3, 3, 0, 4], cam: { pos: [0, 4, 16], target: [0, 5, 0], fov: 40 }, sky: '#ffd86b' },
  town: { name: 'Town', music: 'town', bounds: [-9.2, 9.2, -0.4, 3.6], cam: { pos: [0, 9.5, 16.5], target: [0, 1.2, 0], fov: 36 }, sky: '#8fd6ff' },
  festival: { name: 'Pineapple Festival', music: 'festival', bounds: [-9.2, 9.2, -0.2, 3.8], cam: { pos: [0, 9.5, 16.5], target: [0, 1.2, 0], fov: 36 }, sky: '#8fd6ff' },
  contest: { name: 'Fruit Outfit Contest', music: 'contest', bounds: [-5, 5, 0.5, 3], cam: { pos: [0, 5.2, 12.5], target: [0, 1.6, 0], fov: 34 }, sky: '#3a2a6e' },
  // Chapter 2
  museum: { name: 'Space Museum', music: 'town', bounds: [-6, 6, -0.4, 3.4], cam: { pos: [0, 8.5, 15.5], target: [0, 1.6, -0.5], fov: 36 }, sky: '#242a5e' },
  planetpineapple: { name: 'Planet Pineapple', music: 'paradise', bounds: [-7, 7, -0.4, 4], cam: { pos: [0, 8, 16], target: [0, 1.8, -0.5], fov: 40 }, sky: '#ffcf3f' },
  // Chapter 3
  space: { name: 'The Meowy Way', music: 'paradise', bounds: [-7, 7, -0.6, 3.6], cam: { pos: [0, 7.5, 15.5], target: [0, 1.8, -0.5], fov: 42 }, sky: '#140d2e' },
};

export interface Shot {
  pos: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

/** Named camera shots used by cutscenes. 'cat' (close on the cat) works everywhere. */
export const SHOTS: Partial<Record<SceneId, Record<string, Shot>>> = {
  living: {
    reveal: { pos: [-0.8, 3.2, 5.4], target: [-1.2, 0.8, -0.4], fov: 38 },
    window: { pos: [-2.2, 2.4, 2.6], target: [-3.3, 1.3, -2.2], fov: 34 },
    door: { pos: [0.6, 2.6, 4.6], target: [0.6, 1.5, -2.6], fov: 34 },
    table: { pos: [-0.6, 2.6, 3.8], target: [-1.2, 0.6, 0.2], fov: 34 },
    computer: { pos: [-1.6, 2.4, 2.2], target: [-3.1, 1.0, -1.9], fov: 34 },
    pile: { pos: [0, 3.2, 5.2], target: [0, 0.8, 0.2], fov: 40 },
    owner: { pos: [1.2, 2.6, 4.4], target: [1.4, 1.2, -1.6], fov: 34 },
  },
  paradise: {
    wide: { pos: [0, 4, 16], target: [0, 5, 0], fov: 42 },
    god: { pos: [0, 3, 9], target: [0, 6, 0], fov: 46 },
  },
  town: {
    lucky: { pos: [1.8, 2.6, 6.6], target: [0.8, 0.8, 1], fov: 34 },
    picnic: { pos: [-3.4, 2.2, 6.2], target: [-4.2, 0.6, 1.4], fov: 32 },
    well: { pos: [3.0, 2.6, 6.4], target: [3.8, 0.6, 1.2], fov: 34 },
  },
  space: {
    wide: { pos: [0, 6.5, 13.5], target: [0, 1.9, -0.5], fov: 44 },
    lucky: { pos: [-1.4, 2.8, 7], target: [-2.4, 1.4, 1], fov: 36 },
    overlord: { pos: [0, 4.2, 11], target: [0, 3.2, -1.2], fov: 44 },
    star: { pos: [1.4, 3.4, 8.5], target: [2.2, 2.6, -0.5], fov: 40 },
  },
  museum: {
    wide: { pos: [0, 6, 13], target: [0, 1.6, -0.5], fov: 38 },
    lucky: { pos: [-2.4, 2.6, 6.6], target: [-3.4, 0.8, 1], fov: 34 },
    portal: { pos: [0, 3.4, 9], target: [3.6, 1.6, -1], fov: 40 },
  },
  planetpineapple: {
    wide: { pos: [0, 7, 15], target: [0, 2.2, -0.5], fov: 44 },
    lucky: { pos: [-1.6, 2.6, 7], target: [-2.6, 0.9, 1.2], fov: 34 },
    rolo: { pos: [3.0, 2.8, 7], target: [4.0, 1.3, -0.5], fov: 34 },
    giant: { pos: [0, 4.5, 12], target: [0, 3.0, -1], fov: 44 },
  },
  festival: {
    lucky: { pos: [-1.5, 2.6, 7], target: [-2.4, 0.8, 1.2], fov: 34 },
    owner: { pos: [4.6, 2.8, 7.4], target: [4.4, 1.2, 1], fov: 34 },
    stage: { pos: [0, 4, 11], target: [0, 1.4, -2], fov: 36 },
  },
  contest: {
    stage: { pos: [0, 3.4, 9.5], target: [0, 1.3, 0], fov: 38 },
    c0: { pos: [-3, 2, 4.2], target: [-3, 1.0, 0], fov: 32 },
    c1: { pos: [-1, 2, 4.2], target: [-1, 1.0, 0], fov: 32 },
    c2: { pos: [1, 2, 4.2], target: [1, 1.0, 0], fov: 32 },
    c3: { pos: [3, 2, 4.2], target: [3, 1.0, 0], fov: 32 },
    winner: { pos: [0, 2.2, 5.2], target: [0, 1.4, 0], fov: 34 },
  },
};
