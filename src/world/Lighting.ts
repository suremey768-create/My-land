import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

/**
 * The shared sun position. Terrain and asset shading must reference this
 * so painted light responses always agree with the real light rig.
 */
export const SUN_POSITION = new THREE.Vector3(-7, 14, 8);

/**
 * Adds the shared lighting rig used by the complete game world.
 * Individual assets must not create their own competing global lights.
 */
export function addWorldLighting(scene: THREE.Scene): void {
  const hemisphere = new THREE.HemisphereLight(
    WORLD_PALETTE.hemisphereSky,
    WORLD_PALETTE.hemisphereGround,
    2.0,
  );
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight(WORLD_PALETTE.sunlight, 2.4);
  sun.position.copy(SUN_POSITION);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  scene.add(sun);
}
