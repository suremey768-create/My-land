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
  terrain: {
    /** Full rectangular land size in world units (Y-up, plane on XZ). */
    width: 32.8,
    depth: 27.2,
    /** Long-axis offset of the land center from the world origin. */
    centerZ: 1.2,
    /** Heightfield tessellation; cell size stays close to 0.2 units. */
    segmentsX: 168,
    segmentsZ: 140,
    /** Depth of the cut-earth skirt below the surface, in world units. */
    skirtDepth: 2.6,
    /**
     * The buildable grid strip is kept nearly level so plots, placement
     * previews, and the y = 0 placement plane stay consistent.
     */
    keptStrip: {
      minX: -4.1,
      maxX: 4.1,
      minZ: -2.5,
      maxZ: 5.3,
      falloff: 2.2,
    },
    /** Procedural texture sizes; proportional to on-screen terrain area. */
    texture: {
      colorWidth: 1536,
      colorHeight: 1272,
      bumpWidth: 512,
      bumpHeight: 424,
      skirtWidth: 256,
      skirtHeight: 256,
    },
  },
} as const;
