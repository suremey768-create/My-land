import * as THREE from 'three';
import { WORLD_PALETTE } from '../core/WorldPalette';

/**
 * The playable ground is a real, rounded rectangular slab.
 * Its top stays on y=0 because plot placement and raycasting use that plane.
 */
const TERRAIN = {
  width: 34,
  depth: 28,
  thickness: 0.42,
  cornerRadius: 0.24,
  textureSize: 768,
} as const;

function makeRoundedRect(width: number, depth: number, radius: number): THREE.Shape {
  const x = width / 2;
  const z = depth / 2;
  const r = Math.min(radius, x, z);
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -z);
  shape.lineTo(x - r, -z);
  shape.quadraticCurveTo(x, -z, x, -z + r);
  shape.lineTo(x, z - r);
  shape.quadraticCurveTo(x, z, x - r, z);
  shape.lineTo(-x + r, z);
  shape.quadraticCurveTo(-x, z, -x, z - r);
  shape.lineTo(-x, -z + r);
  shape.quadraticCurveTo(-x, -z, -x + r, -z);
  return shape;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeNoiseGrid(size: number, random: () => number): Float32Array {
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i += 1) grid[i] = random();
  return grid;
}

function sampleNoise(grid: Float32Array, size: number, x: number, y: number): number {
  const px = x * (size - 1);
  const py = y * (size - 1);
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const x1 = Math.min(size - 1, x0 + 1);
  const y1 = Math.min(size - 1, y0 + 1);
  const tx = px - x0;
  const ty = py - y0;
  const smoothX = tx * tx * (3 - 2 * tx);
  const smoothY = ty * ty * (3 - 2 * ty);
  const a = THREE.MathUtils.lerp(grid[y0 * size + x0], grid[y0 * size + x1], smoothX);
  const b = THREE.MathUtils.lerp(grid[y1 * size + x0], grid[y1 * size + x1], smoothX);
  return THREE.MathUtils.lerp(a, b, smoothY);
}

/**
 * Builds one non-tiled texture for the entire board.
 * Broad color drift gives the grass natural variation; fine noise prevents a flat,
 * plastic-looking surface. A fixed seed keeps the result stable between sessions.
 */
function createGrassTexture(): THREE.CanvasTexture {
  const size = TERRAIN.textureSize;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create terrain texture canvas');

  const random = seededRandom(481516);
  const broad = makeNoiseGrid(7, random);
  const medium = makeNoiseGrid(25, random);
  const fine = makeNoiseGrid(83, random);
  const image = context.createImageData(size, size);
  // Warmer, fuller greens: olive undertones with sunlit yellow-green variation.
  const colors = {
    shadow: [62, 99, 43],
    dark: [76, 119, 48],
    base: [91, 137, 54],
    light: [112, 151, 62],
    sun: [139, 164, 75],
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const variation =
        (sampleNoise(broad, 7, u, v) - 0.5) * 0.58 +
        (sampleNoise(medium, 25, u, v) - 0.5) * 0.28 +
        (sampleNoise(fine, 83, u, v) - 0.5) * 0.14;
      const shade = THREE.MathUtils.clamp(variation + 0.5, 0, 1);
      const stops = [colors.shadow, colors.dark, colors.base, colors.light, colors.sun];
      const scaled = shade * (stops.length - 1);
      const index = Math.min(stops.length - 2, Math.floor(scaled));
      const blend = scaled - index;
      const grassColor = [0, 1, 2].map((channel) =>
        THREE.MathUtils.lerp(stops[index][channel], stops[index + 1][channel], blend),
      );

      const surfaceColor = grassColor;

      // A subtle warm/dry tint varies naturally through the grass rather than adding a filter.
      const warmVariation = (sampleNoise(fine, 83, u, v) - 0.5) * 5;
      const offset = (y * size + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        image.data[offset + channel] = Math.round(
          THREE.MathUtils.clamp(surfaceColor[channel] + (channel === 0 ? warmVariation : channel === 1 ? warmVariation * 0.35 : 0), 0, 255),
        );
      }
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  // Fine, sparse grass flecks add scale without creating a repeated stamp pattern.
  context.save();
  for (let i = 0; i < 14500; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const length = 1 + random() * 2.4;
    context.strokeStyle = random() > 0.5
      ? 'rgba(38, 72, 28, 0.13)'
      : 'rgba(232, 210, 135, 0.15)';
    context.lineWidth = 0.55 + random() * 0.45;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + length * 0.45, y - length);
    context.stroke();
  }
  context.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function normalizeShapeUvs(geometry: THREE.BufferGeometry): void {
  const positions = geometry.getAttribute('position');
  const uvs = geometry.getAttribute('uv');
  for (let i = 0; i < positions.count; i += 1) {
    uvs.setXY(
      i,
      positions.getX(i) / TERRAIN.width + 0.5,
      positions.getY(i) / TERRAIN.depth + 0.5,
    );
  }
  uvs.needsUpdate = true;
}


/**
 * A single soil prototype rendered as an independent, almost coplanar layer.
 * The RGBA texture contains both the soil surface and its softly feathered,
 * organically warped boundary; the rectangular carrier plane remains invisible.
 */
function createSoilPrototypeTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create soil prototype texture canvas');

  const random = seededRandom(20261225);
  const broad = makeNoiseGrid(6, random);
  const medium = makeNoiseGrid(17, random);
  const fine = makeNoiseGrid(71, random);
  const image = context.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x / (size - 1)) * 2 - 1;
      const v = (y / (size - 1)) * 2 - 1;
      const angle = Math.atan2(v, u);

      // Keep the earlier, more organic silhouette; soften only its transition into grass.
      const warpX = u + (sampleNoise(broad, 6, x / (size - 1), y / (size - 1)) - 0.5) * 0.22;
      const warpY = v + (sampleNoise(medium, 17, x / (size - 1), y / (size - 1)) - 0.5) * 0.18;
      const warpedRadius = Math.sqrt(warpX * warpX + warpY * warpY);
      const edgeNoise =
        (sampleNoise(medium, 17, x / (size - 1), y / (size - 1)) - 0.5) * 0.24 +
        (sampleNoise(broad, 6, x / (size - 1), y / (size - 1)) - 0.5) * 0.16;
      const lobes =
        Math.sin(angle * 3 + 0.7) * 0.075 +
        Math.sin(angle * 5 - 1.2) * 0.045 +
        Math.sin(angle * 8 + 0.4) * 0.025;
      const boundary = 0.79 + edgeNoise + lobes;
      const signedEdge = boundary - warpedRadius;

      // A much wider smooth transition makes the soil emerge gradually from the grass.
      const fade = THREE.MathUtils.clamp((signedEdge + 0.16) / 0.32, 0, 1);
      const alpha = fade * fade * (3 - 2 * fade);

      const grain = sampleNoise(fine, 71, x / (size - 1), y / (size - 1)) - 0.5;
      const broadTone = sampleNoise(broad, 6, x / (size - 1), y / (size - 1)) - 0.5;
      const warm = broadTone * 11 + grain * 15;
      const offset = (y * size + x) * 4;
      image.data[offset] = Math.round(THREE.MathUtils.clamp(137 + warm, 0, 255));
      image.data[offset + 1] = Math.round(THREE.MathUtils.clamp(94 + warm * 0.72, 0, 255));
      image.data[offset + 2] = Math.round(THREE.MathUtils.clamp(58 + warm * 0.48, 0, 255));
      image.data[offset + 3] = Math.round(alpha * 255);
    }
  }

  context.putImageData(image, 0, 0);

  // Fine grains remain clipped to the soil alpha and stay deliberately subtle.
  context.save();
  context.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 4200; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const grainAlpha = 0.035 + random() * 0.07;
    context.fillStyle = random() > 0.5
      ? `rgba(72, 47, 29, ${grainAlpha})`
      : `rgba(214, 169, 111, ${grainAlpha})`;
    const radius = 0.35 + random() * 0.75;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Adds one deliberately isolated prototype patch for in-game visual review. */
