/**
 * Shared world configuration.
 * Keep global rendering and atmosphere settings here so the whole world
 * follows one predictable performance and visual baseline.
 */
export const WORLD_CONFIG = {
  renderer: {
    antialias: true,
    maxPixelRatio: 1.5,
    shadows: true,
    exposure: 1.15,
  },
  fog: {
    near: 22,
    far: 48,
  },
  camera: {
    frustumSize: 13,
    minZoom: 0.72,
    maxZoom: 1.8,
  },
} as const;
