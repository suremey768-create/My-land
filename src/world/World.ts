import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { WORLD_PALETTE } from '../core/WorldPalette';
import { addWorldLighting } from './Lighting';
import { addTerrain } from './Terrain';
import { createFarmingPlots } from './FarmingPlots';
import type { FarmingPlots } from './FarmingPlots';

/**
 * Composes the playable parcel and its surrounding natural 3D environment.
 * Terrain scenery is static and instanced where practical to limit draw calls.
 */
export function createWorld(scene: THREE.Scene): FarmingPlots {
  scene.background = new THREE.Color(WORLD_PALETTE.atmosphere);
  scene.fog = new THREE.Fog(
    WORLD_PALETTE.atmosphere,
    WORLD_CONFIG.fog.near,
    WORLD_CONFIG.fog.far,
  );

  addWorldLighting(scene);
  const worldRoot = new THREE.Group();
  worldRoot.rotation.y = WORLD_CONFIG.map.rotationY;
  scene.add(worldRoot);
  addTerrain(worldRoot);
  const farmingPlots = createFarmingPlots(worldRoot);
  farmingPlots.worldRoot = worldRoot;
  worldRoot.updateMatrixWorld(true);
  return farmingPlots;
}
