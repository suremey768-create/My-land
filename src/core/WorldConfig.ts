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
    near: 30,
    far: 78,
  },
  map: {
    // Broad rectangular land surrounded by a complete natural environment.
    initialGridCells: 7,
    centerX: -0.4,
    centerZ: 1.2,
    rotationY: Math.PI / 4,
    landWidth: 10,
    landDepth: 18,
  },
  camera: {
    frustumSize: 19.5,
    minZoom: 0.72,
    maxZoom: 1.8,
  },
} as const;
