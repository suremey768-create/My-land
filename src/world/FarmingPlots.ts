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

/**
 * Farming plot model v2:
 * a single sculpted field surface inside a substantial, joined timber frame.
 * Unlike the previous three repeated soil mounds, the soil is one continuous
 * piece of geometry with four broad cultivation channels shaped into it.
 */
export function createFarmingPlots(scene: THREE.Scene): FarmingPlots {
  const root = new THREE.Group();
  scene.add(root);

  const hitAreas: THREE.Mesh[] = [];
  const outlines = new Map<number, THREE.LineSegments>();
  const groups = new Map<number, THREE.Group>();

  const wood = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.wood, roughness: 0.84 });
  const woodTop = new THREE.MeshStandardMaterial({ color: '#c99b68', roughness: 0.78 });
  const endGrain = new THREE.MeshStandardMaterial({ color: '#795337', roughness: 0.96 });
  const soilSide = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.furrow, roughness: 1 });
  const earth = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 1,
    vertexColors: true,
  });

  function roundedBox(
    size: [number, number, number],
    radius: number,
  ): THREE.BufferGeometry {
    return new RoundedBoxGeometry(...size, 2, radius);
  }

  function addPart(
    parent: THREE.Group,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    at: [number, number, number],
    rotation?: [number, number, number],
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    if (rotation) mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function makeSculptedEarth(width: number, depth: number): THREE.BufferGeometry {
    // A continuous surface: broad raised planting lanes separated by four
    // gently winding irrigation channels. The variation is deterministic.
    const nx = 48;
    const nz = 40;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const base = new THREE.Color(WORLD_PALETTE.soil);
    const light = new THREE.Color('#ad8158');
    const dark = new THREE.Color(WORLD_PALETTE.furrow);

    for (let iz = 0; iz <= nz; iz++) {
      const v = iz / nz;
      for (let ix = 0; ix <= nx; ix++) {
        const u = ix / nx;
        const wave = v * Math.PI * 8 + 0.28 * Math.sin(u * Math.PI * 2.2);
        const ridge = (0.5 + 0.5 * Math.cos(wave));
        const broadVariation =
          0.004 * Math.sin(u * 17 + v * 9) +
          0.003 * Math.sin(u * 31 - v * 13);
        const channel = Math.pow(1 - ridge, 3.2);
        const edgeFade = Math.min(1, u * 9, (1 - u) * 9, v * 9, (1 - v) * 9);
        const y = 0.145 + edgeFade * (0.018 + 0.048 * ridge + broadVariation - 0.022 * channel);
        positions.push((u - 0.5) * width, y, (v - 0.5) * depth);

        const shade = 0.22 * channel + 0.035 * (0.5 + 0.5 * Math.sin(u * 21 + v * 14));
        const color = base.clone().lerp(light, 0.24 + ridge * 0.25).lerp(dark, shade);
        colors.push(color.r, color.g, color.b);
      }
    }

    for (let z = 0; z < nz; z++) {
      for (let x = 0; x < nx; x++) {
        const a = z * (nx + 1) + x;
        const b = a + nx + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function createPlot(
    position: THREE.Vector3,
    id: number,
    footprint: { width: number; depth: number },
  ): void {
    const width = footprint.width * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
    const depth = footprint.depth * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
    const rail = 0.12;
    const innerW = width - rail * 2 - 0.045;
    const innerD = depth - rail * 2 - 0.045;
    const halfW = width / 2;
    const halfD = depth / 2;

    const group = new THREE.Group();
    group.position.copy(position);
    root.add(group);
    groups.set(id, group);

    // Dark, compact soil body gives the field a real cut edge and ground contact.
    addPart(
      group,
      roundedBox([width - 0.025, 0.16, depth - 0.025], 0.035),
      soilSide,
      [0, 0.015, 0],
    );

    // One sculpted earth sheet replaces the old row-by-row mound construction.
    addPart(group, makeSculptedEarth(innerW, innerD), earth, [0, 0, 0]);

    // Four substantial timber rails, joined around the corners.
    const railY = 0.175;
    const railH = 0.16;
    const railTop = railY + railH / 2;
    const railCapY = railTop + 0.012;
    const railCapH = 0.024;
    const xRailLength = width + 0.015;
    const zRailLength = depth - rail * 2 + 0.02;

    for (const z of [-halfD + rail / 2, halfD - rail / 2]) {
      addPart(group, roundedBox([xRailLength, railH, rail], 0.018), wood, [0, railY, z]);
      addPart(group, roundedBox([xRailLength + 0.012, railCapH, rail + 0.018], 0.012),
        woodTop, [0, railCapY, z]);
    }
    for (const x of [-halfW + rail / 2, halfW - rail / 2]) {
      addPart(group, roundedBox([rail, railH, zRailLength], 0.018), wood, [x, railY, 0]);
      addPart(group, roundedBox([rail + 0.018, railCapH, zRailLength + 0.012], 0.012),
        woodTop, [x, railCapY, 0]);
    }

    // Four shaped corner joints visually lock the frame together.
    for (const x of [-halfW + rail / 2, halfW - rail / 2]) {
      for (const z of [-halfD + rail / 2, halfD - rail / 2]) {
        addPart(group, roundedBox([0.105, 0.19, 0.105], 0.018), woodTop,
          [x, railY + 0.008, z]);
        addPart(group, new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10),
          endGrain, [x, railCapY + 0.014, z]);
      }
    }

    // Merge static meshes by material. Interaction and selection stay separate.
    const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const child of [...group.children]) {
      if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
      child.updateMatrix();
      const geometry = child.geometry.index
        ? child.geometry.toNonIndexed()
        : child.geometry.clone();
      geometry.applyMatrix4(child.matrix);
      const list = batches.get(child.material) ?? [];
      list.push(geometry);
      batches.set(child.material, list);
      group.remove(child);
    }

    for (const [material, geometries] of batches) {
      const merged = mergeGeometries(geometries, false);
      if (!merged) throw new Error('Unable to merge farming plot geometry');
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      geometries.forEach((geometry) => geometry.dispose());
    }

    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(width + 0.08, 0.32, depth + 0.08)),
      new THREE.LineBasicMaterial({
        color: WORLD_PALETTE.selection,
        transparent: true,
        opacity: 0.95,
      }),
    );
    outline.position.y = 0.2;
    outline.visible = false;
    group.add(outline);
    outlines.set(id, outline);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(
        footprint.width * GRID_CONFIG.tileSize,
        0.5,
        footprint.depth * GRID_CONFIG.tileSize,
      ),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hit.position.y = 0.1;
    hit.userData.plotIndex = id;
    group.add(hit);
    hitAreas.push(hit);
  }

  INITIAL_PLOTS.forEach(({ position, id, footprint }) => {
    createPlot(new THREE.Vector3(...position), id, footprint);
  });

  function setSelectedPlot(plotIndex: number | null): void {
    outlines.forEach((outline, id) => {
      outline.visible = id === plotIndex;
    });
  }

  function setPlotGridPosition(plotIndex: number, position: GridPosition): void {
    const group = groups.get(plotIndex);
    const definition = INITIAL_PLOTS.find((plot) => plot.id === plotIndex);
    if (!group || !definition) return;

    group.position.set(
      (position.x + definition.footprint.width / 2 - GRID_CONFIG.originCellX) *
        GRID_CONFIG.tileSize,
      0.08,
      (position.z + definition.footprint.depth / 2 - GRID_CONFIG.originCellZ) *
        GRID_CONFIG.tileSize,
    );
  }

  return { hitAreas, setSelectedPlot, setPlotGridPosition };
}
