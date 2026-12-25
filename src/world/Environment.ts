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


/** Stylized underground iron mine entrance, built as a readable standalone game asset. */
/** Iron mine: geometry translated from the Python GLB generator, Y-up. */
/** Compact, solid-backed underground iron mine with a recessed readable tunnel. */
export function createIronOreMine(): THREE.Group {
  const mine = new THREE.Group();
  mine.name = 'environment-iron-ore-mine';
  mine.userData.environmentAsset = true;
  mine.userData.assetType = 'ironMine';

  const material = (color: string, flat = true) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: flat });
  const rock = material('#77766d');
  const rockLight = material('#918d80');
  const rockDark = material('#55564f');
  const tunnel = material('#252522');
  const timber = material('#765238', false);
  const timberLight = material('#98704b', false);
  const rail = material('#51585b', false);
  const ore = material('#a65b3c');

  // One continuous low mound; its front edge stays behind the tunnel portal.
  const hillGeometry = new THREE.IcosahedronGeometry(1, 2);
  const positions = hillGeometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const n = 1 + 0.055 * Math.sin(x * 8 + z * 4) * Math.cos(y * 7);
    positions.setXYZ(i, x * n, y * (0.94 + 0.04 * Math.sin(x * 5)), z * n);
  }
  positions.needsUpdate = true;
  hillGeometry.computeVertexNormals();
  const hill = new THREE.Mesh(hillGeometry, rock);
  // Keep the rock mass behind the portal so it cannot cover the tunnel opening.
  hill.position.set(0, 0.72, -0.82);
  hill.scale.set(1.98, 0.94, 0.56);
  hill.castShadow = true; hill.receiveShadow = true;
  mine.add(hill);

  // The portal is seated against the mound; the dark rear wall and lining create tunnel depth.
  const makeArch = (halfWidth: number, spring: number, crown: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(-halfWidth, 0);
    shape.lineTo(-halfWidth, spring);
    shape.quadraticCurveTo(-halfWidth, crown, 0, crown);
    shape.quadraticCurveTo(halfWidth, crown, halfWidth, spring);
    shape.lineTo(halfWidth, 0);
    shape.closePath();
    return shape;
  };
  const outer = makeArch(0.94, 1.02, 1.76);
  const inner = makeArch(0.76, 0.91, 1.48);
  const hole = new THREE.Path();
  // Hole winding is opposite to the outer contour, as required by ShapeUtils.
  hole.moveTo(0.76, 0.015); hole.lineTo(0.76, 0.91);
  hole.quadraticCurveTo(0.76, 1.48, 0, 1.48);
  hole.quadraticCurveTo(-0.76, 1.48, -0.76, 0.91);
  hole.lineTo(-0.76, 0.015); hole.closePath();
  outer.holes.push(hole);

  // The dark arch is the tunnel's rear wall. The side lining below creates visible depth.
  const portal = new THREE.Mesh(new THREE.ShapeGeometry(inner, 12), tunnel);
  portal.position.set(0, 0.035, -0.20);
  portal.castShadow = false;
  portal.receiveShadow = true;
  mine.add(portal);

  // Recessed tunnel lining: side walls and ceiling bridge the rear wall to the rock-mounted portal.
  const lining = new THREE.MeshStandardMaterial({ color: '#34332f', roughness: 1, side: THREE.DoubleSide });
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.48), lining);
  leftWall.position.set(-0.77, 0.47, 0.04);
  mine.add(leftWall);
  const rightWall = leftWall.clone();
  rightWall.position.x = 0.77;
  mine.add(rightWall);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 0.48), lining);
  ceiling.position.set(0, 1.43, 0.04);
  mine.add(ceiling);

  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outer, { depth: 0.12, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.025, bevelThickness: 0.025, curveSegments: 12 }),
    rockLight,
  );
  frame.position.set(0, 0.025, -0.27);
  frame.castShadow = true; frame.receiveShadow = true;
  mine.add(frame);

  // Timber supports sit just ahead of the stone portal, without floating away from the rock mass.
  const beam = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true; mine.add(mesh);
    return mesh;
  };
  beam(0.13, 1.24, 0.14, -0.78, 0.64, -0.08, timber);
  beam(0.13, 1.24, 0.14, 0.78, 0.64, -0.08, timber);
  beam(1.72, 0.14, 0.14, 0, 1.29, -0.08, timberLight);

  // Rails leave the tunnel and stop before the cart; sleepers are perpendicular.
  for (const x of [-0.27, 0.27]) beam(0.065, 0.055, 1.62, x, 0.065, 1.43, rail);
  for (let i = 0; i < 6; i++) beam(0.78, 0.065, 0.11, 0, 0.045, 0.78 + i * 0.27, timber);

  // Ore seams are embedded in the shoulders so they read as part of the deposit.
  const addRock = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), m);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(0.12, x * 0.4, -0.1);
    mesh.castShadow = true; mesh.receiveShadow = true; mine.add(mesh);
  };
  addRock(-1.42, 0.47, 0.12, 0.43, 0.32, 0.34, rockLight);
  addRock(1.43, 0.42, 0.08, 0.45, 0.30, 0.38, rockDark);
  addRock(-1.12, 1.02, -0.05, 0.48, 0.22, 0.28, rockLight);
  addRock(1.18, 1.08, -0.10, 0.50, 0.24, 0.30, rockLight);
  addRock(-1.48, 0.66, 0.31, 0.22, 0.12, 0.11, ore);
  addRock(1.48, 0.62, 0.27, 0.24, 0.12, 0.12, ore);

  // The ore cart sits directly on the rails, centered on the track.
  beam(0.68, 0.12, 0.62, 0, 0.27, 1.32, rail);
  beam(0.62, 0.28, 0.56, 0, 0.49, 1.32, timber);
  for (const x of [-0.34, 0.34]) for (const z of [1.02, 1.62]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.085, 10), rail);
    wheel.position.set(x, 0.2075, z);
    wheel.rotation.z = Math.PI / 2;
    wheel.castShadow = true;
    wheel.receiveShadow = true;
    mine.add(wheel);
  }
  for (const [x, z] of [[-0.16,1.19],[0.02,1.31],[0.17,1.43],[0,1.51]]) {
    addRock(x, 0.68, z, 0.15, 0.12, 0.14, ore);
  }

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
