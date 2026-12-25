import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

type TreeKind = 'broadleaf' | 'conifer';

const barkMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.treeBark, roughness: 1 });
const branchMaterial = new THREE.MeshStandardMaterial({ color: '#765238', roughness: 1 });
const leafMaterials = [
  new THREE.MeshStandardMaterial({ color: '#477b43', roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: '#56894a', roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: '#6c9953', roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: '#3c6d3e', roughness: 1 }),
];
const shrubMaterials = [
  new THREE.MeshStandardMaterial({ color: '#568348', roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: '#679451', roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: '#477642', roughness: 1 }),
];
const rockMaterials = [
  new THREE.MeshStandardMaterial({ color: '#77766b', roughness: 1, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: '#918f81', roughness: 1, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: '#69685f', roughness: 1, flatShading: true }),
];

const trunkMaterial = barkMaterial;

function makeMesh(geometry: THREE.BufferGeometry, material: THREE.Material, position: THREE.Vector3): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeCanopyGeometry(seed: number): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 12, 8);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const angle = Math.atan2(z, x);
    const wave = 1 + 0.105 * Math.sin(angle * 3 + seed) + 0.055 * Math.cos(angle * 5 - seed * 0.7)
      + 0.045 * Math.sin(y * 9 + angle * 2 + seed);
    const lower = y < -0.25 ? 1 + (y + 0.25) * 0.13 : 1;
    position.setXYZ(i, x * wave * lower, y * (0.86 + 0.045 * Math.sin(angle * 4 + seed)), z * wave * lower);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function makeRockGeometry(variant: number): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const seed = variant * 1.73 + 0.41;
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const n = 1 + 0.13 * Math.sin(x * 8 + seed) * Math.cos(z * 6 - seed)
      + 0.075 * Math.sin(y * 11 + x * 4 + seed * 2);
    x *= n; z *= n;
    y = y < -0.15 ? -0.42 + (y + 0.15) * 0.22 : y * (0.83 + 0.08 * Math.sin(x * 5 + seed));
    // Flatten the underside and break the otherwise spherical silhouette.
    position.setXYZ(i, x * (1 + 0.08 * Math.sin(z * 7 + seed)), y, z * (0.88 + 0.09 * Math.cos(x * 6 - seed)));
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

const shrubGeometries = [makeCanopyGeometry(1.4), makeCanopyGeometry(3.2), makeCanopyGeometry(4.7)];
const rockGeometries = [makeRockGeometry(0), makeRockGeometry(1), makeRockGeometry(2)];


/**
 * A purpose-designed stylized broadleaf tree.
 * One continuous, asymmetrical crown gives it a readable city-builder silhouette;
 * restrained limbs remain visible beneath the canopy instead of forming spikes.
 */
