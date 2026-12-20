import * as THREE from 'three';
import { GRID_CONFIG, type GridPosition } from '../core/GridSystem';
import { INITIAL_PLOTS } from '../core/PlotDefinitions';
import { WORLD_PALETTE } from '../core/WorldPalette';

export interface FarmingPlots {
  hitAreas: THREE.Mesh[];
  setSelectedPlot(plotIndex: number | null): void;
  setPlotGridPosition(plotIndex: number, position: GridPosition): void;
}

export function createFarmingPlots(scene: THREE.Scene): FarmingPlots {
  const plotGroup = new THREE.Group();
  scene.add(plotGroup);
  const hitAreas: THREE.Mesh[] = [];
  const selectionOutlines = new Map<number, THREE.LineSegments>();
  const plotGroups = new Map<number, THREE.Group>();
  const borderThickness = 0.12;

  function createPlot(position: THREE.Vector3, index: number, footprint: { width: number; depth: number }): void {
    const footprintWidth = footprint.width * GRID_CONFIG.tileSize;
    const footprintDepth = footprint.depth * GRID_CONFIG.tileSize;
    const visibleWidth = footprintWidth - GRID_CONFIG.visualGap;
    const visibleDepth = footprintDepth - GRID_CONFIG.visualGap;
    const halfVisibleWidth = visibleWidth / 2;
    const halfVisibleDepth = visibleDepth / 2;
    const soilWidth = visibleWidth - 0.18;
    const soilDepth = visibleDepth - 0.18;
    const group = new THREE.Group();
    group.position.copy(position);
    plotGroup.add(group);
    plotGroups.set(index, group);

    const base = new THREE.Mesh(new THREE.BoxGeometry(visibleWidth, 0.22, visibleDepth), new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.plotBase, roughness: 1 }));
    base.position.y = 0;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(soilWidth, 0.08, soilDepth), new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.soil, roughness: 1 }));
    soil.position.y = 0.15;
    soil.receiveShadow = true;
    group.add(soil);

    const borderMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.wood, roughness: 0.9 });
    const borderPieces = [
      { size: [visibleWidth, borderThickness, borderThickness] as const, pos: [0, 0.17, -halfVisibleDepth] as const },
      { size: [visibleWidth, borderThickness, borderThickness] as const, pos: [0, 0.17, halfVisibleDepth] as const },
      { size: [borderThickness, borderThickness, visibleDepth] as const, pos: [-halfVisibleWidth, 0.17, 0] as const },
      { size: [borderThickness, borderThickness, visibleDepth] as const, pos: [halfVisibleWidth, 0.17, 0] as const },
    ];
    for (const piece of borderPieces) {
      const border = new THREE.Mesh(new THREE.BoxGeometry(...piece.size), borderMaterial);
      border.position.set(piece.pos[0], piece.pos[1], piece.pos[2]);
      border.castShadow = true;
      group.add(border);
    }

    const selectionOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(visibleWidth + 0.08, 0.3, visibleDepth + 0.08)),
      new THREE.LineBasicMaterial({ color: WORLD_PALETTE.selection, transparent: true, opacity: 0.95 }),
    );
    selectionOutline.position.y = 0.2;
    selectionOutline.visible = false;
    group.add(selectionOutline);
    selectionOutlines.set(index, selectionOutline);

    const hitArea = new THREE.Mesh(new THREE.BoxGeometry(footprintWidth, 0.5, footprintDepth), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hitArea.position.y = 0.1;
    hitArea.userData.plotIndex = index;
    group.add(hitArea);
    hitAreas.push(hitArea);
  }

  INITIAL_PLOTS.forEach(({ position, id, footprint }) => createPlot(new THREE.Vector3(...position), id, footprint));

  function setSelectedPlot(plotIndex: number | null): void {
    selectionOutlines.forEach((outline, id) => { outline.visible = id === plotIndex; });
  }

  function setPlotGridPosition(plotIndex: number, position: GridPosition): void {
    const group = plotGroups.get(plotIndex);
    if (!group) return;
    const definition = INITIAL_PLOTS.find((plot) => plot.id === plotIndex);
    if (!definition) return;
    group.position.set(
      (position.x + definition.footprint.width / 2 - GRID_CONFIG.originCellX) * GRID_CONFIG.tileSize,
      0.08,
      (position.z + definition.footprint.depth / 2 - GRID_CONFIG.originCellZ) * GRID_CONFIG.tileSize,
    );
  }

  return { hitAreas, setSelectedPlot, setPlotGridPosition };
}
