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

  const up = new THREE.Vector3(0, 1, 0);
  const addBranch = (start: THREE.Vector3, end: THREE.Vector3, radius: number) => {
    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();
    const branchMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.34, radius, length, 8, 1),
      branchMaterial,
    );
    branchMesh.position.copy(start).add(end).multiplyScalar(0.5);
    branchMesh.quaternion.setFromUnitVectors(up, direction.normalize());
    branchMesh.castShadow = true;
    branchMesh.receiveShadow = true;
    tree.add(branchMesh);

    // A small rounded collar hides hard intersections where limbs meet.
    const collar = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.78, 7, 5),
      barkMaterial,
    );
    collar.position.copy(start);
    collar.scale.set(1, 0.82, 1);
    collar.castShadow = true;
    tree.add(collar);
  };

  // A continuous-looking tapered trunk with a gentle lean and a broader root flare.
  const trunkSegments = [
    { a: new THREE.Vector3(-0.07, 0.04, 0.015), b: new THREE.Vector3(-0.035, 0.86, 0.025), r0: 0.175, r1: 0.12 },
    { a: new THREE.Vector3(-0.035, 0.78, 0.025), b: new THREE.Vector3(0.045, 1.68, 0.015), r0: 0.125, r1: 0.075 },
    { a: new THREE.Vector3(0.045, 1.56, 0.015), b: new THREE.Vector3(0.10, 2.45, -0.025), r0: 0.078, r1: 0.035 },
  ];
  for (const segment of trunkSegments) {
    const direction = new THREE.Vector3().subVectors(segment.b, segment.a);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(segment.r1, segment.r0, direction.length(), 10, 1),
      barkMaterial,
    );
    mesh.position.copy(segment.a).add(segment.b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, direction.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tree.add(mesh);
  }

  const mainBranches = [
    { start: [-0.015, 1.02, 0.015], end: [-1.12, 2.02, 0.24], radius: 0.115 },
    { start: [0.015, 1.15, 0.015], end: [1.18, 2.12, 0.18], radius: 0.11 },
    { start: [0.035, 1.42, 0.005], end: [-0.30, 2.36, -1.02], radius: 0.095 },
    { start: [0.055, 1.48, 0.025], end: [0.36, 2.42, 1.02], radius: 0.09 },
    { start: [0.065, 1.68, 0.0], end: [0.12, 2.88, -0.12], radius: 0.085 },
    { start: [-0.005, 1.30, 0.005], end: [-1.22, 2.32, -0.58], radius: 0.08 },
    { start: [0.025, 1.38, 0.015], end: [1.22, 2.34, -0.50], radius: 0.08 },
  ] as const;

  for (const spec of mainBranches) {
    const start = new THREE.Vector3(...spec.start);
    const end = new THREE.Vector3(...spec.end);
    addBranch(start, end, spec.radius);

    // Two secondary forks extend each main limb and create a natural branching rhythm.
    const direction = end.clone().sub(start);
    const side = new THREE.Vector3(-direction.z, 0.12, direction.x).normalize();
    const forkBase = start.clone().lerp(end, 0.58);
    const forkA = forkBase.clone().add(direction.clone().normalize().multiplyScalar(0.43)).add(side.clone().multiplyScalar(0.34));
    const forkB = forkBase.clone().add(direction.clone().normalize().multiplyScalar(0.35)).add(side.clone().multiplyScalar(-0.31));
    forkA.y += 0.16;
    forkB.y += 0.22;
    addBranch(forkBase, forkA, spec.radius * 0.58);
    addBranch(forkBase, forkB, spec.radius * 0.52);
  }

  // Foliage sprays sit along the limbs as well as at their tips, so branches
  // disappear naturally into the canopy instead of ending as bare sticks.
  const palette = ['#4c7e42', '#5d914b', '#70a354', '#3f713d', '#65964c'].map((value) => new THREE.Color(value));
  const clusters = [
    { center: new THREE.Vector3(-0.83, 1.98, 0.19), spread: 0.47, count: 13, seed: 0.4 },
    { center: new THREE.Vector3(-1.22, 2.15, 0.27), spread: 0.48, count: 14, seed: 1.7 },
    { center: new THREE.Vector3(0.82, 2.03, 0.17), spread: 0.48, count: 13, seed: 2.8 },
    { center: new THREE.Vector3(1.27, 2.25, 0.18), spread: 0.48, count: 14, seed: 3.9 },
    { center: new THREE.Vector3(-0.34, 2.30, -0.86), spread: 0.46, count: 12, seed: 5.1 },
    { center: new THREE.Vector3(-0.28, 2.55, -1.08), spread: 0.42, count: 12, seed: 6.2 },
    { center: new THREE.Vector3(0.39, 2.35, 0.87), spread: 0.47, count: 13, seed: 7.3 },
    { center: new THREE.Vector3(0.39, 2.58, 1.08), spread: 0.42, count: 12, seed: 8.4 },
    { center: new THREE.Vector3(0.12, 2.91, -0.12), spread: 0.48, count: 15, seed: 9.5 },
    { center: new THREE.Vector3(-0.92, 2.35, -0.52), spread: 0.43, count: 12, seed: 10.6 },
    { center: new THREE.Vector3(0.96, 2.40, -0.47), spread: 0.43, count: 12, seed: 11.7 },
    { center: new THREE.Vector3(-0.46, 2.06, -0.28), spread: 0.38, count: 10, seed: 12.8 },
    { center: new THREE.Vector3(0.52, 2.12, 0.40), spread: 0.39, count: 10, seed: 13.9 },
  ];

  const leafPositions: number[] = [];
  const leafColors: number[] = [];
  const leafIndices: number[] = [];
  let vertexOffset = 0;

  for (const cluster of clusters) {
    for (let leafIndex = 0; leafIndex < cluster.count; leafIndex++) {
      const angle = leafIndex * 2.399 + cluster.seed;
      const vertical = 0.18 + 0.66 * ((leafIndex % 5) / 4);
      const direction = new THREE.Vector3(
        Math.cos(angle) * (0.72 + 0.18 * Math.sin(cluster.seed + leafIndex)),
        vertical,
        Math.sin(angle) * (0.72 + 0.18 * Math.cos(cluster.seed - leafIndex)),
      ).normalize();
      const length = cluster.spread * (0.82 + 0.30 * Math.sin(leafIndex * 1.73 + cluster.seed));
      const width = length * (0.30 + 0.045 * (leafIndex % 3));
      const origin = cluster.center.clone().add(new THREE.Vector3(
        Math.cos(angle * 1.7) * cluster.spread * 0.15,
        Math.sin(angle * 2.1) * cluster.spread * 0.13,
        Math.sin(angle * 1.3) * cluster.spread * 0.15,
      ));
      const orientation = new THREE.Quaternion().setFromUnitVectors(up, direction);
      orientation.multiply(new THREE.Quaternion().setFromAxisAngle(direction, angle * 0.37));

      const local = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-width, length * 0.48, 0.025),
        new THREE.Vector3(0, length * 0.53, 0.085),
        new THREE.Vector3(width, length * 0.48, 0.025),
        new THREE.Vector3(0, length, 0.015),
      ];
      for (const point of local) {
        point.applyQuaternion(orientation).add(origin);
        leafPositions.push(point.x, point.y, point.z);
      }

      const shade = palette[(leafIndex + Math.floor(cluster.seed)) % palette.length];
      const highlight = palette[(leafIndex + 2) % palette.length];
      for (let vertex = 0; vertex < 5; vertex++) {
        const color = vertex === 2 || vertex === 4 ? highlight : shade;
        leafColors.push(color.r, color.g, color.b);
      }

      const base = vertexOffset;
      leafIndices.push(
        base, base + 1, base + 2,
        base, base + 2, base + 3,
        base + 1, base + 4, base + 2,
        base + 2, base + 4, base + 3,
      );
      vertexOffset += 5;
    }
  }

  const foliageGeometry = new THREE.BufferGeometry();
  foliageGeometry.setAttribute('position', new THREE.Float32BufferAttribute(leafPositions, 3));
  foliageGeometry.setAttribute('color', new THREE.Float32BufferAttribute(leafColors, 3));
  foliageGeometry.setIndex(leafIndices);
  foliageGeometry.computeVertexNormals();
  const foliage = new THREE.Mesh(
    foliageGeometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
  );
  foliage.name = 'broadleaf-leaf-card-clusters';
  foliage.castShadow = true;
  foliage.receiveShadow = true;
  tree.add(foliage);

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


