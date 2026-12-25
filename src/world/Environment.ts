import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

type TreeKind = 'broadleaf' | 'conifer';

const barkMaterial = new THREE.MeshStandardMaterial({
  color: WORLD_PALETTE.treeBark,
  roughness: 1,
});
const branchMaterial = new THREE.MeshStandardMaterial({
  color: '#896344',
  roughness: 1,
});
const leafMaterials = [
  new THREE.MeshStandardMaterial({ color: '#477e4c', roughness: 1, flatShading: false }),
  new THREE.MeshStandardMaterial({ color: '#568d50', roughness: 1, flatShading: false }),
  new THREE.MeshStandardMaterial({ color: '#6b9b58', roughness: 1, flatShading: false }),
  new THREE.MeshStandardMaterial({ color: '#3e7045', roughness: 1, flatShading: false }),
];
const shrubMaterials = [
  new THREE.MeshStandardMaterial({ color: '#56874a', roughness: 1, flatShading: false }),
  new THREE.MeshStandardMaterial({ color: '#679653', roughness: 1, flatShading: false }),
  new THREE.MeshStandardMaterial({ color: '#477a43', roughness: 1, flatShading: false }),
];
const rockMaterials = [
  new THREE.MeshStandardMaterial({ color: '#858477', roughness: 1, flatShading: false }),
  new THREE.MeshStandardMaterial({ color: '#9b998a', roughness: 1, flatShading: false }),
  new THREE.MeshStandardMaterial({ color: '#706f66', roughness: 1, flatShading: false }),
];

const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.24, 1.55, 10);
const branchGeometry = new THREE.CylinderGeometry(0.055, 0.095, 0.78, 8);
const crownGeometry = new THREE.IcosahedronGeometry(0.82, 2);
const shrubGeometry = new THREE.IcosahedronGeometry(0.56, 2);
const rockGeometries = [
  new THREE.DodecahedronGeometry(0.7, 1),
  new THREE.IcosahedronGeometry(0.68, 1),
  new THREE.OctahedronGeometry(0.72, 1),
];
const pineGeometry = new THREE.ConeGeometry(0.78, 1.45, 10);

function makeMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: THREE.Vector3,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Reusable stylized tree factory. The crown is built from overlapping irregular masses, not a single sphere. */
export function createTree(kind: TreeKind = 'broadleaf'): THREE.Group {
  const tree = new THREE.Group();
  tree.name = kind === 'conifer' ? 'environment-tree-conifer' : 'environment-tree-broadleaf';
  tree.userData.environmentAsset = true;
  tree.userData.assetType = kind;

  const trunk = makeMesh(trunkGeometry, barkMaterial, new THREE.Vector3(0, 0.78, 0));
  tree.add(trunk);

  if (kind === 'conifer') {
    const tiers = [
      { y: 1.35, scale: 1.05 },
      { y: 2.05, scale: 0.82 },
      { y: 2.62, scale: 0.59 },
    ];
    for (const tier of tiers) {
      const crown = makeMesh(pineGeometry, leafMaterials[1], new THREE.Vector3(0, tier.y, 0));
      crown.scale.set(tier.scale, 1, tier.scale);
      tree.add(crown);
    }
  } else {
    const branchSpecs = [
      { position: new THREE.Vector3(-0.25, 1.2, 0), rotation: new THREE.Euler(0, 0, -0.62) },
      { position: new THREE.Vector3(0.23, 1.24, 0.04), rotation: new THREE.Euler(0, 0, 0.58) },
      { position: new THREE.Vector3(0.02, 1.25, -0.24), rotation: new THREE.Euler(0.58, 0, 0) },
    ];
    for (const spec of branchSpecs) {
      const branch = makeMesh(branchGeometry, branchMaterial, spec.position);
      branch.rotation.copy(spec.rotation);
      tree.add(branch);
    }

    const crownSpecs = [
      { x: 0, y: 2.05, z: 0, sx: 1.12, sy: 0.92, sz: 1.02, material: 0 },
      { x: -0.52, y: 1.88, z: 0.12, sx: 0.78, sy: 0.78, sz: 0.82, material: 1 },
      { x: 0.48, y: 1.98, z: -0.12, sx: 0.82, sy: 0.84, sz: 0.78, material: 2 },
      { x: 0.08, y: 2.48, z: 0.12, sx: 0.76, sy: 0.78, sz: 0.78, material: 1 },
    ];
    for (const spec of crownSpecs) {
      const crown = makeMesh(
        crownGeometry,
        leafMaterials[spec.material],
        new THREE.Vector3(spec.x, spec.y, spec.z),
      );
      crown.scale.set(spec.sx, spec.sy, spec.sz);
      tree.add(crown);
    }
  }

  return tree;
}

