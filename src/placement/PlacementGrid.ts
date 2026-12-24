import * as THREE from 'three';
import { GRID_CONFIG } from '../core/GridSystem';
import { WORLD_CONFIG } from '../core/WorldConfig';

/**
 * Shared placement/build grid. Minor cells show fine positioning;
 * stronger lines mark every 2x2 plot-sized block.
 */
export function createPlacementGrid(parent: THREE.Object3D) {
  const group = new THREE.Group();
  group.visible = false;
  group.renderOrder = 2;
  parent.add(group);

  const tile = GRID_CONFIG.tileSize;
  const minX = 0;
  const maxX = WORLD_CONFIG.map.initialGridCells;
  const minZ = 0;
  const maxZ = WORLD_CONFIG.map.initialGridCells;
  const y = 0.035;
  const minor: THREE.Vector3[] = [];
  const major: THREE.Vector3[] = [];

  for (let x = minX; x <= maxX; x += 1) {
    const target = x % 2 === 0 ? major : minor;
    const worldX = (x - GRID_CONFIG.originCellX) * tile;
    target.push(new THREE.Vector3(worldX, y, (minZ - GRID_CONFIG.originCellZ) * tile));
    target.push(new THREE.Vector3(worldX, y, (maxZ - GRID_CONFIG.originCellZ) * tile));
  }
  for (let z = minZ; z <= maxZ; z += 1) {
    const target = z % 2 === 0 ? major : minor;
    const worldZ = (z - GRID_CONFIG.originCellZ) * tile;
    target.push(new THREE.Vector3((minX - GRID_CONFIG.originCellX) * tile, y, worldZ));
    target.push(new THREE.Vector3((maxX - GRID_CONFIG.originCellX) * tile, y, worldZ));
  }

  const minorGeometry = new THREE.BufferGeometry().setFromPoints(minor);
  const majorGeometry = new THREE.BufferGeometry().setFromPoints(major);
  const minorLines = new THREE.LineSegments(minorGeometry, new THREE.LineBasicMaterial({
    color: 0xd8e2c9, transparent: true, opacity: 0.24, depthWrite: false,
  }));
  const majorLines = new THREE.LineSegments(majorGeometry, new THREE.LineBasicMaterial({
    color: 0xe7d39b, transparent: true, opacity: 0.62, depthWrite: false,
  }));
  minorLines.renderOrder = 2;
  majorLines.renderOrder = 3;
  group.add(minorLines, majorLines);

  return {
    setVisible(visible: boolean) { group.visible = visible; },
    dispose() {
      parent.remove(group);
      minorGeometry.dispose();
      majorGeometry.dispose();
      (minorLines.material as THREE.Material).dispose();
      (majorLines.material as THREE.Material).dispose();
    },
  };
}