/**
 * Modular iron mine. The entrance frame is the first independently authored
 * construction stage; arch stones and the surrounding rock mass are added later.
 * Coordinate convention: Y is up, the mine entrance faces +Z, origin is centered.
 */
export function createIronOreMine(): THREE.Group {
  const mine = new THREE.Group();
  mine.name = 'environment-iron-ore-mine';
  mine.userData.environmentAsset = true;
  mine.userData.assetType = 'ironMine';
  mine.userData.footprint = [5, 4];

  const stoneMaterials = [
    new THREE.MeshStandardMaterial({ color: '#77766d', roughness: 0.96, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#898679', roughness: 0.96, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#69685f', roughness: 0.96, flatShading: true }),
  ];
  const timber = new THREE.MeshStandardMaterial({ color: '#765238', roughness: 0.94 });
  const metal = new THREE.MeshStandardMaterial({ color: '#51585b', roughness: 0.72, metalness: 0.28 });
  // Natural iron ore mixes dark iron-rich faces with rusty hematite/limonite tones.
  // The restrained palette avoids the single bright terracotta look of the old material.
  const oreMaterials = [
    new THREE.MeshStandardMaterial({ color: '#493b35', roughness: 0.96, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#654033', roughness: 0.96, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#80503a', roughness: 0.96, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#9a6240', roughness: 0.96, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#59352d', roughness: 0.96, flatShading: true }),
  ];

  const addPart = (
    parent: THREE.Group,
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: readonly [number, number, number],
    rotation: readonly [number, number, number] = [0, 0, 0],
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(position[0], position[1], position[2]);
    mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // MODULE 01 — rebuilt mine entrance.
  // The portal is a clean masonry assembly: two piers and a true segmented
  // annular arch. No mortar overlays or intersecting box blocks are used.
  const entranceFrame = new THREE.Group();
  entranceFrame.name = 'mine-module-01-entrance-frame';
  entranceFrame.userData.module = 'entrance-frame';
  entranceFrame.userData.clearOpening = { width: 1.48, height: 1.36 };
  // Move the portal slightly toward the front edge so the tunnel masonry
  // sits behind it rather than projecting in front of the entrance.
  entranceFrame.position.z = 0.5;
  mine.add(entranceFrame);

  const pierWidth = 0.50;
  const pierDepth = 0.70;
  const pierX = 0.99;
  const pierCourses = [
    { name: 'base', y: 0.34, height: 0.68 },
    { name: 'upper', y: 1.02, height: 0.68 },
  ];
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    for (let i = 0; i < pierCourses.length; i++) {
      const course = pierCourses[i];
      const stone = addPart(
        entranceFrame,
        `portal-${label}-${course.name}`,
        new THREE.BoxGeometry(pierWidth, course.height, pierDepth),
        stoneMaterials[(i + (side < 0 ? 1 : 0)) % stoneMaterials.length],
        [side * pierX, course.y, 0],
        [0, 0, side * (i === 0 ? -0.012 : 0.009)],
      );
      stone.userData.portalPier = label;
    }
  }

  // Nine real voussoirs form a continuous semicircular ring around the opening.
  // Each segment is an extruded annular sector, not a rotated rectangular block.
  const arch = new THREE.Group();
  arch.name = 'mine-module-01b-stone-arch';
  arch.userData.module = 'stone-arch';
  arch.userData.clearOpening = { width: 1.48, height: 1.36 };
  entranceFrame.add(arch);

  const archCenterY = 1.36;
  const innerRadius = 0.74;
  const outerRadius = 1.06;
  const archSegments = 9;
  const archDepth = 0.70;
  for (let i = 0; i < archSegments; i++) {
    const a0 = (i / archSegments) * Math.PI;
    const a1 = ((i + 1) / archSegments) * Math.PI;
    const shape = new THREE.Shape();
    const outerPoints: THREE.Vector2[] = [];
    const innerPoints: THREE.Vector2[] = [];
    const subdivisions = 3;

    for (let step = 0; step <= subdivisions; step++) {
      const angle = a0 + (a1 - a0) * (step / subdivisions);
      outerPoints.push(new THREE.Vector2(
        Math.cos(angle) * outerRadius,
        archCenterY + Math.sin(angle) * outerRadius,
      ));
    }
    for (let step = subdivisions; step >= 0; step--) {
      const angle = a0 + (a1 - a0) * (step / subdivisions);
      innerPoints.push(new THREE.Vector2(
        Math.cos(angle) * innerRadius,
        archCenterY + Math.sin(angle) * innerRadius,
      ));
    }

    shape.moveTo(outerPoints[0].x, outerPoints[0].y);
    for (let p = 1; p < outerPoints.length; p++) shape.lineTo(outerPoints[p].x, outerPoints[p].y);
    for (const point of innerPoints) shape.lineTo(point.x, point.y);
    shape.closePath();

    const voussoir = addPart(
      arch,
      i === Math.floor(archSegments / 2) ? 'portal-arch-keystone' : `portal-arch-stone-${i + 1}`,
      new THREE.ExtrudeGeometry(shape, {
        depth: archDepth,
        bevelEnabled: false,
        curveSegments: 2,
      }),
      stoneMaterials[(i + 1) % stoneMaterials.length],
      [0, 0, -archDepth / 2],
    );
    voussoir.userData.archSegment = i + 1;
  }

  // MODULE 01c — interior tunnel side walls.
  // The inner faces align with the 1.48-unit portal opening; the walls begin
  // slightly behind the portal and continue beyond the end of the visible rails.
  const tunnelWalls = new THREE.Group();
  tunnelWalls.name = 'mine-module-01c-tunnel-side-walls';
  tunnelWalls.userData.module = 'tunnel-side-walls';
  tunnelWalls.userData.clearWidth = 1.48;
  mine.add(tunnelWalls);

  const tunnelWallInnerX = 0.74;
  const tunnelWallThickness = 0.34;
  const tunnelWallCenterX = tunnelWallInnerX + tunnelWallThickness / 2;
  const tunnelWallCourseHeight = 0.68;
  const tunnelWallBlockLength = 0.66;
  // The portal faces +Z, so the tunnel interior must extend toward -Z.
  // Start the first wall block just behind the portal's rear face, then step inward.
  const tunnelWallStartZ = -0.18;
  const tunnelWallBlockCount = 3;
  const tunnelWallStep = -0.60;

  for (const side of [-1, 1]) {
    const sideName = side < 0 ? 'left' : 'right';
    for (let course = 0; course < 2; course++) {
      for (let block = 0; block < tunnelWallBlockCount; block++) {
        const z = tunnelWallStartZ + block * tunnelWallStep + (course % 2) * 0.12;
        const materialIndex = (block + course + (side < 0 ? 1 : 0)) % stoneMaterials.length;
        const wallStone = addPart(
          tunnelWalls,
          `tunnel-wall-${sideName}-course-${course + 1}-block-${block + 1}`,
          new THREE.BoxGeometry(tunnelWallThickness, tunnelWallCourseHeight, tunnelWallBlockLength),
          stoneMaterials[materialIndex],
          [side * tunnelWallCenterX, course * tunnelWallCourseHeight + tunnelWallCourseHeight / 2, z],
          [0, 0, side * (block % 2 === 0 ? 0.008 : -0.008)],
        );
        wallStone.userData.tunnelWall = sideName;
      }
    }
  }

  // MODULE 01d — arched tunnel ceiling.
  // The ceiling follows the portal's inner/outer arch radii and spans only
  // the tunnel interior, from the portal's rear face toward negative Z.
  const tunnelCeiling = new THREE.Group();
  tunnelCeiling.name = 'mine-module-01d-tunnel-ceiling';
  tunnelCeiling.userData.module = 'tunnel-ceiling';
  mine.add(tunnelCeiling);

  const ceilingInnerRadius = 0.74;
  const ceilingOuterRadius = 1.06;
  const ceilingCenterY = 1.36;
  const ceilingDepth = 1.80;
  const ceilingProfile = new THREE.Shape();
  const ceilingOuterPoints: THREE.Vector2[] = [];
  const ceilingInnerPoints: THREE.Vector2[] = [];
  const ceilingSegments = 18;

  for (let i = 0; i <= ceilingSegments; i++) {
    const angle = (i / ceilingSegments) * Math.PI;
    ceilingOuterPoints.push(new THREE.Vector2(
      Math.cos(angle) * ceilingOuterRadius,
      ceilingCenterY + Math.sin(angle) * ceilingOuterRadius,
    ));
  }
  for (let i = ceilingSegments; i >= 0; i--) {
    const angle = (i / ceilingSegments) * Math.PI;
    ceilingInnerPoints.push(new THREE.Vector2(
      Math.cos(angle) * ceilingInnerRadius,
      ceilingCenterY + Math.sin(angle) * ceilingInnerRadius,
    ));
  }

  ceilingProfile.moveTo(ceilingOuterPoints[0].x, ceilingOuterPoints[0].y);
  for (let i = 1; i < ceilingOuterPoints.length; i++) {
    ceilingProfile.lineTo(ceilingOuterPoints[i].x, ceilingOuterPoints[i].y);
  }
  for (const point of ceilingInnerPoints) ceilingProfile.lineTo(point.x, point.y);
  ceilingProfile.closePath();

  const ceilingStone = addPart(
    tunnelCeiling,
    'tunnel-ceiling-arched-stone',
    new THREE.ExtrudeGeometry(ceilingProfile, {
      depth: ceilingDepth,
      bevelEnabled: false,
      curveSegments: 4,
    }),
    stoneMaterials[1],
    [0, 0, 0.15 - ceilingDepth],
  );
  ceilingStone.userData.clearWidth = 1.48;
  ceilingStone.userData.ceilingThickness = ceilingOuterRadius - ceilingInnerRadius;

  // MODULE 01d2 — irregular three-dimensional mountain mass.
  // Build the cover from overlapping, faceted rock volumes instead of an extruded
  // profile. The roof and both shoulders form one visually connected rocky mound;
  // the entrance stays clear and a large rock mass closes the far end of the tunnel.
  const tunnelRockCover = new THREE.Group();
  tunnelRockCover.name = 'mine-module-01d2-rock-cover-mass';
  tunnelRockCover.userData.module = 'tunnel-rock-cover';
  mine.add(tunnelRockCover);

  const rockMassPieces: Array<{
    name: string;
    position: readonly [number, number, number];
    scale: readonly [number, number, number];
    variant: number;
    rotation: readonly [number, number, number];
  }> = [
    // Uneven ridge above the arched ceiling; overlapping pieces hide the masonry roof.
    { name: 'ridge-west-front', position: [-0.42, 2.56, -0.28], scale: [0.92, 0.72, 0.78], variant: 0, rotation: [0.08, 0.18, -0.12] },
    { name: 'ridge-east-front', position: [0.48, 2.62, -0.55], scale: [0.88, 0.82, 0.82], variant: 1, rotation: [-0.08, 0.62, 0.14] },
    { name: 'ridge-west-middle', position: [-0.34, 2.70, -1.02], scale: [0.98, 0.78, 0.86], variant: 2, rotation: [0.12, 0.92, -0.16] },
    { name: 'ridge-east-middle', position: [0.48, 2.56, -1.38], scale: [0.92, 0.72, 0.82], variant: 0, rotation: [-0.12, 0.28, 0.18] },
    { name: 'ridge-high-rear', position: [-0.08, 2.94, -1.72], scale: [0.98, 0.86, 0.76], variant: 1, rotation: [0.06, 1.12, -0.08] },

    // Unequal side shoulders bury the outer faces of the tunnel walls.
    { name: 'west-shoulder-front', position: [-1.12, 1.08, -0.42], scale: [0.66, 1.02, 0.76], variant: 1, rotation: [0.04, 0.32, -0.18] },
    { name: 'west-shoulder-middle', position: [-1.18, 1.22, -1.08], scale: [0.70, 1.12, 0.82], variant: 2, rotation: [-0.10, 0.82, 0.12] },
    { name: 'west-shoulder-rear', position: [-1.02, 1.30, -1.68], scale: [0.72, 1.08, 0.76], variant: 0, rotation: [0.08, 0.48, -0.10] },
    { name: 'east-shoulder-front', position: [1.16, 1.22, -0.48], scale: [0.68, 1.08, 0.72], variant: 0, rotation: [-0.06, 0.74, 0.16] },
    { name: 'east-shoulder-middle', position: [1.12, 1.10, -1.14], scale: [0.72, 0.98, 0.84], variant: 1, rotation: [0.10, 0.24, -0.12] },
    { name: 'east-shoulder-rear', position: [1.24, 1.34, -1.70], scale: [0.66, 1.12, 0.78], variant: 2, rotation: [-0.08, 1.02, 0.10] },

    // Ground-contacting lower rock skirt: these broad, low boulders descend to Y=0
    // and overlap the upper shoulders, closing the visible daylight gaps at ground level.
    { name: 'west-foot-front', position: [-1.40, 0.36, -0.30], scale: [0.62, 0.58, 0.52], variant: 0, rotation: [0.02, 0.28, -0.035] },
    { name: 'west-foot-middle', position: [-1.43, 0.36, -1.02], scale: [0.66, 0.58, 0.56], variant: 1, rotation: [-0.02, 0.72, 0.025] },
    { name: 'west-foot-rear', position: [-1.35, 0.36, -1.76], scale: [0.64, 0.58, 0.52], variant: 2, rotation: [0.025, 0.42, -0.02] },
    { name: 'east-foot-front', position: [1.42, 0.36, -0.34], scale: [0.62, 0.58, 0.50], variant: 2, rotation: [-0.02, 0.54, 0.025] },
    { name: 'east-foot-middle', position: [1.40, 0.36, -1.08], scale: [0.66, 0.58, 0.56], variant: 0, rotation: [0.02, 0.22, -0.025] },
    { name: 'east-foot-rear', position: [1.43, 0.36, -1.78], scale: [0.64, 0.58, 0.52], variant: 1, rotation: [-0.025, 0.88, 0.02] },

    // Continuous rear seal: a full-height irregular boulder closes the tunnel
    // behind the rail terminus. Unlike the flattened cover rocks, this uses an
    // unmodified icosahedron so its lower vertices reach the ground plane.
    { name: 'rear-seal-core', position: [0.02, 1.48, -2.30], scale: [1.58, 1.58, 0.48], variant: 0, rotation: [0.03, 0.36, -0.04] },
    { name: 'rear-seal-left-foot', position: [-0.72, 0.34, -2.18], scale: [0.78, 0.58, 0.42], variant: 2, rotation: [0.02, 0.66, -0.03] },
    { name: 'rear-seal-right-foot', position: [0.76, 0.34, -2.18], scale: [0.78, 0.58, 0.42], variant: 1, rotation: [-0.02, 0.24, 0.03] },

    // Infill rocks sit over the outer tunnel-wall faces, with their inner edges
    // overlapping the wall thickness so masonry cannot peek through the seams.
    { name: 'west-wall-infill-front', position: [-1.08, 0.96, -0.52], scale: [0.82, 0.92, 0.62], variant: 1, rotation: [0.02, 0.38, -0.06] },
    { name: 'west-wall-infill-middle', position: [-1.10, 0.98, -1.20], scale: [0.84, 0.94, 0.66], variant: 0, rotation: [-0.02, 0.76, 0.04] },
    { name: 'east-wall-infill-front', position: [1.10, 0.98, -0.56], scale: [0.84, 0.94, 0.62], variant: 2, rotation: [-0.02, 0.58, 0.05] },
    { name: 'east-wall-infill-middle', position: [1.12, 0.94, -1.24], scale: [0.86, 0.92, 0.66], variant: 1, rotation: [0.02, 0.28, -0.04] },

    // Irregular rear rock face. Its front surface sits just beyond the rail terminus.
    { name: 'rear-core', position: [0.02, 1.48, -2.13], scale: [1.46, 1.52, 0.40], variant: 2, rotation: [0.04, 0.38, -0.06] },
    { name: 'rear-west-buttress', position: [-0.88, 1.72, -2.02], scale: [0.82, 1.18, 0.48], variant: 0, rotation: [0.08, 0.74, -0.16] },
    { name: 'rear-east-buttress', position: [0.94, 1.34, -2.00], scale: [0.76, 1.02, 0.46], variant: 1, rotation: [-0.10, 0.18, 0.12] },
    { name: 'rear-crown', position: [0.12, 2.54, -1.98], scale: [1.04, 0.72, 0.50], variant: 1, rotation: [0.12, 0.94, 0.04] },
  ];

  // A continuous upper rock cap buries the exposed extruded tunnel ceiling.
  // These unflattened faceted volumes overlap each other and the ridge stones;
  // their lower faces sit below the ceiling crown while staying above the portal opening.
  const roofCapGeometry = new THREE.IcosahedronGeometry(1, 1);
  const roofCapPieces: Array<{
    name: string;
    position: readonly [number, number, number];
    scale: readonly [number, number, number];
    rotation: readonly [number, number, number];
    material: number;
  }> = [
    { name: 'roof-cap-core', position: [0.02, 3.18, -0.92], scale: [1.34, 1.48, 1.46], rotation: [0.10, 0.42, -0.06], material: 2 },
    { name: 'roof-cap-front-shoulder', position: [-0.38, 3.02, -0.18], scale: [1.02, 1.22, 0.86], rotation: [0.08, 0.78, -0.14], material: 0 },
    { name: 'roof-cap-rear-shoulder', position: [0.38, 3.10, -1.70], scale: [1.04, 1.30, 0.92], rotation: [-0.08, 0.18, 0.12], material: 1 },
  ];
  for (const piece of roofCapPieces) {
    const cap = new THREE.Mesh(roofCapGeometry, rockMaterials[piece.material]);
    cap.name = `mine-rock-mass-\u0024{piece.name}`;
    cap.position.set(piece.position[0], piece.position[1], piece.position[2]);
    cap.scale.set(piece.scale[0], piece.scale[1], piece.scale[2]);
    cap.rotation.set(piece.rotation[0], piece.rotation[1], piece.rotation[2]);
    cap.castShadow = true;
    cap.receiveShadow = true;
    cap.userData.rockMassPiece = true;
    cap.userData.coversTunnelCeiling = true;
    tunnelRockCover.add(cap);
  }

  const rearSeal = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 1),
    rockMaterials[2],
  );
  rearSeal.name = 'mine-rock-mass-rear-solid-seal';
  rearSeal.position.set(0.02, 1.48, -2.34);
  rearSeal.scale.set(1.48, 1.55, 0.42);
  rearSeal.rotation.set(0.03, 0.36, -0.04);
  rearSeal.castShadow = true;
  rearSeal.receiveShadow = true;
  rearSeal.userData.rockMassPiece = true;
  tunnelRockCover.add(rearSeal);

  for (const piece of rockMassPieces) {
    const rock = addPart(
      tunnelRockCover,
      `mine-rock-mass-${piece.name}`,
      rockGeometries[piece.variant],
      rockMaterials[piece.variant],
      piece.position,
      piece.rotation,
    );
    rock.scale.set(piece.scale[0], piece.scale[1], piece.scale[2]);
    rock.userData.rockMassPiece = true;
  }
  tunnelRockCover.userData.coversTunnelRoof = true;
  tunnelRockCover.userData.coversOuterSideWalls = true;
  tunnelRockCover.userData.closesTunnelRear = true;

  // MODULE 01e — left-side exterior ground and rubble.
  // Keep the full rail corridor and the right-hand ore stockpile zone unobstructed.
  const exterior = new THREE.Group();
  exterior.name = 'mine-module-01e-exterior-ground';
  exterior.userData.module = 'exterior-ground';
  mine.add(exterior);

  const earthMaterial = new THREE.MeshStandardMaterial({
    color: '#75664f',
    roughness: 1,
    flatShading: true,
  });

  // A continuous dirt floor runs from the exterior approach beneath the rails
  // and sleepers, then continues through the full interior length of the tunnel.
  // Its surface stays below the sleepers so the wooden ties and both rails remain visible.
  const mineFloorShape = new THREE.Shape();
  const mineFloorOutline: Array<readonly [number, number]> = [
    [-1.58, -1.92], [-1.18, -1.98], [-0.62, -1.94], [0.08, -1.96],
    [0.82, -1.90], [1.48, -1.82], [1.66, -1.48], [1.62, -0.82],
    [1.58, -0.12], [1.64, 0.62], [1.56, 1.34], [1.28, 1.82],
    [0.62, 1.92], [-0.12, 1.94], [-0.82, 1.88], [-1.48, 1.78],
    [-1.68, 1.34], [-1.62, 0.72], [-1.68, 0.02], [-1.62, -0.72],
  ];
  mineFloorShape.moveTo(mineFloorOutline[0][0], -mineFloorOutline[0][1]);
  for (let i = 1; i < mineFloorOutline.length; i++) {
    mineFloorShape.lineTo(mineFloorOutline[i][0], -mineFloorOutline[i][1]);
  }
  mineFloorShape.closePath();

  const mineFloor = new THREE.Mesh(
    new THREE.ShapeGeometry(mineFloorShape),
    earthMaterial,
  );
  mineFloor.name = 'mine-exterior-to-tunnel-dirt-floor';
  mineFloor.rotation.x = -Math.PI / 2;
  mineFloor.position.y = 0.008;
  mineFloor.receiveShadow = true;
  mineFloor.castShadow = false;
  exterior.add(mineFloor);

  // Left shoulder stones only; the portal opening and central approach stay clear.
  const exteriorRubble: Array<{
    name: string;
    position: readonly [number, number, number];
    scale: readonly [number, number, number];
    variant: number;
    rotation: number;
  }> = [
    { name: 'left-shoulder-large', position: [-1.52, 0.17, 0.78], scale: [0.34, 0.24, 0.29], variant: 0, rotation: 0.35 },
    { name: 'left-shoulder-small', position: [-1.72, 0.10, 1.18], scale: [0.20, 0.14, 0.18], variant: 2, rotation: 0.9 },
    { name: 'left-approach-stone', position: [-1.12, 0.075, 1.48], scale: [0.15, 0.09, 0.12], variant: 1, rotation: 0.2 },
  ];
  for (const spec of exteriorRubble) {
    const stone = addPart(
      exterior,
      `mine-exterior-${spec.name}`,
      rockGeometries[spec.variant],
      rockMaterials[spec.variant],
      spec.position,
      [0, spec.rotation, 0],
    );
    stone.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
  }

  // MODULE 02 — rails and ore cart remain separate from the entrance structure.
  const equipment = new THREE.Group();
  equipment.name = 'mine-module-equipment';
  equipment.userData.module = 'equipment';
  // The portal is at Z=+0.5 and the tunnel extends toward -Z.
  // Shift the complete rail-and-cart assembly inward so the cart sits inside
  // the tunnel and the rails run from the portal threshold toward its back.
  equipment.position.z = -1.63;
  mine.add(equipment);

  const beam = (name: string, width: number, height: number, depth: number,
    x: number, y: number, z: number, material: THREE.Material) =>
    addPart(equipment, name, new THREE.BoxGeometry(width, height, depth), material, [x, y, z]);

  // Extend the fixed track almost to both Z edges of the 5x4 mine footprint.
  // Equipment is offset by -1.63, so these local coordinates map to
  // model-space Z = -1.90 ... +1.90 without crossing the footprint boundary.
  const railStartZ = -0.27;
  const railEndZ = 3.53;
  const railLength = railEndZ - railStartZ;
  const railCenterZ = (railStartZ + railEndZ) / 2;
  for (const x of [-0.27, 0.27]) {
    beam('rail', 0.065, 0.055, railLength, x, 0.065, railCenterZ, metal);
  }
  // More sleepers keep the longer track evenly supported.
  const sleeperCount = 17;
  for (let i = 0; i < sleeperCount; i++) {
    const z = railStartZ + 0.08 + i * ((railLength - 0.16) / (sleeperCount - 1));
    beam(`sleeper-${i + 1}`, 0.78, 0.065, 0.11, 0, 0.045, z, timber);
  }

  // The cart is a separate moving child; the rails and sleepers remain fixed.
  const cart = new THREE.Group();
  cart.name = 'ore-cart-root';
  cart.userData.module = 'ore-cart';
  equipment.add(cart);

  const cartBeam = (name: string, width: number, height: number, depth: number,
    x: number, y: number, z: number, material: THREE.Material) =>
    addPart(cart, name, new THREE.BoxGeometry(width, height, depth), material, [x, y, z]);

  // A recognisable open-top mine cart: narrow floor, outward-sloped timber sides,
  // reinforced rim and four exposed wheels. All parts stay inside the 5x4 footprint.
  cartBeam('ore-cart-underframe', 0.68, 0.12, 0.62, 0, 0.27, 0.88, metal);
  cartBeam('ore-cart-floor', 0.56, 0.075, 0.58, 0, 0.355, 0.88, timber);

  // Long side panels flare outward toward the rim.
  for (const side of [-1, 1]) {
    addPart(cart, `ore-cart-side-${side < 0 ? 'left' : 'right'}`,
      new THREE.BoxGeometry(0.065, 0.34, 0.66), timber,
      [side * 0.315, 0.535, 0.88], [0, 0, -side * 0.32]);
  }

  // Front and rear panels close the hopper without covering its open top.
  for (const side of [-1, 1]) {
    addPart(cart, `ore-cart-end-${side < 0 ? 'rear' : 'front'}`,
      new THREE.BoxGeometry(0.61, 0.34, 0.065), timber,
      [0, 0.535, 0.88 + side * 0.285], [side * 0.32, 0, 0]);
  }

  // Four slim metal rim bars and corner braces make the tub read as a built object.
  cartBeam('ore-cart-rim-left', 0.055, 0.055, 0.72, -0.405, 0.705, 0.88, metal);
  cartBeam('ore-cart-rim-right', 0.055, 0.055, 0.72, 0.405, 0.705, 0.88, metal);
  cartBeam('ore-cart-rim-front', 0.82, 0.055, 0.055, 0, 0.705, 1.245, metal);
  cartBeam('ore-cart-rim-rear', 0.82, 0.055, 0.055, 0, 0.705, 0.515, metal);

  // Wheel treads sit directly over the two rails (rail centers: X = +/-0.27).
  // The wheel bottom is aligned with the rail top: 0.2225 - 0.13 = 0.0925.
  const wheelCenterY = 0.2225;
  for (const z of [0.58, 1.18]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.60, 8), metal);
    axle.name = 'ore-cart-axle';
    axle.position.set(0, wheelCenterY, z);
    axle.rotation.z = Math.PI / 2;
    axle.castShadow = true;
    axle.receiveShadow = true;
    cart.add(axle);
  }

  for (const x of [-0.27, 0.27]) {
    for (const z of [0.58, 1.18]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.10, 12), metal);
      wheel.name = 'ore-cart-wheel';
      wheel.position.set(x, wheelCenterY, z);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      wheel.receiveShadow = true;
      cart.add(wheel);
    }
  }

  // A few angular iron-ore chunks sit visibly inside the hopper, not beside it.
  const oreCartRockPositions: Array<readonly [number, number, number]> = [
    [-0.16, 0.70, 0.82], [0.02, 0.77, 0.83], [0.17, 0.70, 0.96], [-0.02, 0.82, 1.00],
    [0.12, 0.72, 0.76], [-0.10, 0.75, 1.04],
  ];
  oreCartRockPositions.forEach(([x, y, z], i) => {
    const rock = addPart(cart, `ore-cart-rock-${i + 1}`,
      new THREE.DodecahedronGeometry(1, 0), oreMaterials[i % oreMaterials.length], [x, y, z]);
    rock.scale.set(0.13 + (i % 2) * 0.025, 0.10 + (i % 3) * 0.012, 0.13);
    rock.rotation.set(i * 0.31, i * 0.73, i * 0.19);
  });

  // MODULE 03 — ore stockpile beside the entrance.
  // It remains hidden until the cart reaches the entrance and unloads.
  // The pile sits to the right of the track, clear of the portal opening,
  // and stays within the mine's 5x4 model footprint.
  const stockpile = new THREE.Group();
  stockpile.name = 'ore-stockpile-root';
  stockpile.userData.module = 'ore-stockpile';
  stockpile.position.set(2.20, 0, 1.22);
  stockpile.visible = false;
  mine.add(stockpile);

  const stockpileRockPositions: Array<readonly [number, number, number]> = [
    [-0.16, 0.12, 0.02], [0.02, 0.15, -0.08], [0.17, 0.11, 0.06],
    [-0.07, 0.25, 0.10], [0.11, 0.23, -0.13], [0.01, 0.34, 0.00],
    [-0.22, 0.10, -0.15], [0.22, 0.10, -0.10],
  ];
  stockpileRockPositions.forEach(([x, y, z], i) => {
    const rock = addPart(
      stockpile,
      `ore-stockpile-rock-${i + 1}`,
      new THREE.DodecahedronGeometry(1, 0),
      oreMaterials[(i * 2 + 1) % oreMaterials.length],
      [x, y, z],
    );
    const size = [0.18, 0.15, 0.17, 0.14, 0.16, 0.13, 0.12, 0.13][i];
    rock.scale.set(size * 1.15, size * 0.78, size);
    rock.rotation.set(i * 0.37, i * 0.81, i * 0.23);
  });

  return mine;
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
    tree.scale.setScalar(spec.scale * 0.82);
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
    shrub.scale.setScalar(spec.scale * 0.82);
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
    rock.scale.multiplyScalar(spec.scale * (spec.size === 'large' ? 1 : 0.72) * 0.82);
    rock.rotation.y = spec.rotation ?? 0;
    scene.add(rock);
  }
}
