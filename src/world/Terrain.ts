import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';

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
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for grass texture');
  const random = seededRandom(74191);
  const gradient = ctx.createLinearGradient(0, 0, 512, 512);
  gradient.addColorStop(0, '#718f5b');
  gradient.addColorStop(0.5, '#829e67');
  gradient.addColorStop(1, '#6c8955');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1800; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const radius = 3 + random() * 12;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.7, radius * 0.7, random() * Math.PI, 0, Math.PI * 2);
    ctx.fillStyle = random() > 0.5
      ? 'rgba(40, 65, 34, 0.055)'
      : 'rgba(220, 210, 160, 0.06)';
    ctx.fill();
  }
  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = random() > 0.5
      ? 'rgba(34, 62, 30, 0.10)'
      : 'rgba(232, 222, 175, 0.10)';
    ctx.fillRect(random() * 512, random() * 512, 0.7 + random() * 1.2, 0.7 + random() * 1.2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.anisotropy = 4;
  return texture;
}

function addRibbon(
  parent: THREE.Object3D,
  curve: THREE.CatmullRomCurve3,
  halfWidth: number,
  y: number,
  material: THREE.Material,
  segments = 120,
): void {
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
}

function makeCanopyGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const wobble = 1 + 0.075 * Math.sin(x * 7 + z * 4) + 0.045 * Math.cos(y * 9 - x * 3);
    positions.setXYZ(i, x * wobble, y * wobble, z * wobble);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function addTreeForest(parent: THREE.Object3D, bounds: {
  centerX: number; centerZ: number; width: number; depth: number;
}): void {
  const random = seededRandom(90210);
  const trunkGeometry = new THREE.CylinderGeometry(0.075, 0.13, 1.65, 7);
  const branchGeometry = new THREE.CylinderGeometry(0.035, 0.065, 0.82, 6);
  const canopyGeometry = makeCanopyGeometry();
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#644832', roughness: 1 });
  const branchMaterial = new THREE.MeshStandardMaterial({ color: '#725039', roughness: 1 });
  const canopyMaterials = [
    new THREE.MeshStandardMaterial({ color: '#355d35', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#456d3b', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#587b43', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#6a874b', roughness: 1 }),
  ];

  const trunks: THREE.Matrix4[] = [];
  const branches: THREE.Matrix4[] = [];
  const crowns: THREE.Matrix4[][] = canopyMaterials.map(() => []);
  const dummy = new THREE.Object3D();
  const { centerX, centerZ, width, depth } = bounds;
  const halfW = width / 2;
  const halfD = depth / 2;

  // Trees form broken, irregular woodland belts. A clear buffer protects the buildable parcel.
  for (let i = 0; i < 112; i++) {
    const side = i % 4;
    let x = centerX;
    let z = centerZ;
    if (side === 0 || side === 1) {
      const sign = side === 0 ? -1 : 1;
      x = centerX + sign * (halfW + 3.2 + random() * 6.5);
      z = centerZ - halfD - 2 + random() * (depth + 4);
    } else {
      x = centerX - halfW - 3 + random() * (width + 6);
      z = centerZ + (side === 2 ? -1 : 1) * (halfD + 3 + random() * 6);
    }

    const scale = 0.78 + random() * 0.55;
    const trunkHeight = 2.15 * scale;
    dummy.position.set(x, trunkHeight / 2, z);
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunks.push(dummy.matrix.clone());

    // Two angled limbs break the lollipop silhouette and support a broad, layered crown.
    for (let limb = 0; limb < 2; limb++) {
      dummy.position.set(x + (limb === 0 ? -0.22 : 0.22) * scale, trunkHeight * 0.77, z);
      dummy.rotation.set(0, random() * Math.PI * 2, limb === 0 ? -0.72 : 0.72);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      branches.push(dummy.matrix.clone());
    }

    const materialIndex = Math.floor(random() * canopyMaterials.length);
    const crownCount = 4;
    for (let crown = 0; crown < crownCount; crown++) {
      const angle = (crown / crownCount) * Math.PI * 2 + random() * 0.45;
      const radius = 0.34 + random() * 0.14;
      dummy.position.set(
        x + Math.cos(angle) * radius * scale,
        trunkHeight + (crown === 0 ? 0.12 : 0.48 + random() * 0.18) * scale,
        z + Math.sin(angle) * radius * scale,
      );
      dummy.rotation.set(random() * 0.22, random() * Math.PI * 2, random() * 0.22);
      dummy.scale.set(
        (0.52 + random() * 0.13) * scale,
        (0.42 + random() * 0.12) * scale,
        (0.5 + random() * 0.14) * scale,
      );
      dummy.updateMatrix();
      crowns[materialIndex].push(dummy.matrix.clone());
    }
  }

  const trunkMesh = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, trunks.length);
  trunks.forEach((matrix, i) => trunkMesh.setMatrixAt(i, matrix));
  trunkMesh.instanceMatrix.needsUpdate = true;
  trunkMesh.castShadow = true;
  parent.add(trunkMesh);

  const branchMesh = new THREE.InstancedMesh(branchGeometry, branchMaterial, branches.length);
  branches.forEach((matrix, i) => branchMesh.setMatrixAt(i, matrix));
  branchMesh.instanceMatrix.needsUpdate = true;
  branchMesh.castShadow = true;
  parent.add(branchMesh);

  crowns.forEach((matrices, i) => {
    const mesh = new THREE.InstancedMesh(canopyGeometry, canopyMaterials[i], matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  });
}

function addRollingHills(parent: THREE.Object3D, centerX: number, centerZ: number): void {
  const random = seededRandom(3381);
  const materials = [
    new THREE.MeshStandardMaterial({ color: '#789260', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#879c69', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#6d8557', roughness: 1 }),
  ];

  // Height-field mounds have long shoulders and asymmetric slopes; no scaled spheres.
  for (let hill = 0; hill < 10; hill++) {
    const angle = (hill / 10) * Math.PI * 2 + (random() - 0.5) * 0.5;
    const distance = 17 + random() * 5;
    const x = centerX + Math.cos(angle) * distance;
    const z = centerZ + Math.sin(angle) * distance;
    const rx = 4.5 + random() * 3.5;
    const rz = 3.2 + random() * 3.2;
    const height = 1.2 + random() * 1.4;
    const nx = 22;
    const nz = 18;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let iz = 0; iz <= nz; iz++) {
      const v = iz / nz * 2 - 1;
      for (let ix = 0; ix <= nx; ix++) {
        const u = ix / nx * 2 - 1;
        const radial = u * u * (0.82 + 0.12 * Math.sin(v * 4 + hill)) +
          v * v * (0.92 + 0.1 * Math.cos(u * 3 + hill));
        const edge = Math.max(0, 1 - radial);
        const shoulder = Math.pow(edge, 1.45);
        const undulation = 0.88 + 0.12 * Math.sin(u * 3.2 + hill) * Math.cos(v * 2.4);
        const y = -0.17 + height * shoulder * undulation;
        positions.push(x + u * rx, y, z + v * rz);
      }
    }
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const a = iz * (nx + 1) + ix;
        const b = a + nx + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, materials[hill % materials.length]);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}

function addMountainRidge(parent: THREE.Object3D, centerX: number, centerZ: number): void {
  const nx = 112;
  const nz = 34;
  const width = 58;
  const depth = 17;
  const baseZ = centerZ - 31;
  const peaks = [
    { x: -0.46, h: 8.2, w: 0.075 },
    { x: -0.29, h: 11.4, w: 0.058 },
    { x: -0.12, h: 7.4, w: 0.082 },
    { x: 0.08, h: 12.6, w: 0.062 },
    { x: 0.28, h: 9.1, w: 0.075 },
    { x: 0.44, h: 7.2, w: 0.07 },
  ];
  const positions: number[] = [];
  const indices: number[] = [];
  const colors: number[] = [];
  const baseColor = new THREE.Color('#61756d');
  const lightColor = new THREE.Color('#829087');

  for (let iz = 0; iz <= nz; iz++) {
    const v = iz / nz;
    for (let ix = 0; ix <= nx; ix++) {
      const u = ix / nx;
      let ridge = 0;
      for (const peak of peaks) {
        const dx = (u - (peak.x + 0.5)) / peak.w;
        const dy = (v - 0.42) / 0.43;
        const cone = Math.max(0, 1 - Math.sqrt(dx * dx * 0.58 + dy * dy * 0.42));
        ridge = Math.max(ridge, Math.pow(cone, 1.12) * peak.h);
      }
      const brokenRidge = 0.72 + 0.16 * Math.sin(u * 43 + v * 9) +
        0.1 * Math.sin(u * 79 - v * 15);
      const frontSlope = Math.pow(Math.max(0, Math.sin(v * Math.PI)), 0.72);
      const foothill = 1.15 * Math.sin(u * 17 + 0.4) * frontSlope;
      const y = Math.max(0, ridge * brokenRidge * frontSlope + foothill);
      const z = baseZ - v * depth;
      positions.push(centerX - width / 2 + u * width, y - 0.2, z);
      const shade = THREE.MathUtils.clamp(y / 13, 0, 1);
      const color = baseColor.clone().lerp(lightColor, shade * 0.48);
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = iz * (nx + 1) + ix;
      const b = a + nx + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const ridge = new THREE.Mesh(geometry, material);
  ridge.receiveShadow = true;
  parent.add(ridge);
}

export function addTerrain(scene: THREE.Object3D): void {
  const { centerX, centerZ, landWidth, landDepth } = WORLD_CONFIG.map;
  const grassTexture = createGrassTexture();

  // Keep the scenic footprint close to the playable land. The old 120x120 meadow
  // made the actual play area look like a tiny island in an oversized empty map.
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(62, 68),
    new THREE.MeshStandardMaterial({ map: grassTexture, roughness: 1 }),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(centerX, -0.2, centerZ);
  meadow.receiveShadow = true;
  scene.add(meadow);

  const landBase = new THREE.Mesh(
    new THREE.BoxGeometry(landWidth + 0.28, 0.18, landDepth + 0.28),
    new THREE.MeshStandardMaterial({ color: '#806044', roughness: 1 }),
  );
  landBase.position.set(centerX, -0.09, centerZ);
  landBase.receiveShadow = true;
  landBase.castShadow = true;
  scene.add(landBase);

  const parcel = new THREE.Mesh(
    new THREE.PlaneGeometry(landWidth, landDepth),
    new THREE.MeshStandardMaterial({ color: '#91a96f', map: grassTexture, roughness: 1 }),
  );
  parcel.rotation.x = -Math.PI / 2;
  parcel.position.set(centerX, 0.012, centerZ);
  parcel.receiveShadow = true;
  scene.add(parcel);

  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(landWidth + 0.3, 0.2, landDepth + 0.3)),
    new THREE.LineBasicMaterial({ color: '#bda27a', transparent: true, opacity: 0.55 }),
  );
  border.position.set(centerX, -0.09, centerZ);
  scene.add(border);

  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(centerX - 28, 0, centerZ - 22),
    new THREE.Vector3(centerX - 19, 0, centerZ - 17),
    new THREE.Vector3(centerX - 10, 0, centerZ - 23),
    new THREE.Vector3(centerX + 1, 0, centerZ - 18),
    new THREE.Vector3(centerX + 12, 0, centerZ - 24),
    new THREE.Vector3(centerX + 21, 0, centerZ - 18),
    new THREE.Vector3(centerX + 29, 0, centerZ - 22),
  ]);
  addRibbon(scene, riverCurve, 2.5, -0.115,
    new THREE.MeshStandardMaterial({ color: '#c4b28a', roughness: 1 }));
  addRibbon(scene, riverCurve, 1.72, -0.085,
    new THREE.MeshStandardMaterial({ color: '#548c9a', roughness: 0.34, metalness: 0.02 }));

  addTreeForest(scene, { centerX, centerZ, width: landWidth, depth: landDepth });
  addRollingHills(scene, centerX, centerZ);
  addMountainRidge(scene, centerX, centerZ);
}
