import * as THREE from 'three';
import { GRID_CONFIG } from '../core/GridSystem';
import { INITIAL_PLOTS } from '../core/PlotDefinitions';
import { WORLD_PALETTE } from '../core/WorldPalette';

export interface FarmingPlots {
  hitAreas: THREE.Mesh[];
  setSelectedPlot(plotIndex: number | null): void;
}

/**
 * Builds the initial square farming plots.
 * Logical hit areas occupy the full 2x2 grid footprint; visible geometry is
 * inset slightly so adjacent assets have a small, consistent visual gap.
 */
export function createFarmingPlots(scene: THREE.Scene): FarmingPlots {
  const plotGroup = new THREE.Group();
  scene.add(plotGroup);

  const hitAreas: THREE.Mesh[] = [];
  const selectionOutlines = new Map<number, THREE.LineSegments>();

  const footprintSize = 2 * GRID_CONFIG.tileSize;
  const visibleSize = footprintSize - GRID_CONFIG.visualGap;
  const halfVisibleSize = visibleSize / 2;
  const soilSize = visibleSize - 0.18;
  const borderThickness = 0.12;

  function createPlot(position: THREE.Vector3, index: number): THREE.Mesh {
    const group = new THREE.Group();
    group.position.copy(position);
    plotGroup.add(group);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(visibleSize, 0.22, visibleSize),
      new THREE.MeshStandardMaterial({
        color: WORLD_PALETTE.plotBase,
        roughness: 1,
      }),
    );
    base.position.y = 0;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(soilSize, 0.08, soilSize),
      new THREE.MeshStandardMaterial({
        color: WORLD_PALETTE.soil,
        roughness: 1,
      }),
    );
    soil.position.y = 0.15;
    soil.receiveShadow = true;
    group.add(soil);

    const borderMaterial = new THREE.MeshStandardMaterial({
      color: WORLD_PALETTE.wood,
      roughness: 0.9,
    });
    const borderPieces = [
      {
        size: [visibleSize, borderThickness, borderThickness] as const,
        pos: [0, 0.17, -halfVisibleSize] as const,
      },
      {
        size: [visibleSize, borderThickness, borderThickness] as const,
        pos: [0, 0.17, halfVisibleSize] as const,
      },
      {
        size: [borderThickness, borderThickness, visibleSize] as const,
        pos: [-halfVisibleSize, 0.17, 0] as const,
      },
      {
        size: [borderThickness, borderThickness, visibleSize] as const,
        pos: [halfVisibleSize, 0.17, 0] as const,
      },
    ];

    for (const piece of borderPieces) {
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(...piece.size),
        borderMaterial,
      );
      border.position.set(piece.pos[0], piece.pos[1], piece.pos[2]);
      border.castShadow = true;
      group.add(border);
    }

    const selectionOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(
        new THREE.BoxGeometry(visibleSize + 0.08, 0.3, visibleSize + 0.08),
      ),
      new THREE.LineBasicMaterial({
        color: WORLD_PALETTE.selection,
        transparent: true,
        opacity: 0.95,
      }),
    );
    selectionOutline.position.y = 0.2;
    selectionOutline.visible = false;
    group.add(selectionOutline);
    selectionOutlines.set(index, selectionOutline);

    // The invisible hit area covers the complete logical 2x2 footprint.
    const hitArea = new THREE.Mesh(
      new THREE.BoxGeometry(footprintSize, 0.5, footprintSize),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    hitArea.position.y = 0.1;
    hitArea.userData.plotIndex = index;
    group.add(hitArea);
    hitAreas.push(hitArea);
    return hitArea;
  }

  INITIAL_PLOTS.forEach(({ position, id }) => {
    createPlot(new THREE.Vector3(...position), id);
  });

  function setSelectedPlot(plotIndex: number | null): void {
    selectionOutlines.forEach((outline, id) => {
      outline.visible = id === plotIndex;
    });
  }

  return { hitAreas, setSelectedPlot };
}
