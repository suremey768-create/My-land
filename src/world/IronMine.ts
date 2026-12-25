import * as THREE from 'three';
import { GRID_CONFIG, type GridPosition } from '../core/GridSystem';
import { createIronOreMine } from './Environment';

const MINE_ID = 'mine-1';
const MINE_FOOTPRINT = { width: 5, depth: 4 } as const;

export interface IronMineWorldSystem {
  hitAreas: THREE.Mesh[];
  setSelected(selected: boolean): void;
  setGridPosition(position: GridPosition): void;
  setVisible(visible: boolean): void;
  update(deltaSeconds: number): void;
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
  // The footprint gains one cell on +X. Keep the original mine structure
  // anchored over its former 4x4 area; the new right-hand strip is for ore.
  model.position.x = -0.4;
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

  const oreCart = model.getObjectByName('ore-cart-root');
  if (!oreCart) throw new Error('Iron mine model is missing its ore cart root.');
  const oreStockpile = model.getObjectByName('ore-stockpile-root');
  if (!oreStockpile) throw new Error('Iron mine model is missing its ore stockpile.');
  let cartDirection = -1;
  let cartPause = 0;
  // Cart axle centers are at local Z 0.58 and 1.18; these asymmetric
  // limits let the wheels reach both ends of the fixed track.
  const cartMinZ = -0.85;
  const cartMaxZ = 2.35;
  const cartSpeed = 0.34;
  // The cart starts empty while travelling deeper into the mine.
  // Ore becomes visible when it reaches the loading end, then is hidden
  // again after the full cart reaches the entrance and unloads.
  const cartOre = oreCart.children.filter((child) => child.name.startsWith('ore-cart-rock-'));
  for (const rock of cartOre) rock.visible = false;

  return {
    hitAreas: [hit],
    setSelected: (selected) => { outline.visible = selected; },
    setVisible: (visible) => { root.visible = visible; hit.visible = visible; },
    update: (deltaSeconds) => {
      const delta = Math.min(Math.max(deltaSeconds, 0), 0.05);
      if (cartPause > 0) {
        cartPause = Math.max(0, cartPause - delta);
        return;
      }
      oreCart.position.z += cartDirection * cartSpeed * delta;
      if (oreCart.position.z <= cartMinZ) {
        oreCart.position.z = cartMinZ;
        for (const rock of cartOre) rock.visible = true;
        cartDirection = 1;
        cartPause = 0.9;
      } else if (oreCart.position.z >= cartMaxZ) {
        oreCart.position.z = cartMaxZ;
        for (const rock of cartOre) rock.visible = false;
        oreStockpile.visible = true;
        cartDirection = -1;
        cartPause = 0.9;
      }
    },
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
