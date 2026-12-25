/**
 * Shared material and atmosphere palette for My Land.
 * Asset materials should reference these tokens instead of defining
 * unrelated one-off colors.
 */
export const WORLD_PALETTE = {
  atmosphere: '#a9c7a2',
  grass: '#78a968',
  plotBase: '#806044',
  soil: '#9a7049',
  furrow: '#725036',
  wood: '#c49a68',
  treeBark: '#765139',
  treeLeaves: '#477e4c',
  sunlight: '#fff1d2',
  hemisphereSky: '#f4ffe9',
  hemisphereGround: '#637b58',
  selection: '#f0d477',
  // Terrain surface family: grass keeps a natural value range while soil
  // stays warm, matte, and in-family with the farming plot earth.
  grassLight: '#8dbd76',
  grassShade: '#5e8a4f',
  grassDry: '#a3a86a',
  terrainSoilLight: '#ad8158',
  terrainSoilDeep: '#5d4632',
  terrainGrassRoot: '#4f6a42',
  grassBladeShade: '#4a6b3d',
  grassSunlit: '#bcda8f',
} as const;
