import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { WORLD_PALETTE } from '../core/WorldPalette';
import { createSeededRandom, smoothstep, type TerrainNoise } from './TerrainNoise';
import { SUN_POSITION } from './Lighting';

/**
 * Procedural ground textures for the base terrain.
 * Everything is painted at load time on 2D canvases, deterministically, so
 * the terrain ships with zero binary assets and stays identical on every
 * device. Art direction follows docs/ASSET_STANDARD.md: restrained tonal
 * variation, readable painted detail, no speckle noise.
 */

const TERRAIN = WORLD_CONFIG.terrain;
const MIN_X = -TERRAIN.width / 2;
const MIN_Z = TERRAIN.centerZ - TERRAIN.depth / 2;
const MAX_Z = TERRAIN.centerZ + TERRAIN.depth / 2;

function hexToRgb(hex: string): readonly [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function createCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) throw new Error('Canvas 2D context unavailable for terrain textures');
  return { canvas, ctx };
}

function makeCanvasTexture(canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Upscales a low-resolution canvas over the destination with smoothing on. */
function blitUpscaled(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  width: number,
  height: number,
  composite: GlobalCompositeOperation,
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = composite;
  ctx.drawImage(source, 0, 0, width, height);
  ctx.restore();
}

/**
 * Sparse grass/soil cover mask, evaluated on a coarse grid and smoothly
 * upscaled. Organic blobs come from thresholded noise; two deliberate soft
 * patches near the buildable strip read as worn approach ground.
 */
function buildSoilMask(noise: TerrainNoise, cellsX: number, cellsZ: number, seedBase: number): Float32Array {
  const mask = new Float32Array(cellsX * cellsZ);
  const strip = TERRAIN.keptStrip;
  for (let iz = 0; iz < cellsZ; iz += 1) {
    const t = iz / (cellsZ - 1);
    const z = MIN_Z + t * (MAX_Z - MIN_Z);
    for (let ix = 0; ix < cellsX; ix += 1) {
      const u = ix / (cellsX - 1);
      const x = MIN_X + u * TERRAIN.width;

      const blob = noise.fbm2(x / 2.9 + 31.7, (z + x * 0.33) / 2.9 - 11.3) * 0.5 + 0.5;
      let value = smoothstep(0.60, 0.74, blob) * 0.9;

      // Worn ground where players walk toward the plots.
      const wornA = Math.exp(-((x - 5.6) ** 2 + (z - 1.6) ** 2) / 5.2) * 0.8;
      const wornB = Math.exp(-((x + 6.1) ** 2 + (z - 2.8) ** 2) / 4.1) * 0.7;
      const wornC = Math.exp(-((x - 0.4) ** 2 + (z + 3.4) ** 2) / 4.6) * 0.6;
      value = Math.max(value, wornA, wornB, wornC);

      // Keep patches away from the cut edges and mostly off the buildable strip.
      const border = Math.min(
        (x - MIN_X) / 1.5,
        (TERRAIN.width / 2 - x) / 1.5,
        (z - MIN_Z) / 1.5,
        (MAX_Z - z) / 1.5,
      );
      const edgeFade = smoothstep(0, 1, border);
      const inStrip = x > strip.minX && x < strip.maxX && z > strip.minZ && z < strip.maxZ ? 0.45 : 1;
      // Per-cell jitter breaks the threshold line into an organic, dithered
      // fringe instead of a smooth airbrushed contour.
      const jitter = 0.84 + createSeededRandom(seedBase + iz * 131 + ix)() * 0.34;
      mask[iz * cellsX + ix] = value * edgeFade * inStrip * jitter;
    }
  }
  return mask;
}

/**
 * Paints the terrain color map: muted grass base, broad tonal mottling
 * combined with painted sun hillshading, directional blade strokes, dry
 * patches, and organic soil patches with dithered grass reclaiming their
 * borders.
 */
export function createGroundColorTexture(
  noise: TerrainNoise,
  heightAt: (x: number, z: number) => number,
): THREE.CanvasTexture {
  const { colorWidth: width, colorHeight: height } = TERRAIN.texture;
  const { canvas, ctx } = createCanvas(width, height);
  const random = createSeededRandom(50214897);

  // 1. Base grass tone.
  ctx.fillStyle = WORLD_PALETTE.grass;
  ctx.fillRect(0, 0, width, height);

  // 2. Broad tonal mottling fused with painted hillshading: the height
  //    field is lit with the scene's real sun so swells catch light and
  //    dips fall into soft shade, making the subtle relief readable from
  //    the fixed isometric camera.
  const sun = SUN_POSITION.clone().normalize();
  const flatLambert = sun.y;
  const epsilon = 0.42;
  const mottleCellsX = 128;
  const mottleCellsZ = 106;
  const { canvas: mottleCanvas, ctx: mottleCtx } = createCanvas(mottleCellsX, mottleCellsZ);
  const mottle = mottleCtx.createImageData(mottleCellsX, mottleCellsZ);
  for (let iz = 0; iz < mottleCellsZ; iz += 1) {
    const t = iz / (mottleCellsZ - 1);
    const z = MIN_Z + t * (MAX_Z - MIN_Z);
    for (let ix = 0; ix < mottleCellsX; ix += 1) {
      const u = ix / (mottleCellsX - 1);
      const x = MIN_X + u * TERRAIN.width;
      const value = noise.fbm2(x / 3.6 + 8.2, (z + x * 0.37) / 3.6 - 3.4) * 0.5 + 0.5;
      const here = heightAt(x, z);
      const slopeX = (heightAt(x + epsilon, z) - here) / epsilon;
      const slopeZ = (heightAt(x, z + epsilon) - here) / epsilon;
      const normalLength = Math.hypot(slopeX, 1, slopeZ);
      const lambert = Math.max(
        0,
        (-slopeX * sun.x + sun.y - slopeZ * sun.z) / normalLength,
      );
      // Gentle exaggeration so the calm relief clearly reads as light and
      // shade instead of staying buried under the high sun.
      const shadeFactor = Math.min(1.42, Math.max(0.58, 1 + (lambert / flatLambert - 1) * 2.1));
      const shade = Math.max(0, Math.min(255, Math.round((226 + (value - 0.5) * 44) * shadeFactor)));
      const p = (iz * mottleCellsX + ix) * 4;
      mottle.data[p] = shade;
      mottle.data[p + 1] = shade;
      mottle.data[p + 2] = shade;
      mottle.data[p + 3] = 255;
    }
  }
  mottleCtx.putImageData(mottle, 0, 0);
  blitUpscaled(ctx, mottleCanvas, width, height, 'multiply');

  // 2b. Regional tone washes: a few broad, soft-edged value zones so the
  // eye groups the field into sunlit and shaded regions instead of one wash.
  for (let i = 0; i < 6; i += 1) {
    const cx = random() * width;
    const cy = random() * height;
    const rx = (0.22 + random() * 0.18) * width;
    const ry = (0.22 + random() * 0.18) * height;
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    const tone = random() < 0.5 ? WORLD_PALETTE.grassLight : WORLD_PALETTE.grassShade;
    gradient.addColorStop(0, rgba(tone, 0.10 + random() * 0.05));
    gradient.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  // 3. Sun-baked dry patches, kept soft and low-contrast.
  for (let i = 0; i < 7; i += 1) {
    const cx = random() * width;
    const cy = random() * height;
    const radius = (0.10 + random() * 0.12) * width;
    const gradient = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius);
    gradient.addColorStop(0, rgba(WORLD_PALETTE.grassDry, 0.16 + random() * 0.07));
    gradient.addColorStop(1, rgba(WORLD_PALETTE.grassDry, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  // 4. Soil patches from the shared coarse mask.
  const soilCellsX = 128;
  const soilCellsZ = 106;
  const mask = buildSoilMask(noise, soilCellsX, soilCellsZ, 812377);
  const { canvas: soilCanvas, ctx: soilCtx } = createCanvas(soilCellsX, soilCellsZ);
  const soil = soilCtx.createImageData(soilCellsX, soilCellsZ);
  const [soilR, soilG, soilB] = hexToRgb(WORLD_PALETTE.soil);
  for (let iz = 0; iz < soilCellsZ; iz += 1) {
    const t = iz / (soilCellsZ - 1);
    const z = MIN_Z + t * (MAX_Z - MIN_Z);
    for (let ix = 0; ix < soilCellsX; ix += 1) {
      const u = ix / (soilCellsX - 1);
      const x = MIN_X + u * TERRAIN.width;
      const strength = mask[iz * soilCellsX + ix];
      if (strength <= 0.004) continue;
      // Cultivated earth: broad, calm variation, never high-contrast.
      // Patches keep a slightly darker, moister core.
      const moisture = noise.fbm2(x / 1.7 - 5.1, z / 1.7 + 9.4) * 0.5 + 0.5;
      const tint = 0.86 + moisture * 0.22 - Math.max(0, strength - 0.7) * 0.22;
      const p = (iz * soilCellsX + ix) * 4;
      soil.data[p] = Math.min(255, soilR * tint + (random() - 0.5) * 10);
      soil.data[p + 1] = Math.min(255, soilG * tint + (random() - 0.5) * 10);
      soil.data[p + 2] = Math.min(255, soilB * tint + (random() - 0.5) * 10);
      soil.data[p + 3] = Math.round(smoothstep(0.44, 0.72, strength) * 255);
    }
  }
  soilCtx.putImageData(soil, 0, 0);
  blitUpscaled(ctx, soilCanvas, width, height, 'source-over');

  // 5. Soil clods and grit, drawn at full resolution only inside patches.
  const cellW = width / soilCellsX;
  const cellH = height / soilCellsZ;
  for (let iz = 0; iz < soilCellsZ; iz += 1) {
    for (let ix = 0; ix < soilCellsX; ix += 1) {
      const strength = mask[iz * soilCellsX + ix];
      if (strength < 0.32 || random() > strength * 0.85) continue;
      const cx = (ix + random()) * cellW;
      const cy = (iz + random()) * cellH;
      const dots = 1 + Math.floor(random() * 3);
      for (let d = 0; d < dots; d += 1) {
        const r = 0.8 + random() * 3.4;
        ctx.globalAlpha = 0.4 + random() * 0.32;
        ctx.fillStyle = random() > 0.62
          ? WORLD_PALETTE.terrainSoilLight
          : WORLD_PALETTE.furrow;
        ctx.beginPath();
        ctx.ellipse(cx + (random() - 0.5) * 10, cy + (random() - 0.5) * 10, r, r * (0.55 + random() * 0.45), random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  // 5b. Dithered transition fringe: soil grit reaching into the grass and
  // grass specks reaching into the soil, scattered across the border band.
  for (let iz = 0; iz < soilCellsZ; iz += 1) {
    for (let ix = 0; ix < soilCellsX; ix += 1) {
      const strength = mask[iz * soilCellsX + ix];
      if (strength <= 0.10 || strength >= 0.64) continue;
      const cx = (ix + random()) * cellW;
      const cy = (iz + random()) * cellH;
      const dots = 3 + Math.floor(random() * 4);
      for (let d = 0; d < dots; d += 1) {
        const intoSoil = random() < 0.62;
        const px = cx + (random() - 0.5) * cellW * 4.2;
        const py = cy + (random() - 0.5) * cellH * 4.2;
        const r = 0.6 + random() * 1.5;
        ctx.globalAlpha = 0.62 + random() * 0.34;
        ctx.fillStyle = intoSoil
          ? (random() < 0.5 ? WORLD_PALETTE.grassShade : WORLD_PALETTE.grassDry)
          : (random() < 0.5 ? WORLD_PALETTE.soil : WORLD_PALETTE.furrow);
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * (0.6 + random() * 0.5), random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  // 6. Grass tufts, planted in clusters: 2-4 coherent tufts per anchor with
  // bare ground between clusters, so the field reads as organic growth, not
  // wallpaper. Each tuft is one connected shape — a soft dark shadow, dark
  // base blades rising out of it, mid blades, and a sunlit tip anchored into
  // the dark mass so the three tones stack as a single plant. Blades share
  // one lean, matching the scene's wind and sun.
  const mottleAt = (x: number, z: number) => noise.fbm2(x / 3.6 + 8.2, (z + x * 0.37) / 3.6 - 3.4) * 0.5 + 0.5;
  const clusterCount = Math.round(width * height / 9800);
  const BASE_LEAN = -0.62;
  ctx.lineCap = 'round';
  for (let cluster = 0; cluster < clusterCount; cluster += 1) {
    const clusterX = random() * width;
    const clusterY = random() * height;
    const maskIndex =
      Math.min(soilCellsZ - 1, Math.max(0, Math.floor((clusterY / height) * soilCellsZ))) * soilCellsX +
      Math.min(soilCellsX - 1, Math.max(0, Math.floor((clusterX / width) * soilCellsX)));
    const clusterSoil = mask[maskIndex] ?? 0;
    if (clusterSoil > 0.45) continue;
    // Tufts near soil edges yellow and thin out, as if the earth is
    // displacing the grass.
    const nearSoil = clusterSoil > 0.12;

    const worldX = MIN_X + (clusterX / width) * TERRAIN.width;
    const worldZ = MIN_Z + (clusterY / height) * (MAX_Z - MIN_Z);
    const moist = mottleAt(worldX, worldZ);
    // One dominant lean with occasional deviants keeps the wind coherent
    // without combed uniformity.
    const leanPick = random();
    const clusterLean = leanPick < 0.45 ? BASE_LEAN
      : leanPick < 0.75 ? -1.22
      : leanPick < 0.9 ? -0.18
      : -1.72;
    const regionalLean = clusterLean + noise.sample(worldX / 6.4 + 4.4, (worldZ + worldX * 0.4) / 6.4 - 2.8) * 0.5;
    const tufts = nearSoil && random() < 0.5 ? 1 : 2 + Math.floor(random() * 3);

    for (let t = 0; t < tufts; t += 1) {
      const x0 = clusterX + (random() - 0.5) * 26;
      const y0 = clusterY + (random() - 0.5) * 22;
      const baseAngle = regionalLean + (random() - 0.5) * 0.5;
      const spread = 5 + random() * 5;
      const lush = 0.9 + moist * 0.4;

      // Comet-shaped contact shadow, elongated along the blade lean so the
      // dark mass reads as a blade cluster, not a round puddle.
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.58 + random() * 0.14;
      ctx.fillStyle = '#3a5a30';
      ctx.beginPath();
      ctx.ellipse(x0 + spread * 0.35, y0 + spread * 0.5, spread * 1.45, spread * 0.48, baseAngle, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bladeAt = (
        ox: number, oy: number, length: number, color: string, alpha: number, width: number,
        fan = 0.32,
      ) => {
        const angle = baseAngle + (random() - 0.5) * fan;
        const dx = Math.cos(angle) * length;
        const dy = Math.sin(angle) * length;
        const bow = (random() - 0.5) * 4;
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x0 + ox, y0 + oy);
        ctx.quadraticCurveTo(
          x0 + ox + dx * 0.5 - dy * 0.12,
          y0 + oy + dy * 0.5 + dx * 0.12 + bow * 0.4,
          x0 + ox + dx,
          y0 + oy + dy,
        );
        ctx.stroke();
      };

      // Dark base blades rise out of the shadow mass itself, fanning wide.
      const dryBase = nearSoil && random() < 0.6;
      for (let b = 0; b < 2; b += 1) {
        bladeAt(
          spread * 0.12 + (random() - 0.5) * spread * 0.5, spread * 0.42 + (random() - 0.5) * spread * 0.22,
          (10 + random() * 6) * lush,
          dryBase ? WORLD_PALETTE.grassDry : WORLD_PALETTE.grassBladeShade,
          0.62 + random() * 0.18,
          2.0 + random() * 1.2,
          0.7,
        );
      }
      // Mid blades carry the tuft body and bridge dark base to lit tip.
      const midCount = 2 + Math.floor(random() * 2);
      for (let b = 0; b < midCount; b += 1) {
        bladeAt(
          spread * 0.05 + (random() - 0.5) * spread * 0.6, spread * 0.3 + (random() - 0.5) * spread * 0.25,
          (15 + random() * 8) * lush,
          dryBase || random() < 0.2 ? WORLD_PALETTE.grassDry
            : random() < 0.65 ? WORLD_PALETTE.grass : WORLD_PALETTE.grassShade,
          0.62 + random() * 0.22,
          1.7 + random() * 1.3,
          0.65,
        );
      }
      // One sunlit tip, started deep inside the dark mass and kept short so
      // base, body, and crown read as one plant with light catching its top.
      bladeAt(
        spread * 0.12, spread * 0.46,
        (15 + random() * 8) * lush,
        dryBase ? WORLD_PALETTE.grassLight : WORLD_PALETTE.grassSunlit,
        0.76 + random() * 0.12,
        2.0 + random() * 1.2,
        0.25,
      );
    }
  }

  // 7. Grass reclaiming the soil borders: tufts concentrate along the rim
  // so every patch reads as earth being slowly reclaimed by the field.
  for (let iz = 0; iz < soilCellsZ; iz += 1) {
    for (let ix = 0; ix < soilCellsX; ix += 1) {
      const strength = mask[iz * soilCellsX + ix];
      if (strength <= 0.12 || strength >= 0.72) continue;
      const cx = (ix + random()) * cellW;
      const cy = (iz + random()) * cellH;
      const tufts = 2 + Math.floor(random() * 2);
      for (let t = 0; t < tufts; t += 1) {
        const angle = -0.62 + (random() - 0.5) * 0.9;
        const length = 12 + random() * 10;
        const dry = random() < 0.45;
        ctx.strokeStyle = rgba(
          dry ? WORLD_PALETTE.grassDry : WORLD_PALETTE.grassShade,
          0.46 + random() * 0.26,
        );
        ctx.lineWidth = 1.6 + random() * 1.4;
        ctx.beginPath();
        ctx.moveTo(cx + (random() - 0.5) * 8, cy + (random() - 0.5) * 8);
        ctx.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
        ctx.stroke();
      }
    }
  }

  return makeCanvasTexture(canvas, true);
}

/** Gentle shading relief for the surface, matched to the color map layout. */
export function createGroundBumpTexture(noise: TerrainNoise): THREE.CanvasTexture {
  const { bumpWidth: width, bumpHeight: height } = TERRAIN.texture;
  const { canvas, ctx } = createCanvas(width, height);
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const z = MIN_Z + v * (MAX_Z - MIN_Z);
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const worldX = MIN_X + u * TERRAIN.width;
      const relief =
        noise.sample(worldX / 1.9 + 2.2, z / 1.9 - 7.8) * 0.5 +
        noise.sample(worldX / 0.62 - 4.1, z / 0.62 + 6.3) * 0.3 +
        noise.sample(worldX / 0.24 + 9.7, z / 0.24 - 1.9) * 0.2;
      const shade = Math.max(0, Math.min(255, Math.round(128 + relief * 76)));
      const p = (y * width + x) * 4;
      image.data[p] = shade;
      image.data[p + 1] = shade;
      image.data[p + 2] = shade;
      image.data[p + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = makeCanvasTexture(canvas, false);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * Cut-earth cross-section for the land sides: grass fringe with hanging
 * scallops on top, then humus, warm soil, and darker subsoil strata with
 * calm sediment streaks. u repeats along the wall, v maps top to bottom.
 */
export function createSkirtColorTexture(): THREE.CanvasTexture {
  const { skirtWidth: width, skirtHeight: height } = TERRAIN.texture;
  const { canvas, ctx } = createCanvas(width, height);
  const random = createSeededRandom(77246103);

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0.0, WORLD_PALETTE.terrainGrassRoot);
  gradient.addColorStop(0.04, '#5f6a44');
  gradient.addColorStop(0.09, WORLD_PALETTE.soil);
  gradient.addColorStop(0.36, WORLD_PALETTE.soil);
  gradient.addColorStop(0.42, WORLD_PALETTE.furrow);
  gradient.addColorStop(0.62, '#61492f');
  gradient.addColorStop(0.82, '#523d29');
  gradient.addColorStop(1.0, '#43331f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Calm horizontal strata seams make the cross-section read as layered earth.
  for (const stop of [0.115, 0.415, 0.63]) {
    const y = stop * height;
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#3f2f1d';
    ctx.fillRect(0, y, width, 1.6);
  }
  ctx.globalAlpha = 1;

  // Sediment streaks follow the strata horizontally with restrained contrast.
  for (let i = 0; i < 130; i += 1) {
    const y = random() * height;
    const x = random() * width;
    const w = 20 + random() * 150;
    const h = 0.8 + random() * 1.8;
    ctx.globalAlpha = 0.09 + random() * 0.17;
    ctx.fillStyle = random() > 0.5 ? '#ffffff' : '#2e2115';
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h, (random() - 0.5) * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // A few fine vertical percolation marks, barely visible.
  for (let i = 0; i < 26; i += 1) {
    const x = random() * width;
    const y = height * (0.1 + random() * 0.6);
    ctx.globalAlpha = 0.05 + random() * 0.05;
    ctx.strokeStyle = '#3a2b1c';
    ctx.lineWidth = 0.8 + random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (random() - 0.5) * 6, y + 14, x + (random() - 0.5) * 10, y + 26 + random() * 18);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Grass overhang scallops soften the top cut line.
  for (let i = 0; i < 56; i += 1) {
    const x = random() * width;
    const y = height * 0.032 + random() * 0.012 * height;
    const r = 2.2 + random() * 4.2;
    ctx.globalAlpha = 0.55 + random() * 0.3;
    ctx.fillStyle = random() > 0.35 ? WORLD_PALETTE.terrainGrassRoot : WORLD_PALETTE.grassShade;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (1.1 + random() * 0.9), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const texture = makeCanvasTexture(canvas, true);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}
