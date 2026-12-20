import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

/**
 * Creates the base terrain mesh.
 * Keep terrain-wide geometry and materials in this module.
 */
export function addTerrain(scene: THREE.Scene): void {
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: WORLD_PALETTE.grass,
    roughness: 1,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
}
