import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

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
  sun.position.set(-7, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  // Reduce dotted self-shadow artifacts on low-poly terrain and rock meshes.
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.025;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  scene.add(sun);
}
