import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';

/**
 * A self-contained natural environment around the player's rectangular land.
 * Static scenery is batched with InstancedMesh to keep draw calls reasonable.
 */

type Random = () => number;

function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createGrassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context unavailable for grass texture');

  const random = seededRandom(74191);
  const gradient = context.createLinearGradient(0, 0, 512, 512);
  gradient.addColorStop(0, '#789a62');
  gradient.addColorStop(0.48, '#86a66d');
  gradient.addColorStop(1, '#6e915c');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2600; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const radius = 2 + random() * 13;
    context.beginPath();
    context.ellipse(x, y, radius * 1.6, radius, random() * Math.PI, 0, Math.PI * 2);
    context.fillStyle = random() > 0.52
      ? 'rgba(42, 78, 43, 0.055)'
      : 'rgba(220, 210, 151, 0.07)';
    context.fill();
  }

  for (let i = 0; i < 12000; i++) {
    context.fillStyle = random() > 0.5
      ? 'rgba(34, 67, 35, 0.12)'
      : 'rgba(241, 231, 183, 0.13)';
    context.fillRect(random() * 512, random() * 512, 0.7 + random() * 1.3, 0.7 + random() * 1.3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 9);
  texture.anisotropy = 4;
  return texture;
}

function addRibbon(
  parent: THREE.Object3D,
  curve: THREE.CatmullRomCurve3,
  halfWidth: number,
  y: number,
  material: THREE.Material,
  segments = 100,
): THREE.Mesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const points = curve.getPoints(segments);

  points.forEach((point, index) => {
    const tangent = curve.getTangent(index / segments).normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const left = point.clone().addScaledVector(side, halfWidth);
    const right = point.clone().addScaledVector(side, -halfWidth);
    positions.push(left.x, y, left.z, right.x, y, right.z);
    if (index < segments) {
      const a = index * 2;
      // Winding order faces upward so the water and sand ribbons render from above.
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addTreeForest(parent: THREE.Object3D, bounds: {
  centerX: number; centerZ: number; width: number; depth: number;
}): void {
  const random = seededRandom(90210);
  const trunkGeometry = new THREE.CylinderGeometry(0.11, 0.17, 1.35, 7);
  const crownGeometry = new THREE.IcosahedronGeometry(1, 2);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#705039', roughness: 1 });
  const crownMaterials = [
    new THREE.MeshStandardMaterial({ color: '#416b3d', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#527b43', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#66884b', roughness: 1 }),
  ];

  const trunkMatrices: THREE.Matrix4[] = [];
  const crownMatrices: THREE.Matrix4[][] = crownMaterials.map(() => []);
  const dummy = new THREE.Object3D();
  const { centerX, centerZ, width, depth } = bounds;
  const halfW = width / 2;
  const halfD = depth / 2;

  // Tree groups form a natural frame around the parcel, leaving the playable land clear.
  for (let i = 0; i < 190; i++) {
    const side = i % 4;
    let x = centerX;
    let z = centerZ;
    if (side === 0) {
      x = centerX - halfW - 3.5 - random() * 15;
      z = centerZ - halfD - 7 + random() * (depth + 14);
    } else if (side === 1) {
      x = centerX + halfW + 3.5 + random() * 15;
      z = centerZ - halfD - 7 + random() * (depth + 14);
    } else if (side === 2) {
      x = centerX - halfW - 8 + random() * (width + 16);
      z = centerZ - halfD - 4 - random() * 14;
    } else {
      x = centerX - halfW - 8 + random() * (width + 16);
      z = centerZ + halfD + 4 + random() * 14;
    }

    const scale = 0.72 + random() * 0.85;
    const height = 2.6 * scale;
    dummy.position.set(x, height * 0.48 - 0.12, z);
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunkMatrices.push(dummy.matrix.clone());

    const materialIndex = Math.floor(random() * crownMaterials.length);
    dummy.position.set(x, height * 0.92, z);
    dummy.rotation.set(random() * 0.18, random() * Math.PI * 2, random() * 0.18);
    dummy.scale.set(0.9 * scale, 1.05 * scale, 0.9 * scale);
    dummy.updateMatrix();
    crownMatrices[materialIndex].push(dummy.matrix.clone());
  }

  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, trunkMatrices.length);
  trunkMatrices.forEach((matrix, index) => trunks.setMatrixAt(index, matrix));
  trunks.instanceMatrix.needsUpdate = true;
  trunks.castShadow = true;
  trunks.receiveShadow = true;
  parent.add(trunks);

  crownMatrices.forEach((matrices, index) => {
    const crowns = new THREE.InstancedMesh(crownGeometry, crownMaterials[index], matrices.length);
    matrices.forEach((matrix, instanceIndex) => crowns.setMatrixAt(instanceIndex, matrix));
    crowns.instanceMatrix.needsUpdate = true;
    crowns.castShadow = true;
    crowns.receiveShadow = true;
    parent.add(crowns);
  });
}

function addHills(parent: THREE.Object3D, centerX: number, centerZ: number): void {
  const random = seededRandom(3381);
  const hillGeometry = new THREE.SphereGeometry(1, 18, 12);
  const hillMaterials = [
    new THREE.MeshStandardMaterial({ color: '#78945e', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#879e68', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#6d8958', roughness: 1 }),
  ];

  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2 + (random() - 0.5) * 0.3;
    const distance = 15 + random() * 10;
    const hill = new THREE.Mesh(hillGeometry, hillMaterials[i % hillMaterials.length]);
    hill.position.set(
      centerX + Math.cos(angle) * distance,
      -0.18 + random() * 0.12,
      centerZ + Math.sin(angle) * distance,
    );
    hill.scale.set(3.2 + random() * 4.8, 0.9 + random() * 1.5, 2.8 + random() * 4.5);
    hill.rotation.y = random() * Math.PI;
    hill.receiveShadow = true;
    parent.add(hill);
  }
}

function addMountains(parent: THREE.Object3D, centerX: number, centerZ: number): void {
  const random = seededRandom(55129);
  const mountainGeometry = new THREE.IcosahedronGeometry(1, 2);
  const positions = mountainGeometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const variation = 0.88 + random() * 0.24;
    positions.setXYZ(i,
      positions.getX(i) * variation,
      positions.getY(i) * variation,
      positions.getZ(i) * variation,
    );
  }
  mountainGeometry.computeVertexNormals();

  const mountainMaterials = [
    new THREE.MeshStandardMaterial({ color: '#667b70', roughness: 1, flatShading: false }),
    new THREE.MeshStandardMaterial({ color: '#75877a', roughness: 1, flatShading: false }),
    new THREE.MeshStandardMaterial({ color: '#596f67', roughness: 1, flatShading: false }),
  ];

  for (let i = 0; i < 11; i++) {
    const x = centerX - 43 + i * 8.6 + (random() - 0.5) * 4;
    const z = centerZ - 42 - random() * 8;
    const mountain = new THREE.Mesh(mountainGeometry, mountainMaterials[i % mountainMaterials.length]);
    mountain.position.set(x, 2.6 + random() * 2.5, z);
    mountain.scale.set(5.5 + random() * 4, 7 + random() * 7, 4 + random() * 3);
    mountain.rotation.y = random() * Math.PI;
    mountain.receiveShadow = true;
    parent.add(mountain);
  }
}

/**
 * Builds a broad meadow, a clearly rectangular central parcel, and layered
 * natural scenery. The playable ground remains level for placement systems.
 */
export function addTerrain(scene: THREE.Object3D): void {
  const { centerX, centerZ, landWidth, landDepth } = WORLD_CONFIG.map;
  const grassTexture = createGrassTexture();

  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ map: grassTexture, color: '#ffffff', roughness: 1 }),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(centerX, -0.2, centerZ);
  meadow.receiveShadow = true;
  scene.add(meadow);

  // A low earthen edge and a clean grass surface make the rectangular plot legible.
  const landBase = new THREE.Mesh(
    new THREE.BoxGeometry(landWidth + 0.32, 0.22, landDepth + 0.32),
    new THREE.MeshStandardMaterial({ color: '#795d3e', roughness: 1 }),
  );
  landBase.position.set(centerX, -0.075, centerZ);
  landBase.receiveShadow = true;
  landBase.castShadow = true;
  scene.add(landBase);

  const parcel = new THREE.Mesh(
    new THREE.PlaneGeometry(landWidth, landDepth),
    new THREE.MeshStandardMaterial({ color: '#91a96f', map: grassTexture, roughness: 1 }),
  );
  parcel.rotation.x = -Math.PI / 2;
  parcel.position.set(centerX, 0.04, centerZ);
  parcel.receiveShadow = true;
  scene.add(parcel);

  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(landWidth + 0.34, 0.24, landDepth + 0.34)),
    new THREE.LineBasicMaterial({ color: '#c2a77a', transparent: true, opacity: 0.72 }),
  );
  border.position.set(centerX, -0.075, centerZ);
  scene.add(border);

  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(centerX - 48, 0, centerZ - 31),
    new THREE.Vector3(centerX - 31, 0, centerZ - 26),
    new THREE.Vector3(centerX - 17, 0, centerZ - 34),
    new THREE.Vector3(centerX - 2, 0, centerZ - 29),
    new THREE.Vector3(centerX + 15, 0, centerZ - 36),
    new THREE.Vector3(centerX + 31, 0, centerZ - 29),
    new THREE.Vector3(centerX + 49, 0, centerZ - 34),
  ]);
  addRibbon(scene, riverCurve, 2.1, -0.105,
    new THREE.MeshStandardMaterial({ color: '#c5b58a', roughness: 1 }));
  addRibbon(scene, riverCurve, 1.45, -0.075,
    new THREE.MeshStandardMaterial({ color: '#4f91a0', roughness: 0.28, metalness: 0.05 }));

  addTreeForest(scene, { centerX, centerZ, width: landWidth, depth: landDepth });
  addHills(scene, centerX, centerZ);
  addMountains(scene, centerX, centerZ);
}
