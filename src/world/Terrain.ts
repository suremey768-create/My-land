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
/**
 * A polished, game-style grass surface: lush color fields, soft tonal clusters,
 * and restrained stylized grass tufts. The texture is continuous and non-tiled.
 */
function createGrassTexture(): THREE.CanvasTexture {
  const size = TERRAIN.textureSize;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create terrain texture canvas');

  const random = seededRandom(481516);
  const broad = makeNoiseGrid(5, random);
  const medium = makeNoiseGrid(13, random);
  const fine = makeNoiseGrid(39, random);
  const micro = makeNoiseGrid(97, random);
  const image = context.createImageData(size, size);

  const palette = [
    [72, 119, 49],
    [88, 139, 55],
    [105, 157, 64],
    [124, 171, 72],
    [143, 181, 82],
  ];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const n0 = sampleNoise(broad, 5, u, v) - 0.5;
      const n1 = sampleNoise(medium, 13, u, v) - 0.5;
      const n2 = sampleNoise(fine, 39, u, v) - 0.5;
      const n3 = sampleNoise(micro, 97, u, v) - 0.5;

      // Broad fields define the soft stylized color variation; finer scales only enrich it.
      const tone = THREE.MathUtils.clamp(0.52 + n0 * 0.48 + n1 * 0.25 + n2 * 0.12 + n3 * 0.05, 0, 1);
      const scaled = tone * (palette.length - 1);
      const index = Math.min(palette.length - 2, Math.floor(scaled));
      const blend = scaled - index;
      const offset = (y * size + x) * 4;

      for (let channel = 0; channel < 3; channel += 1) {
        const value = THREE.MathUtils.lerp(palette[index][channel], palette[index + 1][channel], blend);
        const subtleWarmth = channel === 0 ? n0 * 2.2 : channel === 1 ? n0 * 1.1 : 0;
        image.data[offset + channel] = Math.round(THREE.MathUtils.clamp(value + subtleWarmth, 0, 255));
      }
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  // Soft, irregular color blooms break up the surface without looking like painted circles.
  context.save();
  context.globalCompositeOperation = 'soft-light';
  for (let i = 0; i < 145; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const radiusX = 7 + random() * 27;
    const radiusY = radiusX * (0.45 + random() * 0.8);
    const gradient = context.createRadialGradient(x, y, 0, x, y, Math.max(radiusX, radiusY));
    const light = random() > 0.48;
    gradient.addColorStop(0, light ? 'rgba(177, 205, 105, 0.18)' : 'rgba(42, 91, 36, 0.16)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  // Small stylized tufts: grouped curved strokes, sparse enough to preserve a clean city-builder look.
  context.save();
  for (let i = 0; i < 2350; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const tuftScale = 0.65 + random() * 0.8;
    const dark = random() > 0.53;
    const alpha = 0.10 + random() * 0.10;
    context.strokeStyle = dark
      ? 'rgba(48, 91, 35, ' + alpha + ')'
      : 'rgba(190, 207, 119, ' + alpha + ')';
    context.lineWidth = 0.65 + random() * 0.65;
    context.lineCap = 'round';
    for (let blade = 0; blade < 3; blade += 1) {
      const spread = (blade - 1) * 1.35 * tuftScale;
      const height = (2.2 + random() * 2.8) * tuftScale;
      context.beginPath();
      context.moveTo(x + spread * 0.35, y);
      context.quadraticCurveTo(
        x + spread,
        y - height * 0.58,
        x + spread * 0.75 + (random() - 0.5) * 1.2,
        y - height,
      );
      context.stroke();
    }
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
    // Keep the ground visible even if a future ShapeGeometry edit reverses
    // the contour winding; the terrain must never disappear into the sky.
    side: THREE.DoubleSide,
  });
  const top = new THREE.Mesh(topGeometry, grass);
  top.position.y = 0.006;
  top.receiveShadow = true;
  top.name = 'terrain-grass-surface';
  scene.add(top);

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
