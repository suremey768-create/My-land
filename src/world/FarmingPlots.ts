import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

export interface FarmingPlots {
  hitAreas: THREE.Mesh[];
  setSelectedPlot(plotIndex: number | null): void;
}

/**
 * Builds the initial farming plots and owns their 3D selection outlines.
 * The UI remains in main.ts and calls setSelectedPlot to keep both views synced.
 */
export function createFarmingPlots(scene: THREE.Scene): FarmingPlots {
  const plotGroup = new THREE.Group();
  scene.add(plotGroup);

  const hitAreas: THREE.Mesh[] = [];
  const selectionOutlines: THREE.LineSegments[] = [];
  const plotPositions = [
    new THREE.Vector3(-2.15, 0.08, 0.25),
    new THREE.Vector3(2.15, 0.08, -0.25),
  ];

  function createPlot(position: THREE.Vector3, index: number): THREE.Mesh {
    const group = new THREE.Group();
    group.position.copy(position);
    plotGroup.add(group);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.22, 2.5),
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
      new THREE.BoxGeometry(3.02, 0.08, 2.32),
      new THREE.MeshStandardMaterial({
        color: WORLD_PALETTE.soil,
        roughness: 1,
      }),
    );
    soil.position.y = 0.15;
    soil.receiveShadow = true;
    group.add(soil);

    const rows = 3;
    for (let row = 0; row < rows; row += 1) {
      const furrow = new THREE.Mesh(
        new THREE.BoxGeometry(2.72, 0.025, 0.035),
        new THREE.MeshStandardMaterial({
          color: WORLD_PALETTE.furrow,
          roughness: 1,
        }),
      );
      furrow.position.set(0, 0.205, -0.72 + row * 0.72);
      group.add(furrow);
    }

    const borderMaterial = new THREE.MeshStandardMaterial({
      color: WORLD_PALETTE.wood,
      roughness: 0.9,
    });
    const borderPieces = [
      { size: [3.2, 0.12, 0.12] as const, pos: [0, 0.17, -1.25] as const },
      { size: [3.2, 0.12, 0.12] as const, pos: [0, 0.17, 1.25] as const },
      { size: [0.12, 0.12, 2.5] as const, pos: [-1.6, 0.17, 0] as const },
      { size: [0.12, 0.12, 2.5] as const, pos: [1.6, 0.17, 0] as const },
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

    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12),
      new THREE.MeshStandardMaterial({
        color: index === 1 ? '#e5c46b' : '#d6e0a1',
      }),
    );
    marker.position.set(-1.25, 0.28, -0.92);
    group.add(marker);

    const selectionOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.34, 0.3, 2.64)),
      new THREE.LineBasicMaterial({
        color: WORLD_PALETTE.selection,
        transparent: true,
        opacity: 0.95,
      }),
    );
    selectionOutline.position.y = 0.2;
    selectionOutline.visible = false;
    group.add(selectionOutline);
    selectionOutlines.push(selectionOutline);

    const hitArea = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.5, 2.5),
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

  plotPositions.forEach((position, index) => createPlot(position, index + 1));

  function setSelectedPlot(plotIndex: number | null): void {
    selectionOutlines.forEach((outline, index) => {
      outline.visible = index + 1 === plotIndex;
    });
  }

  return { hitAreas, setSelectedPlot };
}
