import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { WORLD_PALETTE } from '../core/WorldPalette';
import { addWorldLighting } from './Lighting';
import { addTerrain } from './Terrain';
import { addDecorativeVegetation } from './Environment';
import { createFarmingPlots } from './FarmingPlots';
import type { FarmingPlots } from './FarmingPlots';

/**
 * Emergency ground used only if the authored terrain builder fails.
 * MeshBasicMaterial keeps it visible even if lighting initialization failed.
 */
function addEmergencyTerrain(scene: THREE.Scene): void {
  if (scene.getObjectByName('terrain-emergency-fallback')) return;
  const geometry = new THREE.PlaneGeometry(34, 28);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: WORLD_PALETTE.grass,
    side: THREE.DoubleSide,
  });
  const ground = new THREE.Mesh(geometry, material);
  ground.name = 'terrain-emergency-fallback';
  ground.position.y = 0.004;
  ground.frustumCulled = false;
  scene.add(ground);
}

/**
 * Composes the shared 3D world.
 * Optional environment systems are isolated so a single asset failure cannot
 * prevent the renderer from starting and leave only the atmosphere visible.
 */
export function createWorld(scene: THREE.Scene): FarmingPlots {
  scene.background = new THREE.Color(WORLD_PALETTE.atmosphere);
  scene.fog = new THREE.Fog(
    WORLD_PALETTE.atmosphere,
    WORLD_CONFIG.fog.near,
    WORLD_CONFIG.fog.far,
  );

  try {
    addWorldLighting(scene);
  } catch (error) {
    console.error('World lighting initialization failed.', error);
  }

  try {
    addTerrain(scene);
  } catch (error) {
    console.error('Authored terrain initialization failed; using emergency ground.', error);
    addEmergencyTerrain(scene);
  }

  const terrainSurface = scene.getObjectByName('terrain-grass-surface');
  const terrainPositions = terrainSurface instanceof THREE.Mesh
    ? terrainSurface.geometry.getAttribute('position')
    : undefined;
  if (!terrainPositions || terrainPositions.count < 3) {
    console.error('Authored terrain surface is missing or empty; using emergency ground.');
    addEmergencyTerrain(scene);
  }

  try {
    addDecorativeVegetation(scene);
  } catch (error) {
    console.error('Decorative environment initialization failed; keeping terrain visible.', error);
  }

  try {
    return createFarmingPlots(scene);
  } catch (error) {
    console.error('Farming plot initialization failed; keeping the world interactive shell alive.', error);
    return {
      hitAreas: [],
      setSelectedPlot: () => undefined,
      setPlotGridPosition: () => undefined,
      setPlotVisible: () => undefined,
    };
  }
}