/** Reusable low shrub made from a compact cluster of faceted leaf masses. */
export function createShrub(): THREE.Group {
  const shrub = new THREE.Group();
  shrub.name = 'environment-shrub';
  shrub.userData.environmentAsset = true;
  shrub.userData.assetType = 'shrub';
  const clumps = [
    { x: 0, y: 0.38, z: 0, s: 1.0, material: 0 },
    { x: -0.34, y: 0.3, z: 0.08, s: 0.72, material: 1 },
    { x: 0.3, y: 0.31, z: -0.1, s: 0.76, material: 2 },
  ];
  for (const clump of clumps) {
    const mesh = makeMesh(
      shrubGeometry,
      shrubMaterials[clump.material],
      new THREE.Vector3(clump.x, clump.y, clump.z),
    );
    mesh.scale.set(clump.s, clump.s * 0.78, clump.s);
    shrub.add(mesh);
  }
  return shrub;
}

/** Reusable irregular rock; scale and rotation create distinct large and small silhouettes. */
export function createRock(variant = 0): THREE.Mesh {
  const index = Math.abs(variant) % rockGeometries.length;
  const rock = makeMesh(rockGeometries[index], rockMaterials[index], new THREE.Vector3(0, 0.34, 0));
  rock.name = 'environment-rock';
  rock.userData.environmentAsset = true;
  rock.userData.assetType = 'rock';
  rock.rotation.set(0.12, 0.4, -0.08);
  rock.scale.set(1.0, 0.72, 0.86);
  return rock;
}

interface PlacedAsset {
  position: readonly [number, number];
  scale: number;
  rotation?: number;
}

/**
 * Adds a restrained first environment set around (not on) the central farming plots.
 * All objects are procedural, reusable Three.js geometry with shared materials.
 */
export function addDecorativeVegetation(scene: THREE.Scene): void {
  const trees: Array<PlacedAsset & { kind: TreeKind }> = [
    { position: [-7.3, -4.7], scale: 1.02, rotation: 0.2, kind: 'broadleaf' },
    { position: [-7.4, 4.5], scale: 0.9, rotation: 0.7, kind: 'conifer' },
    { position: [7.2, -4.6], scale: 1.08, rotation: 1.1, kind: 'broadleaf' },
    { position: [7.6, 4.7], scale: 0.96, rotation: 0.4, kind: 'conifer' },
    { position: [-3.9, -7.2], scale: 0.88, rotation: 0.9, kind: 'broadleaf' },
    { position: [4.1, 7.3], scale: 1.0, rotation: 0.1, kind: 'broadleaf' },
  ];

  for (const spec of trees) {
    const tree = createTree(spec.kind);
    tree.position.set(spec.position[0], 0, spec.position[1]);
    tree.scale.setScalar(spec.scale);
    tree.rotation.y = spec.rotation ?? 0;
    scene.add(tree);
  }

  const shrubs: PlacedAsset[] = [
    { position: [-5.9, -4.8], scale: 0.95, rotation: 0.2 },
    { position: [-5.5, -5.6], scale: 0.72, rotation: 1.1 },
    { position: [-8.4, 1.5], scale: 0.9, rotation: 0.6 },
    { position: [5.9, -5.7], scale: 0.82, rotation: 0.4 },
    { position: [8.4, 1.9], scale: 0.98, rotation: 0.9 },
    { position: [5.9, 5.8], scale: 0.78, rotation: 0.2 },
    { position: [-2.8, 7.5], scale: 0.88, rotation: 0.8 },
    { position: [2.4, -7.6], scale: 0.82, rotation: 0.5 },
  ];

  for (const spec of shrubs) {
    const shrub = createShrub();
    shrub.position.set(spec.position[0], 0, spec.position[1]);
    shrub.scale.setScalar(spec.scale);
    shrub.rotation.y = spec.rotation ?? 0;
    scene.add(shrub);
  }

  const rocks: Array<PlacedAsset & { size: 'large' | 'small'; variant: number }> = [
    { position: [-8.5, -5.4], scale: 1.15, rotation: 0.4, size: 'large', variant: 0 },
    { position: [-6.1, 5.9], scale: 0.58, rotation: 1.0, size: 'small', variant: 1 },
    { position: [8.4, -5.5], scale: 0.95, rotation: 0.7, size: 'large', variant: 2 },
    { position: [6.0, 6.1], scale: 0.54, rotation: 0.2, size: 'small', variant: 0 },
    { position: [-4.7, -7.6], scale: 0.68, rotation: 0.8, size: 'small', variant: 2 },
    { position: [5.3, 7.7], scale: 0.72, rotation: 0.5, size: 'small', variant: 1 },
    { position: [-9.0, -1.7], scale: 0.78, rotation: 0.3, size: 'large', variant: 1 },
    { position: [9.0, 3.8], scale: 0.62, rotation: 1.2, size: 'small', variant: 2 },
    { position: [0.8, -8.0], scale: 0.9, rotation: 0.6, size: 'large', variant: 0 },
  ];

  for (const spec of rocks) {
    const rock = createRock(spec.variant);
    rock.position.set(spec.position[0], 0, spec.position[1]);
    rock.scale.multiplyScalar(spec.scale * (spec.size === 'large' ? 1 : 0.72));
    rock.rotation.y = spec.rotation ?? 0;
    scene.add(rock);
  }
}
