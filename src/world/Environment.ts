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
  mine.userData.footprint = [5, 5];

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

  // MODULE 01f — continuous natural rock shell around the masonry.
  // The inner profile stays outside the tunnel; only the outer silhouette varies.
  // The rock shell itself forms the tunnel's inner roof and side walls.
  // Its cavity remains open toward the portal and above the mine floor.

  // Profiles run from the left ground contact, over the arch, to the right.
  // The front face is behind the portal, never across its opening.
  const innerControl: Array<readonly [number, number]> = [
    [-1.02, 0], [-1.02, 1.36], [-0.94, 1.78], [-0.72, 2.12],
    [-0.39, 2.34], [0, 2.41], [0.39, 2.34], [0.72, 2.12],
    [0.94, 1.78], [1.02, 1.36], [1.02, 0],
  ];
  const outerControl: Array<readonly [number, number]> = [
    [-1.86, 0], [-1.78, 0.57], [-1.56, 1.48], [-1.48, 2.06],
    [-0.98, 2.43], [-0.42, 2.66], [0.25, 2.48], [0.96, 2.39],
    [1.39, 1.73], [1.73, 0.94], [1.72, 0],
  ];
  // Interpolate the rock silhouette into a smooth, rounded profile rather than
  // connecting eleven visibly angular control points.
  const smoothProfile = (points: Array<readonly [number, number]>) =>
    new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)))
      .getPoints((points.length - 1) * 4)
      .map((point) => [point.x, point.y] as const);
  const inner = smoothProfile(innerControl);
  const outer = smoothProfile(outerControl);
  const slices = [
    { z: 0.12, height: 0.96, width: 0.98 },
    { z: -0.34, height: 1.02, width: 1.00 },
    { z: -0.92, height: 0.98, width: 0.97 },
    { z: -1.48, height: 1.03, width: 0.95 },
    // Rear mountain mass rounds inward gradually instead of ending as a flat slab.
    { z: -1.88, height: 1.05, width: 1.04 },
    { z: -2.22, height: 1.08, width: 1.10 },
    { z: -2.52, height: 1.02, width: 1.04 },
    { z: -2.76, height: 0.86, width: 0.88 },
    { z: -2.94, height: 0.62, width: 0.66 },
  ];
  // Uneven geological ridges, deliberately different on either side.
  const relief = [
    [0, 0.04, -0.05, 0.06, -0.03, 0.02, -0.05, 0.04, -0.02, 0.05, 0],
    [0, -0.06, 0.09, -0.04, 0.08, -0.03, 0.04, -0.07, 0.08, -0.03, 0],
    [0, 0.08, -0.06, 0.10, -0.07, 0.06, -0.04, 0.09, -0.08, 0.04, 0],
    [0, -0.03, 0.07, -0.08, 0.04, -0.06, 0.10, -0.03, 0.06, -0.07, 0],
    [0, 0.08, -0.06, 0.11, -0.08, 0.05, -0.09, 0.10, -0.05, 0.07, 0],
    [0, -0.07, 0.12, -0.04, 0.10, -0.08, 0.06, -0.11, 0.09, -0.05, 0],
    [0, 0.06, -0.09, 0.07, -0.04, 0.08, -0.06, 0.09, -0.07, 0.04, 0],
    [0, -0.04, 0.07, -0.05, 0.08, -0.06, 0.05, -0.08, 0.06, -0.03, 0],
    [0, 0.03, -0.08, 0.06, -0.04, 0.09, -0.07, 0.05, -0.06, 0.03, 0],
  ].map((row) => {
    const values: number[] = [];
    for (let segment = 0; segment < row.length - 1; segment++) {
      for (let step = 0; step < 4; step++) {
        const t = step / 4;
        values.push(row[segment] * (1 - t) + row[segment + 1] * t);
      }
    }
    values.push(row[row.length - 1]);
    return values;
  });
  const vertices: number[] = [];
  const faces: number[] = [];
  const count = inner.length;
  const outerVertex = (sliceIndex: number, pointIndex: number): readonly [number, number, number] => {
    const slice = slices[sliceIndex];
    const [x, y] = outer[pointIndex];
    const ground = pointIndex === 0 || pointIndex === count - 1;
    const ripple = relief[sliceIndex][pointIndex];
    const shift = ground ? 0 : ripple * 0.8 + (sliceIndex - 2) * 0.025;
    // Small, deterministic geological variation breaks the overly smooth surface
    // without reintroducing large, artificial boulders or sharp spikes.
    const surfaceNoise = (
      0.018 * Math.sin(pointIndex * 1.7 + sliceIndex * 1.13)
      + 0.008 * Math.sin(pointIndex * 4.1 - sliceIndex * 0.8)
    ) * (ground ? 0.25 : 1);
    const rear = sliceIndex === slices.length - 1 ? 0.10 * Math.sin(pointIndex * 1.8) : 0;
    return [
      x * slice.width + shift,
      ground ? -0.035 : y * slice.height + ripple + surfaceNoise * 0.65,
      slice.z + rear + surfaceNoise,
    ];
  };
  for (let s = 0; s < slices.length; s++) {
    const slice = slices[s];
    for (let i = 0; i < count; i++) {
      vertices.push(...outerVertex(s, i));
    }
    for (const [x, y] of inner) vertices.push(x, y, slice.z);
  }
  const idx = (s: number, inside: boolean, i: number) => s * count * 2 + (inside ? count : 0) + i;
  const quad = (a: number, b: number, c: number, d: number) => {
    faces.push(a, b, c, a, c, d);
  };
  for (let s = 0; s < slices.length - 1; s++) {
    for (let i = 0; i < count - 1; i++) {
      quad(idx(s, false, i), idx(s + 1, false, i), idx(s + 1, false, i + 1), idx(s, false, i + 1));
      quad(idx(s, true, i + 1), idx(s + 1, true, i + 1), idx(s + 1, true, i), idx(s, true, i));
    }
    for (const i of [0, count - 1]) {
      quad(idx(s, false, i), idx(s, true, i), idx(s + 1, true, i), idx(s + 1, false, i));
    }
  }
  for (const s of [0, slices.length - 1]) {
    for (let i = 0; i < count - 1; i++) {
      quad(idx(s, false, i), idx(s, false, i + 1), idx(s, true, i + 1), idx(s, true, i));
    }
  }
  const shellGeometry = new THREE.BufferGeometry();
  shellGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shellGeometry.setIndex(faces);
  shellGeometry.computeVertexNormals();
  const shellMaterial = new THREE.MeshStandardMaterial({
    color: '#77766b', roughness: 1, flatShading: false, side: THREE.DoubleSide,
  });

  // A shallow, multi-ring rock face closes the tunnel at its rear. The gradual
  // contraction makes the end read as a rounded rock wall rather than a flat plug.
  const backVertices: number[] = [];
  const backFaces: number[] = [];
  const rim = inner;
  const backCenter = new THREE.Vector2(-0.18, 0.88);
  const backRings = [
    { scale: 1.00, z: -2.94 },
    { scale: 0.76, z: -3.015 },
    { scale: 0.48, z: -3.075 },
    { scale: 0.20, z: -3.115 },
  ];
  const backCount = rim.length;
  for (let ring = 0; ring < backRings.length; ring++) {
    const spec = backRings[ring];
    for (let i = 0; i < backCount; i++) {
      const [x, y] = rim[i];
      const wobble = ring === 0 ? 0 : 0.012 * Math.sin(i * 1.9 + ring * 0.7);
      backVertices.push(
        backCenter.x + (x - backCenter.x) * spec.scale,
        backCenter.y + (y - backCenter.y) * spec.scale + wobble,
        spec.z + (ring === 0 ? 0 : 0.012 * Math.sin(i * 2.1 + ring)),
      );
    }
  }
  for (let ring = 0; ring < backRings.length - 1; ring++) {
    const a = ring * backCount;
    const b = (ring + 1) * backCount;
    for (let i = 0; i < backCount - 1; i++) {
      backFaces.push(a + i, b + i, b + i + 1, a + i, b + i + 1, a + i + 1);
    }
  }
  const backTip = backVertices.length / 3;
  backVertices.push(backCenter.x, backCenter.y, -3.14);
  const lastBackRing = (backRings.length - 1) * backCount;
  for (let i = 0; i < backCount - 1; i++) {
    backFaces.push(lastBackRing + i, backTip, lastBackRing + i + 1);
  }
  const backGeometry = new THREE.BufferGeometry();
  backGeometry.setAttribute('position', new THREE.Float32BufferAttribute(backVertices, 3));
  backGeometry.setIndex(backFaces);
  backGeometry.computeVertexNormals();

  // Rounded rear cap: continue directly from the final outer-shell boundary.
  // Its first ring reuses the exact shell coordinates, eliminating the old seam.
  const rearCapVertices: number[] = [];
  const rearCapFaces: number[] = [];
  const lastSliceIndex = slices.length - 1;
  // Keep the rear mass compact and irregular instead of stretching it into
  // a long, evenly tapered capsule. Unequal horizontal/vertical contraction
  // and a shifted centre break the sausage-like silhouette from rear views.
  const rearRings = [
    { z: -2.94, scaleX: 1.00, scaleY: 1.00 },
    { z: -3.02, scaleX: 0.96, scaleY: 0.92 },
    { z: -3.11, scaleX: 0.83, scaleY: 0.87 },
    { z: -3.19, scaleX: 0.68, scaleY: 0.73 },
    { z: -3.25, scaleX: 0.49, scaleY: 0.56 },
    { z: -3.29, scaleX: 0.27, scaleY: 0.35 },
  ];
  const rearCenterX = -0.16;
  const rearCenterY = 1.08;
  const ringCount = outer.length;
  for (let ring = 0; ring < rearRings.length; ring++) {
    const spec = rearRings[ring];
    for (let i = 0; i < ringCount; i++) {
      const [baseX, baseY, baseZ] = outerVertex(lastSliceIndex, i);
      const t = i / Math.max(1, ringCount - 1);
      const angle = t * Math.PI;
      const irregularity = ring === 0 ? 0 : 0.026 * Math.sin(angle * 2.4 + ring * 0.9)
        + 0.014 * Math.sin(angle * 5.1 - ring * 0.6);
      const ridge = ring === 0 ? 0 : 0.010 * Math.sin(i * 1.7 + ring);
      rearCapVertices.push(
        rearCenterX + (baseX - rearCenterX) * spec.scaleX + irregularity * (t < 0.5 ? 0.65 : 1.0),
        rearCenterY + (baseY - rearCenterY) * spec.scaleY + ridge + irregularity * 0.55,
        baseZ + (spec.z - slices[lastSliceIndex].z) + irregularity * 0.42,
      );
    }
  }
  for (let ring = 0; ring < rearRings.length - 1; ring++) {
    const a = ring * ringCount;
    const b = (ring + 1) * ringCount;
    for (let i = 0; i < ringCount - 1; i++) {
      rearCapFaces.push(a + i, b + i, b + i + 1, a + i, b + i + 1, a + i + 1);
    }
    // Close the lower edge so the rear cap is a continuous rock mass.
    rearCapFaces.push(a + ringCount - 1, b + ringCount - 1, b, a + ringCount - 1, b, a);
  }
  const rearTip = rearCapVertices.length / 3;
  rearCapVertices.push(-0.20, rearCenterY + 0.02, -3.34);
  const lastRing = (rearRings.length - 1) * ringCount;
  for (let i = 0; i < ringCount - 1; i++) {
    rearCapFaces.push(lastRing + i, rearTip, lastRing + i + 1);
  }
  rearCapFaces.push(lastRing + ringCount - 1, rearTip, lastRing);
  const rearCapGeometry = new THREE.BufferGeometry();
  rearCapGeometry.setAttribute('position', new THREE.Float32BufferAttribute(rearCapVertices, 3));
  rearCapGeometry.setIndex(rearCapFaces);
  rearCapGeometry.computeVertexNormals();

  // Weld the outer shell, the tunnel's closed rear face, and the rounded
  // mountain back into one indexed surface. Shared boundary vertices are
  // deduplicated so normals flow across the joins instead of exposing seams.
  const unifiedPositions: number[] = [];
  const unifiedIndices: number[] = [];
  const welded = new Map<string, number>();
  const sourceGeometries = [shellGeometry, backGeometry, rearCapGeometry];

  for (const geometry of sourceGeometries) {
    const position = geometry.getAttribute('position') as THREE.BufferAttribute;
    const remap: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const key = `${Math.round(x * 100000)},${Math.round(y * 100000)},${Math.round(z * 100000)}`;
      let target = welded.get(key);
      if (target === undefined) {
        target = unifiedPositions.length / 3;
        welded.set(key, target);
        unifiedPositions.push(x, y, z);
      }
      remap.push(target);
    }

    const sourceIndex = geometry.index;
    if (sourceIndex) {
      for (let i = 0; i < sourceIndex.count; i++) {
        unifiedIndices.push(remap[sourceIndex.getX(i)]);
      }
    } else {
      for (let i = 0; i < position.count; i++) unifiedIndices.push(remap[i]);
    }
  }

  const unifiedRockGeometry = new THREE.BufferGeometry();
  unifiedRockGeometry.setAttribute('position', new THREE.Float32BufferAttribute(unifiedPositions, 3));
  unifiedRockGeometry.setIndex(unifiedIndices);
  unifiedRockGeometry.computeVertexNormals();

  const unifiedRock = new THREE.Mesh(unifiedRockGeometry, shellMaterial);
  unifiedRock.name = 'mine-rock-mass-unified';
  unifiedRock.userData.module = 'unified-rock-mass';
  unifiedRock.userData.tunnelCavity = true;
  unifiedRock.userData.tunnelBack = true;
  unifiedRock.castShadow = true;
  unifiedRock.receiveShadow = false;
  mine.add(unifiedRock);

  // MODULE 01g — fitted masonry lining for the tunnel interior.
  // The rock shell remains the structural mountain mass; this inset lining
  // restores the visible side walls and arched ceiling without closing the
  // portal or reducing the rail corridor.
  const liningPositions: number[] = [];
  const liningIndices: number[] = [];
  const liningGroups: Array<{ start: number; count: number; materialIndex: number }> = [];
  const liningCenterY = 1.205;
  const liningInset = 0.965;
  // Each small quad is an individual stone face. Narrow gaps reveal the darker
  // rock behind them as mortar joints, avoiding a single smooth concrete tube.
  for (let s = 0; s < slices.length - 1; s++) {
    for (let p = 0; p < inner.length - 1; p++) {
      const start = liningPositions.length / 3;
      const profileGap = 0.045;
      const zGap = 0.014;
      const [ax, ay] = inner[p];
      const [bx, by] = inner[p + 1];
      const insetPoint = (x: number, y: number, z: number, sliceIndex: number): readonly [number, number, number] => {
        const slice = slices[sliceIndex];
        const scaledX = x * slice.width;
        const scaledY = y * slice.height;
        return [
          scaledX * liningInset,
          liningCenterY + (scaledY - liningCenterY) * liningInset,
          z,
        ];
      };
      const a = insetPoint(ax + (bx - ax) * profileGap, ay + (by - ay) * profileGap,
        slices[s].z + zGap, s);
      const b = insetPoint(bx - (bx - ax) * profileGap, by - (by - ay) * profileGap,
        slices[s].z + zGap, s);
      const c = insetPoint(bx - (bx - ax) * profileGap, by - (by - ay) * profileGap,
        slices[s + 1].z - zGap, s + 1);
      const d = insetPoint(ax + (bx - ax) * profileGap, ay + (by - ay) * profileGap,
        slices[s + 1].z - zGap, s + 1);
      liningPositions.push(...a, ...b, ...c, ...d);
      liningIndices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      liningGroups.push({
        start: liningIndices.length - 6,
        count: 6,
        materialIndex: (s + Math.floor(p / 3) + (p % 4 === 0 ? 1 : 0)) % stoneMaterials.length,
      });
    }
  }

  // Continue the same masonry finish across the rear-facing end of the tunnel.
  // This cap sits on the outside face of the closed tunnel back, so a camera
  // orbiting behind the mountain sees stonework rather than the bare rock plug.
  // The fan is split into slightly inset stone faces with narrow mortar gaps.
  const rearLiningCenter: readonly [number, number] = [-0.18, 0.88];
  const rearLiningZ = -3.158;
  for (let p = 0; p < inner.length; p++) {
    const next = (p + 1) % inner.length;
    const a = inner[p];
    const b = inner[next];
    const centerX = (rearLiningCenter[0] + a[0] + b[0]) / 3;
    const centerY = (rearLiningCenter[1] + a[1] + b[1]) / 3;
    const gap = 0.035;
    const start = liningPositions.length / 3;
    const inset = (x: number, y: number): readonly [number, number, number] => [
      centerX + (x - centerX) * (1 - gap),
      centerY + (y - centerY) * (1 - gap),
      rearLiningZ,
    ];
    liningPositions.push(
      ...inset(rearLiningCenter[0], rearLiningCenter[1]),
      ...inset(a[0], a[1]),
      ...inset(b[0], b[1]),
    );
    liningIndices.push(start, start + 1, start + 2);
    liningGroups.push({
      start: liningIndices.length - 3,
      count: 3,
      materialIndex: (p + Math.floor(p / 5)) % stoneMaterials.length,
    });
  }

  const tunnelLiningGeometry = new THREE.BufferGeometry();
  tunnelLiningGeometry.setAttribute('position', new THREE.Float32BufferAttribute(liningPositions, 3));
  tunnelLiningGeometry.setIndex(liningIndices);
  for (const group of liningGroups) {
    tunnelLiningGeometry.addGroup(group.start, group.count, group.materialIndex);
  }
  tunnelLiningGeometry.computeVertexNormals();
  const tunnelLining = new THREE.Mesh(
    tunnelLiningGeometry,
    stoneMaterials.map((material) => {
      const liningMaterial = material.clone();
      liningMaterial.side = THREE.DoubleSide;
      return liningMaterial;
    }),
  );
  tunnelLining.name = 'mine-tunnel-interior-masonry-lining';
  tunnelLining.userData.module = 'tunnel-interior-lining';
  tunnelLining.userData.coveredSurfaces = ['left-wall', 'arched-ceiling', 'right-wall'];
  tunnelLining.castShadow = true;
  tunnelLining.receiveShadow = true;
  mine.add(tunnelLining);

  for (const geometry of sourceGeometries) geometry.dispose();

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
  const floorOutlineCurve = new THREE.CatmullRomCurve3(
    mineFloorOutline.map(([x, z]) => new THREE.Vector3(x, -z, 0)),
    true,
    'centripetal',
  );
  mineFloorShape.setFromPoints(
    floorOutlineCurve.getPoints(80).map((point) => new THREE.Vector2(point.x, point.y)),
  );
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
