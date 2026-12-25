import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { WORLD_PALETTE } from '../core/WorldPalette';
import { addWorldLighting } from './Lighting';
import { addTerrain } from './Terrain';
import { addDecorativeVegetation } from './Environment';
import { createFarmingPlots } from './FarmingPlots';
import type { FarmingPlots } from './FarmingPlots';

/**
 * Composes the shared 3D world.
 * Environment assets are kept separate from terrain and farming-plot systems.
 */
export function createWorld(scene: THREE.Scene): FarmingPlots {
  scene.background = new THREE.Color(WORLD_PALETTE.atmosphere);
  scene.fog = new THREE.Fog(
    WORLD_PALETTE.atmosphere,
    WORLD_CONFIG.fog.near,
    WORLD_CONFIG.fog.far,
  );

  addWorldLighting(scene);
  addTerrain(scene);
  addDecorativeVegetation(scene);
  return createFarmingPlots(scene);
}
