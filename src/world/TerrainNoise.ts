import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';

/**
 * Deterministic noise helpers for the terrain.
 * Everything is seeded so the world looks identical on every device.
 */

/** Linear congruential generator matching the project's existing style. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export interface TerrainNoise {
  /** Single simplex sample in [-1, 1]. */
  sample(x: number, y: number): number;
  /** Two-octave fractal sum, still roughly in [-1, 1]. */
  fbm2(x: number, y: number): number;
}

export function createTerrainNoise(seed: number): TerrainNoise {
  const random = createSeededRandom(seed);
  const noise = new SimplexNoise({ random });

  return {
    sample: (x, y) => noise.noise(x, y),
    fbm2: (x, y) => {
      const broad = noise.noise(x, y);
      const medium = noise.noise(x * 2.13 + 37.2, y * 2.13 - 19.7) * 0.5;
      return broad * 0.8 + medium * 0.4;
    },
  };
}

export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
