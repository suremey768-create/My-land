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
  const root = new THREE.Group();
  scene.add(root);
  const hitAreas: THREE.Mesh[] = [];
  const outlines = new Map<number, THREE.LineSegments>();
  const groups = new Map<number, THREE.Group>();

  const frame = 0.115;
  const wood = new THREE.MeshStandardMaterial({ color: '#b98550', roughness: 0.78 });
  const woodCap = new THREE.MeshStandardMaterial({ color: '#d3a36d', roughness: 0.72 });
  const peg = new THREE.MeshStandardMaterial({ color: '#805638', roughness: 0.9 });
  const grainDark = new THREE.MeshStandardMaterial({ color: '#8b5d39', roughness: 0.92 });
  const grainLight = new THREE.MeshStandardMaterial({ color: '#e0b47b', roughness: 0.82 });
  const soilAccent = new THREE.MeshStandardMaterial({ color: '#795337', roughness: 1 });
  const soilClod = new THREE.MeshStandardMaterial({ color: '#b1875d', roughness: 1 });
  const foundation = new THREE.MeshStandardMaterial({ color: '#624832', roughness: 0.96 });
  const soil = new THREE.MeshStandardMaterial({ color: '#936744', roughness: 1 });
  const bedSoil = new THREE.MeshStandardMaterial({ color: '#a77a50', roughness: 1 });
  const furrow = new THREE.MeshStandardMaterial({ color: '#68482f', roughness: 1 });

  const boxCache = new Map<string, THREE.BufferGeometry>();
  function box(size: [number, number, number]): THREE.BufferGeometry {
    const key = size.join(',');
    let geometry = boxCache.get(key);
    if (!geometry) {
      geometry = new RoundedBoxGeometry(...size, 1, Math.min(0.025, Math.min(...size) * 0.18));
      boxCache.set(key, geometry);
    }
    return geometry;
  }
  function addBox(
    parent: THREE.Group,
    size: [number, number, number],
    at: [number, number, number],
    material: THREE.Material,
  ): void {
    const mesh = new THREE.Mesh(box(size), material);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  }

  // Purpose-shaped crowned soil rows: a smooth cross-section, not sphere-shaped lumps.
  function makeBed(width: number, depth: number): THREE.BufferGeometry {
    const nx = 16, nz = 8;
    const vertices: number[] = [], indices: number[] = [];
    for (let z = 0; z <= nz; z++) {
      const v = z / nz;
      const crown = Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.72);
      for (let x = 0; x <= nx; x++) {
        const u = x / nx;
        vertices.push(
          (u - 0.5) * width,
          0.018 + 0.038 * crown * (0.96 + 0.04 * Math.sin(Math.PI * u)),
          (v - 0.5) * depth,
        );
      }
    }
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const a = z * (nx + 1) + x, b = a + nx + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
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
    const innerW = width - frame * 2 - 0.055;
    const innerD = depth - frame * 2 - 0.055;
    const halfW = width / 2, halfD = depth / 2;
    const group = new THREE.Group();
    group.position.copy(position);
    root.add(group);
    groups.set(id, group);

    // Recessed, dark foundation and a clean soil bed.
    addBox(group, [width - 0.025, 0.19, depth - 0.025], [0, 0, 0], foundation);
    addBox(group, [innerW + 0.035, 0.045, innerD + 0.035], [0, 0.112, 0], soil);

    // Three readable cultivated ridges and two dark irrigation furrows.
    const pitch = innerD / 3;
    for (let row = 0; row < 3; row++) {
      const z = -innerD / 2 + pitch * (row + 0.5);
      const bed = new THREE.Mesh(makeBed(innerW * 0.96, pitch * 0.76), bedSoil);
      bed.position.set(0, 0.137, z);
      bed.castShadow = bed.receiveShadow = true;
      group.add(bed);
      // Fine, shallow cultivation marks follow the contour of each raised bed.
      for (let mark = 0; mark < 4; mark++) {
        const localZ = -pitch * 0.27 + mark * pitch * 0.18;
        const crown = Math.pow(Math.max(0, Math.sin(Math.PI * ((localZ / (pitch * 0.76)) + 0.5))), 0.72);
        const markY = 0.137 + 0.018 + 0.038 * crown + 0.0015;
        addBox(group, [innerW * (0.72 + (mark % 2) * 0.06), 0.0025, 0.006],
          [0, markY, z + localZ], mark % 2 ? soilAccent : soilClod);
      }
      if (row < 2) addBox(group, [innerW * 0.94, 0.009, 0.027], [0, 0.151, z + pitch / 2], furrow);
    }

    // Four substantial boards with a lighter cap. End boards overlap the side-board ends.
    const boardY = 0.155, endZ = halfD - frame / 2, sideX = halfW - frame / 2;
    addBox(group, [width, 0.145, frame], [0, boardY, -endZ], wood);
    addBox(group, [width, 0.145, frame], [0, boardY, endZ], wood);
    addBox(group, [frame, 0.145, depth - frame * 2], [-sideX, boardY, 0], wood);
    addBox(group, [frame, 0.145, depth - frame * 2], [sideX, boardY, 0], wood);

    const capY = boardY + 0.145 / 2 + 0.009, capH = 0.022, capW = frame + 0.018;
    addBox(group, [width + 0.012, capH, capW], [0, capY, -endZ], woodCap);
    addBox(group, [width + 0.012, capH, capW], [0, capY, endZ], woodCap);
    addBox(group, [capW, capH, depth - frame * 2 + 0.012], [-sideX, capY, 0], woodCap);
    addBox(group, [capW, capH, depth - frame * 2 + 0.012], [sideX, capY, 0], woodCap);

    // Subtle carved grain on the exposed outer faces gives the boards a timber identity.
    const faceY = boardY - 0.012;
    for (const z of [-endZ, endZ]) {
      for (const offset of [-0.037, 0.018, 0.045]) {
        addBox(group, [width * (offset === 0.018 ? 0.62 : 0.34), 0.0035, 0.0035],
          [offset * 0.35, faceY + offset * 0.12, z + (z < 0 ? -frame / 2 - 0.002 : frame / 2 + 0.002)],
          offset === 0.018 ? grainLight : grainDark);
      }
    }
    for (const x of [-sideX, sideX]) {
      for (const offset of [-0.035, 0.025]) {
        addBox(group, [0.0035, 0.0035, depth * 0.28],
          [x + (x < 0 ? -frame / 2 - 0.002 : frame / 2 + 0.002), faceY + offset * 0.1, offset], grainDark);
      }
    }

    // Four small corner pegs communicate that the frame is assembled from timber.
    for (const x of [-sideX, sideX]) for (const z of [-endZ, endZ]) {
      addBox(group, [0.027, 0.008, 0.027], [x, capY + capH / 2 + 0.004, z], peg);
      // A tiny recessed-looking dark nail head sits in each corner joint.
      const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.003, 8), grainDark);
      nail.rotation.x = Math.PI / 2;
      nail.position.set(x, boardY + 0.015, z + (z < 0 ? -frame / 2 - 0.004 : frame / 2 + 0.004));
      group.add(nail);
    }

    // A restrained scatter of irregular soil crumbs breaks the overly smooth surface.
    const crumbs: Array<[number, number, number]> = [
      [-0.29, -0.22, 0.018], [0.31, -0.17, 0.014], [-0.12, 0.02, 0.012],
      [0.22, 0.19, 0.019], [-0.34, 0.25, 0.013], [0.04, -0.31, 0.011],
      [0.36, 0.02, 0.012], [-0.02, 0.29, 0.015],
    ];
    crumbs.forEach(([x, z, size], i) => {
      const crumb = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), i % 3 === 0 ? soilAccent : soilClod);
      crumb.position.set(x * innerW, 0.201, z * innerD);
      crumb.scale.set(1.5, 0.45, 0.8);
      crumb.rotation.y = i * 0.73;
      crumb.castShadow = true;
      group.add(crumb);
    });

    // Merge static meshes by material; hit target and selection remain independent.
    const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const child of [...group.children]) {
      if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
      child.updateMatrix();
      const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      geometry.applyMatrix4(child.matrix);
      const list = batches.get(child.material) ?? [];
      list.push(geometry);
      batches.set(child.material, list);
      group.remove(child);
    }
    for (const [material, geometries] of batches) {
      const merged = mergeGeometries(geometries, false);
      if (!merged) throw new Error('Unable to merge plot geometry');
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      geometries.forEach((geometry) => geometry.dispose());
    }

    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(width + 0.08, 0.3, depth + 0.08)),
      new THREE.LineBasicMaterial({ color: WORLD_PALETTE.selection, transparent: true, opacity: 0.95 }),
    );
    outline.position.y = 0.2;
    outline.visible = false;
    group.add(outline);
    outlines.set(id, outline);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(footprint.width * GRID_CONFIG.tileSize, 0.5, footprint.depth * GRID_CONFIG.tileSize),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hit.position.y = 0.1;
    hit.userData.plotIndex = id;
    group.add(hit);
    hitAreas.push(hit);
  }

  INITIAL_PLOTS.forEach(({ position, id, footprint }) =>
    createPlot(new THREE.Vector3(...position), id, footprint));

  function setSelectedPlot(plotIndex: number | null): void {
    outlines.forEach((outline, id) => { outline.visible = id === plotIndex; });
  }
  function setPlotGridPosition(plotIndex: number, position: GridPosition): void {
    const group = groups.get(plotIndex);
    const definition = INITIAL_PLOTS.find((plot) => plot.id === plotIndex);
    if (!group || !definition) return;
    group.position.set(
      (position.x + definition.footprint.width / 2 - GRID_CONFIG.originCellX) * GRID_CONFIG.tileSize,
      0.08,
      (position.z + definition.footprint.depth / 2 - GRID_CONFIG.originCellZ) * GRID_CONFIG.tileSize,
    );
  }
  return { hitAreas, setSelectedPlot, setPlotGridPosition };
}
