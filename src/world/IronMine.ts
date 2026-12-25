import * as THREE from 'three';
import { GRID_CONFIG, type GridPosition } from '../core/GridSystem';
import { createIronOreMine } from './Environment';

const MINE_ID = 'mine-1';
const MINE_FOOTPRINT = { width: 4, depth: 4 } as const;

export interface IronMineWorldSystem {
  hitAreas: THREE.Mesh[];
  setSelected(selected: boolean): void;
  setGridPosition(position: GridPosition): void;
  setVisible(visible: boolean): void;
}

/** Owns the mine's world model and interaction target; gameplay state lives in AssetSystem. */
export function createIronMineWorldSystem(scene: THREE.Scene): IronMineWorldSystem {
  const root = new THREE.Group();
  root.name = MINE_ID;
  root.userData.worldAssetId = MINE_ID;
  root.userData.assetKind = 'mine';
  const model = createIronOreMine();
  model.scale.setScalar(0.78);
  model.userData.worldAssetId = MINE_ID;
  root.add(model);

  const width = MINE_FOOTPRINT.width * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
  const depth = MINE_FOOTPRINT.depth * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(width + 0.08, 0.34, depth + 0.08)),
    new THREE.LineBasicMaterial({ color: 0xe0b56d, transparent: true, opacity: 0.95 }),
  );
  outline.position.y = 0.2;
  outline.visible = false;
  root.add(outline);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(MINE_FOOTPRINT.width * GRID_CONFIG.tileSize, 0.52, MINE_FOOTPRINT.depth * GRID_CONFIG.tileSize),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hit.position.y = 0.16;
  hit.userData.worldAssetId = MINE_ID;
  root.add(hit);
  scene.add(root);

  return {
    hitAreas: [hit],
    setSelected: (selected) => { outline.visible = selected; },
    setVisible: (visible) => { root.visible = visible; hit.visible = visible; },
    setGridPosition: (position) => {
      root.position.set(
        (position.x + MINE_FOOTPRINT.width / 2 - GRID_CONFIG.originCellX) * GRID_CONFIG.tileSize,
        0.08,
        (position.z + MINE_FOOTPRINT.depth / 2 - GRID_CONFIG.originCellZ) * GRID_CONFIG.tileSize,
      );
    },
  };
}

export { MINE_ID, MINE_FOOTPRINT };