function addSoilPrototype(scene: THREE.Scene): void {
  const geometry = new THREE.PlaneGeometry(5.6, 4.2, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({
    map: createSoilPrototypeTexture(),
    transparent: true,
    alphaTest: 0.012,
    depthWrite: false,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const patch = new THREE.Mesh(geometry, material);
  patch.position.set(-7.2, 0.014, -1.4);
  patch.renderOrder = 2;
  patch.name = 'terrain-soil-prototype';
  scene.add(patch);
}

/** Creates the base terrain while preserving the shared y=0 placement plane. */
export function addTerrain(scene: THREE.Scene): void {
  const shape = makeRoundedRect(TERRAIN.width, TERRAIN.depth, TERRAIN.cornerRadius);

  const bodyGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: TERRAIN.thickness,
    bevelEnabled: false,
    curveSegments: 8,
    steps: 1,
  });
  bodyGeometry.rotateX(-Math.PI / 2);
  bodyGeometry.translate(0, -TERRAIN.thickness, 0);
  bodyGeometry.computeVertexNormals();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(WORLD_PALETTE.soil).multiplyScalar(0.82),
    roughness: 0.94,
    metalness: 0,
  });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.receiveShadow = true;
  body.castShadow = true;
  body.name = 'terrain-slab-body';
  scene.add(body);

  const topGeometry = new THREE.ShapeGeometry(shape, 8);
  normalizeShapeUvs(topGeometry);
  topGeometry.rotateX(-Math.PI / 2);
  topGeometry.computeVertexNormals();
  const grass = new THREE.MeshStandardMaterial({
    map: createGrassTexture(),
    color: 0xffffff,
    roughness: 1,
    metalness: 0,
  });
  const top = new THREE.Mesh(topGeometry, grass);
  top.position.y = 0.006;
  top.receiveShadow = true;
  top.name = 'terrain-grass-surface';
  scene.add(top);

  // Temporary single-patch prototype; keep the grass texture untouched.
  addSoilPrototype(scene);

  // A restrained edge line separates the playable surface from the slab sides.
  const outlinePoints = shape.getPoints(12).map((point) => new THREE.Vector3(point.x, 0.012, -point.y));
  const outlineGeometry = new THREE.BufferGeometry().setFromPoints(outlinePoints);
  const outline = new THREE.LineLoop(
    outlineGeometry,
    new THREE.LineBasicMaterial({ color: 0x9cad79, transparent: true, opacity: 0.34 }),
  );
  outline.name = 'terrain-edge-highlight';
  scene.add(outline);
}
