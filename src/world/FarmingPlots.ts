import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
  const woodMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.wood, roughness: 0.88 });
  const woodLightMaterial = new THREE.MeshStandardMaterial({ color: '#dfb982', roughness: 0.82 });
  const woodDarkMaterial = new THREE.MeshStandardMaterial({ color: '#946b45', roughness: 0.95 });
  const baseMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.plotBase, roughness: 1 });
  const soilMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.soil, roughness: 1 });
  // Shared deterministic soil texture.
  const textureSize = 64;
  const pixels = new Uint8Array(textureSize * textureSize * 4);
  let seed = 193;
  for (let i = 0; i < textureSize * textureSize; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const shade = 224 + (seed >>> 27);
    pixels.set([shade, shade, shade, 255], i * 4);
  }
  const soilTexture = new THREE.DataTexture(pixels, textureSize, textureSize, THREE.RGBAFormat);
  soilTexture.colorSpace = THREE.SRGBColorSpace;
  soilTexture.wrapS = soilTexture.wrapT = THREE.RepeatWrapping;
  soilTexture.magFilter = THREE.LinearFilter;
  soilTexture.minFilter = THREE.LinearMipMapLinearFilter;
  soilTexture.generateMipmaps = true;
  soilTexture.needsUpdate = true;
  soilMaterial.map = soilTexture;
  const soilRidgeMaterial = new THREE.MeshStandardMaterial({ color: '#b4875a', map: soilTexture, roughness: 1 });
  const furrowMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.furrow, roughness: 1 });
  const detailMaterial = new THREE.MeshStandardMaterial({ color: '#c49767', roughness: 1 });

  // Reuse geometry across plots; small bevels catch light without high segment counts.
  const boxGeometries = new Map<string, THREE.BufferGeometry>();
  function boxGeometry(size: [number, number, number]): THREE.BufferGeometry {
    const key = size.join(',');
    let geometry = boxGeometries.get(key);
    if (!geometry) {
      const radius = Math.min(0.035, Math.min(...size) * 0.22);
      geometry = new RoundedBoxGeometry(...size, 1, radius);
      boxGeometries.set(key, geometry);
    }
    return geometry;
  }

  function addBox(
    parent: THREE.Group,
    size: [number, number, number],
    position: [number, number, number],
    material: THREE.Material,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(boxGeometry(size), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function createPlot(position: THREE.Vector3, index: number, footprint: { width: number; depth: number }): void {
    const footprintWidth = footprint.width * GRID_CONFIG.tileSize;
    const footprintDepth = footprint.depth * GRID_CONFIG.tileSize;
    const visibleWidth = footprintWidth - GRID_CONFIG.visualGap;
    const visibleDepth = footprintDepth - GRID_CONFIG.visualGap;
    const halfVisibleWidth = visibleWidth / 2;
    const halfVisibleDepth = visibleDepth / 2;
    const soilWidth = visibleWidth - 0.22;
    const soilDepth = visibleDepth - 0.22;
    const group = new THREE.Group();
    group.position.copy(position);
    plotGroup.add(group);
    plotGroups.set(index, group);

    // Solid, slightly oversized foundation gives the plot a readable silhouette.
    addBox(group, [visibleWidth, 0.2, visibleDepth], [0, 0, 0], baseMaterial);
    addBox(group, [soilWidth, 0.075, soilDepth], [0, 0.135, 0], soilMaterial);

    // Soft, stylized planting ridges with darker furrows between them.
    const ridgeCount = 3;
    const ridgeDepth = Math.min(0.16, soilDepth / 4);
    const ridgeSpacing = soilDepth / ridgeCount;
    for (let row = 0; row < ridgeCount; row += 1) {
      const z = -soilDepth / 2 + ridgeSpacing * (row + 0.5);
      const ridge = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 8),
        soilRidgeMaterial,
      );
      ridge.scale.set(soilWidth * 0.49, 0.028, ridgeDepth * 0.62);
      ridge.position.set(0, 0.19, z);
      ridge.castShadow = true;
      ridge.receiveShadow = true;
      group.add(ridge);
      if (row < ridgeCount - 1) {
        addBox(group, [soilWidth * 0.94, 0.012, 0.025], [0, 0.194, z + ridgeSpacing / 2], furrowMaterial);
      }
    }

    // Four chunky timber boards form the fixed frame.
    const boardHeight = 0.14;
    const boardY = 0.17;
    const boardInset = borderThickness / 2;
    addBox(group, [visibleWidth, boardHeight, borderThickness], [0, boardY, -halfVisibleDepth + boardInset], woodMaterial);
    addBox(group, [visibleWidth, boardHeight, borderThickness], [0, boardY, halfVisibleDepth - boardInset], woodMaterial);
    addBox(group, [borderThickness, boardHeight, visibleDepth - borderThickness * 2], [-halfVisibleWidth + boardInset, boardY, 0], woodMaterial);
    addBox(group, [borderThickness, boardHeight, visibleDepth - borderThickness * 2], [halfVisibleWidth - boardInset, boardY, 0], woodMaterial);

    // Subtle top highlights and grain marks make the timber feel less like plain boxes.
    const topY = boardY + boardHeight / 2 + 0.002;
    const grainLength = visibleWidth * 0.34;
    for (const z of [-halfVisibleDepth + boardInset, halfVisibleDepth - boardInset]) {
      addBox(group, [grainLength, 0.006, 0.012], [0, topY, z], woodLightMaterial);
      addBox(group, [grainLength * 0.42, 0.004, 0.009], [-visibleWidth * 0.27, topY + 0.001, z + 0.018], woodDarkMaterial);
    }
    for (const x of [-halfVisibleWidth + boardInset, halfVisibleWidth - boardInset]) {
      addBox(group, [0.012, 0.006, visibleDepth * 0.3], [x, topY, 0], woodLightMaterial);
    }

    // Small rounded knots on the front and back boards.
    for (const z of [-halfVisibleDepth + boardInset, halfVisibleDepth - boardInset]) {
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), woodDarkMaterial);
      knot.scale.set(1.35, 0.28, 0.7);
      knot.position.set(visibleWidth * 0.22, boardY + 0.012, z);
      knot.castShadow = true;
      group.add(knot);
      const knotHighlight = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), woodLightMaterial);
      knotHighlight.scale.set(1.3, 0.3, 0.8);
      knotHighlight.position.set(visibleWidth * 0.22, boardY + 0.019, z - 0.003);
      group.add(knotHighlight);
    }

    // A few tiny soil clumps add visual variation without turning into crop models.
    const clumpPositions: Array<[number, number]> = [
      [-soilWidth * 0.31, -soilDepth * 0.28],
      [soilWidth * 0.34, -soilDepth * 0.08],
      [-soilWidth * 0.12, soilDepth * 0.31],
      [soilWidth * 0.28, soilDepth * 0.3],
    ];
    clumpPositions.forEach(([x, z], clumpIndex) => {
      const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.025, 0), clumpIndex % 2 === 0 ? detailMaterial : furrowMaterial);
      clump.position.set(x, 0.205, z);
      clump.scale.set(1.35, 0.55, 0.85);
      clump.rotation.y = clumpIndex * 0.7;
      clump.castShadow = true;
      group.add(clump);
    });

    // Batch static meshes by material; picking and selection stay independent.
    const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const child of [...group.children]) {
      if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
      child.updateMatrix();
      const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      geometry.applyMatrix4(child.matrix);
      const batch = batches.get(child.material) ?? [];
      batch.push(geometry);
      batches.set(child.material, batch);
      group.remove(child);
    }
    for (const [material, geometries] of batches) {
      const merged = mergeGeometries(geometries, false);
      if (!merged) throw new Error('Unable to merge plot geometry');
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      geometries.forEach((geometry) => geometry.dispose());
    }

    const selectionOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(visibleWidth + 0.08, 0.3, visibleDepth + 0.08)),
      new THREE.LineBasicMaterial({ color: WORLD_PALETTE.selection, transparent: true, opacity: 0.95 }),
    );
    selectionOutline.position.y = 0.2;
    selectionOutline.visible = false;
    group.add(selectionOutline);
    selectionOutlines.set(index, selectionOutline);

    const hitArea = new THREE.Mesh(
      new THREE.BoxGeometry(footprintWidth, 0.5, footprintDepth),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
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
