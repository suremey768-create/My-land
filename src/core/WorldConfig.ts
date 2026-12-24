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
    near: 28,
    far: 68,
  },
  map: {
    // The existing 7x7 placement area forms the centered starting parcel.
    initialGridCells: 7,
    centerX: -0.4,
    centerZ: 1.2,
    rotationY: Math.PI / 4,
    landWidth: 5.6,
    landDepth: 16.8,
  },
  camera: {
    frustumSize: 14.5,
    minZoom: 0.72,
    maxZoom: 1.8,
  },
} as const;