function createBroadleafTree(): THREE.Group {
  const tree = new THREE.Group();
  tree.name = 'environment-tree-broadleaf';
  tree.userData.environmentAsset = true;
  tree.userData.assetType = 'broadleaf';

  const trunk = makeMesh(
    new THREE.CylinderGeometry(0.105, 0.205, 1.82, 9, 2),
    barkMaterial,
    new THREE.Vector3(-0.025, 0.91, 0.015),
  );
  trunk.rotation.z = 0.035;
  tree.add(trunk);

  const addLimb = (start: THREE.Vector3, end: THREE.Vector3, radius: number) => {
    const direction = new THREE.Vector3().subVectors(end, start);
    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.28, radius, direction.length(), 7, 1),
      branchMaterial,
    );
    limb.position.copy(start).add(end).multiplyScalar(0.5);
    limb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    limb.castShadow = true;
    limb.receiveShadow = true;
    tree.add(limb);
  };

  const limbs = [
    [[-0.02, 0.95, 0.0], [-0.73, 1.72, 0.10], 0.105],
    [[0.00, 1.08, 0.0], [0.76, 1.83, 0.16], 0.10],
    [[-0.02, 1.18, 0.0], [-0.12, 2.02, -0.66], 0.085],
    [[0.00, 1.25, 0.0], [0.16, 2.08, 0.68], 0.08],
    [[-0.01, 1.32, 0.0], [0.08, 2.35, -0.08], 0.075],
  ] as const;
  for (const [a, b, radius] of limbs) {
    addLimb(new THREE.Vector3(...a), new THREE.Vector3(...b), radius);
  }

  // Build the foliage as one closed radial surface, not overlapping spheres.
  const sectors = 28;
  const rings = 9;
  const vertices: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const baseColor = new THREE.Color('#56894a');
  const lightColor = new THREE.Color('#78a957');
  const shadeColor = new THREE.Color('#3f713f');
  const centerX = 0.055;
  const centerZ = -0.035;

  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    // Keep the lower crown open and spreading, then gather it into an uneven
    // high crown. This avoids the narrow-stem / flat-cap mushroom silhouette.
    const profile = t < 0.28
      ? 0.78 + (t / 0.28) * 0.34
      : t < 0.62
        ? 1.12 - ((t - 0.28) / 0.34) * 0.10
        : 1.02 * Math.pow(Math.max(0, (1 - t) / 0.38), 0.78);
    const radiusX = 1.12 * profile * (1 + 0.09 * Math.sin(t * Math.PI * 1.3));
    const radiusZ = 0.98 * profile * (1 - 0.07 * Math.cos(t * Math.PI));
    const y = 1.42 + t * 1.82;
    for (let sector = 0; sector <= sectors; sector++) {
      const angle = (sector / sectors) * Math.PI * 2;
      const broadAsymmetry = 1 + 0.13 * Math.cos(angle - 0.55) - 0.07 * Math.sin(angle * 2 + 0.4);
      const edgeWave =
        1 +
        0.075 * Math.sin(angle * 3 + 0.65) +
        0.045 * Math.cos(angle * 5 - 1.1) +
        0.025 * Math.sin(angle * 7 + 0.3);
      const x = centerX + Math.cos(angle) * radiusX * edgeWave * broadAsymmetry;
      const z = centerZ + Math.sin(angle) * radiusZ * edgeWave * broadAsymmetry;
      const crownLift = 0.13 * Math.sin(angle * 2 + 0.8) * (1 - t) + 0.035 * Math.sin(angle * 3 - 0.6) * t;
      vertices.push(x, y + crownLift, z);

      const variation = 0.5 + 0.24 * Math.sin(angle * 2.2 + t * 3.4) + 0.16 * Math.cos(angle * 4.1 - t * 2.3);
      const color = variation > 0.58 ? baseColor.clone().lerp(lightColor, (variation - 0.58) * 1.5)
        : shadeColor.clone().lerp(baseColor, Math.max(0, variation) * 1.7);
      const topLight = 0.92 + 0.08 * t;
      color.multiplyScalar(topLight);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let ring = 0; ring < rings; ring++) {
    for (let sector = 0; sector < sectors; sector++) {
      const a = ring * (sectors + 1) + sector;
      const b = a + sectors + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const crownGeometry = new THREE.BufferGeometry();
  crownGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  crownGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  crownGeometry.setIndex(indices);
  crownGeometry.computeVertexNormals();
  const crownMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const crown = new THREE.Mesh(crownGeometry, crownMaterial);
  crown.name = 'broadleaf-single-canopy';
  crown.castShadow = true;
  crown.receiveShadow = true;
  tree.add(crown);

  return tree;
}

/** Creates either the authored broadleaf form or the existing conifer form. */
export function createTree(kind: TreeKind = 'broadleaf'): THREE.Group {
  const tree = new THREE.Group();
  tree.name = kind === 'conifer' ? 'environment-tree-conifer' : 'environment-tree-broadleaf';
  tree.userData.environmentAsset = true;
  tree.userData.assetType = kind;

  if (kind === 'broadleaf') {
    return createBroadleafTree();
  }

  const trunk = makeMesh(
    new THREE.CylinderGeometry(0.105, 0.24, 1.85, 9, 3),
    trunkMaterial,
    new THREE.Vector3(0, 0.93, 0),
  );
  trunk.rotation.z = -0.035;
  tree.add(trunk);

  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + 0.3;
    const root = makeMesh(
      new THREE.CylinderGeometry(0.025, 0.13, 0.48, 6),
      barkMaterial,
      new THREE.Vector3(Math.cos(angle) * 0.18, 0.17, Math.sin(angle) * 0.18),
    );
    root.rotation.z = Math.cos(angle) * 0.52;
    root.rotation.x = Math.sin(angle) * 0.52;
    tree.add(root);
  }

  const tiers = [
    { y: 1.12, radius: 0.92, height: 1.22 },
    { y: 1.82, radius: 0.72, height: 1.15 },
    { y: 2.45, radius: 0.49, height: 0.98 },
  ];
  tiers.forEach((tier, i) => {
    const crown = makeMesh(
      new THREE.ConeGeometry(tier.radius, tier.height, 9, 2),
      leafMaterials[(i + 1) % leafMaterials.length],
      new THREE.Vector3(i % 2 ? 0.035 : -0.025, tier.y, 0),
    );
    crown.rotation.y = i * 0.41;
    tree.add(crown);
  });
  return tree;
}

/** Low, spreading shrub with uneven foliage lobes and a visible woody base. */
export function createShrub(): THREE.Group {
  const shrub = new THREE.Group();
  shrub.name = 'environment-shrub';
  shrub.userData.environmentAsset = true;
  shrub.userData.assetType = 'shrub';
  const base = makeMesh(new THREE.CylinderGeometry(0.13, 0.19, 0.28, 7), branchMaterial, new THREE.Vector3(0, 0.14, 0));
  shrub.add(base);
  const specs = [
    { x: -0.35, y: 0.34, z: 0.02, sx: 0.56, sy: 0.38, sz: 0.5, m: 0, g: 0 },
    { x: 0.22, y: 0.39, z: 0.16, sx: 0.58, sy: 0.43, sz: 0.52, m: 1, g: 1 },
    { x: 0.04, y: 0.32, z: -0.34, sx: 0.5, sy: 0.35, sz: 0.48, m: 2, g: 2 },
  ];
  for (const spec of specs) {
    const mesh = makeMesh(shrubGeometries[spec.g], shrubMaterials[spec.m], new THREE.Vector3(spec.x, spec.y, spec.z));
    mesh.scale.set(spec.sx, spec.sy, spec.sz);
    mesh.rotation.y = spec.g * 0.9;
    shrub.add(mesh);
  }
  return shrub;
}

/** Broken, asymmetrical boulders with a flattened ground contact and angular planes. */
export function createRock(variant = 0): THREE.Mesh {
  const index = Math.abs(variant) % rockGeometries.length;
  const rock = makeMesh(rockGeometries[index], rockMaterials[index], new THREE.Vector3(0, 0.31, 0));
  rock.name = 'environment-rock';
  rock.userData.environmentAsset = true;
  rock.userData.assetType = 'rock';
  rock.rotation.set(0.08 + index * 0.025, 0.4 + index * 0.7, -0.06);
  rock.scale.set(0.82 + index * 0.09, 0.58 + (index % 2) * 0.1, 0.94 - index * 0.06);
  return rock;
}

interface PlacedAsset {
  position: readonly [number, number];
  scale: number;
  rotation?: number;
}

/** Adds a restrained first environment set around (not on) the central farming plots. */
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
