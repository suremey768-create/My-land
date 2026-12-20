import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

/**
 * Adds the initial decorative trees around the farming area.
 * Tree production will move to reusable asset factories as the environment grows.
 */
export function addDecorativeVegetation(scene: THREE.Scene): void {
  const decorativeTrees = [
    [-5.5, -2.7],
    [-5.1, 2.8],
    [5.4, 2.7],
    [5.8, -2.5],
    [0, -5.2],
  ] as const;

  for (const [x, z] of decorativeTrees) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.2, 1.0, 7),
      new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.treeBark }),
    );
    trunk.position.set(x, 0.5, z);
    trunk.castShadow = true;
    scene.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.85, 1),
      new THREE.MeshStandardMaterial({
        color: WORLD_PALETTE.treeLeaves,
        roughness: 1,
      }),
    );
    crown.position.set(x, 1.45, z);
    crown.scale.set(1, 1.15, 1);
    crown.castShadow = true;
    scene.add(crown);
  }
}
