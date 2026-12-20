import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WORLD_PALETTE } from '../core/WorldPalette';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { addWorldLighting } from './Lighting';
import { addTerrain } from './Terrain';
import type { FarmingPlots } from './FarmingPlots';

const SIZE = 1.44;
const HALF = SIZE / 2;

type Variant = 'rustic' | 'crafted' | 'organic';

function woodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = '#b9824e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 48127;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 620; i++) {
    const y = random() * 256;
    const x = random() * 512;
    const length = 35 + random() * 230;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + length * .25, y + random() * 3 - 1.5,
      x + length * .75, y + random() * 3 - 1.5, x + length, y + random() * 2 - 1);
    ctx.strokeStyle = random() > .5
      ? `rgba(72,43,25,${.04 + random() * .11})`
      : `rgba(255,220,165,${.03 + random() * .08})`;
    ctx.lineWidth = .5 + random() * 2.4;
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const x = 25 + random() * 460;
    const y = 15 + random() * 225;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.7, .55);
    for (let ring = 0; ring < 4; ring++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 2 + ring * 3, 1 + ring * 1.1, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(72,42,23,${.2 - ring * .035})`;
      ctx.lineWidth = .8;
      ctx.stroke();
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeSoil(variant: Variant): THREE.BufferGeometry {
  const nx = 42;
  const nz = 42;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const base = new THREE.Color(variant === 'organic' ? '#916644' : WORLD_PALETTE.soil);
  const light = new THREE.Color(variant === 'rustic' ? '#bd9063' : '#b18459');
  const dark = new THREE.Color('#68472f');

  for (let z = 0; z <= nz; z++) {
    const v = z / nz;
    for (let x = 0; x <= nx; x++) {
      const u = x / nx;
      let height = .145;
      let ridge = 0;
      if (variant === 'rustic') {
        ridge = .5 + .5 * Math.cos(v * Math.PI * 6 + .2 * Math.sin(u * 7));
        height += .025 + .055 * ridge + .006 * Math.sin(u * 19 + v * 13);
      } else if (variant === 'crafted') {
        ridge = .5 + .5 * Math.cos(u * Math.PI * 8);
        height += .018 + .052 * Math.pow(ridge, 1.6) - .014 * Math.pow(1 - ridge, 3);
        height += .0025 * Math.sin(v * 38 + u * 5);
      } else {
        const broad = Math.sin(u * 9 + Math.sin(v * 8)) * Math.cos(v * 11 + u * 3);
        const medium = Math.sin(u * 25 + v * 17) * .5;
        ridge = THREE.MathUtils.clamp(.5 + broad * .3 + medium * .12, 0, 1);
        height += .018 + .043 * ridge + .009 * Math.sin(u * 31 + v * 23);
      }
      const edge = Math.min(1, u * 8, (1 - u) * 8, v * 8, (1 - v) * 8);
      height = .145 + (height - .145) * edge;
      positions.push((u - .5) * 1.16, height, (v - .5) * 1.16);
      const variation = .06 * (Math.sin(u * 17 + v * 21) * .5 + .5);
      const color = base.clone().lerp(light, .18 + ridge * (variant === 'crafted' ? .34 : .24))
        .lerp(dark, variant === 'crafted' ? Math.pow(1 - ridge, 4) * .28 : variation);
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let z = 0; z < nz; z++) {
    for (let x = 0; x < nx; x++) {
      const a = z * (nx + 1) + x;
      const b = a + nx + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function rounded(size: [number, number, number], radius: number): THREE.BufferGeometry {
  return new RoundedBoxGeometry(...size, 3, radius);
}

function addMesh(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
  position: [number, number, number], rotation?: [number, number, number]): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addFrame(group: THREE.Group, variant: Variant, wood: THREE.Material,
  darkWood: THREE.Material): void {
  if (variant === 'rustic') {
    // Rounded log-like rails with visible end-grain corner pegs.
    const radius = .072;
    const horizontal = new THREE.CylinderGeometry(radius, radius * 1.04, SIZE + .04, 12, 1);
    const vertical = new THREE.CylinderGeometry(radius, radius * 1.04, SIZE - .12, 12, 1);
    for (const z of [-HALF + .065, HALF - .065]) {
      addMesh(group, horizontal, wood, [0, .19, z], [0, 0, Math.PI / 2]);
      addMesh(group, horizontal, wood, [0, .28, z], [0, 0, Math.PI / 2]);
    }
    for (const x of [-HALF + .065, HALF - .065]) {
      addMesh(group, vertical, wood, [x, .235, 0], [Math.PI / 2, 0, 0]);
      addMesh(group, vertical, wood, [x, .325, 0], [Math.PI / 2, 0, 0]);
    }
    for (const x of [-HALF + .065, HALF - .065]) for (const z of [-HALF + .065, HALF - .065]) {
      addMesh(group, new THREE.SphereGeometry(.09, 12, 8), darkWood, [x, .27, z]);
    }
  } else if (variant === 'crafted') {
    // Clean squared boards, cap strips and deliberate corner joinery.
    const rail = .115;
    for (const z of [-HALF + rail / 2, HALF - rail / 2]) {
      addMesh(group, rounded([SIZE, .19, rail], .018), wood, [0, .19, z]);
      addMesh(group, rounded([SIZE + .025, .025, rail + .025], .009), darkWood, [0, .297, z]);
    }
    for (const x of [-HALF + rail / 2, HALF - rail / 2]) {
      addMesh(group, rounded([rail, .19, SIZE - rail * 2], .018), wood, [x, .19, 0]);
      addMesh(group, rounded([rail + .025, .025, SIZE - rail * 2 + .025], .009), darkWood, [x, .297, 0]);
    }
    for (const x of [-HALF + .075, HALF - .075]) for (const z of [-HALF + .075, HALF - .075]) {
      addMesh(group, rounded([.09, .205, .09], .012), wood, [x, .2, z]);
      addMesh(group, new THREE.CylinderGeometry(.012, .012, .006, 12), darkWood, [x, .316, z]);
    }
  } else {
    // Slightly irregular hand-cut planks with staggered overlaps.
    const plankMat = wood;
    for (const z of [-HALF + .06, HALF - .06]) {
      addMesh(group, rounded([SIZE + .015, .105, .13], .025), plankMat, [0, .17, z]);
      addMesh(group, rounded([SIZE - .04, .095, .12], .022), plankMat, [.012, .265, z + (z > 0 ? -.012 : .012)], [0, 0, .012]);
    }
    for (const x of [-HALF + .06, HALF - .06]) {
      addMesh(group, rounded([.13, .105, SIZE - .18], .025), plankMat, [x, .17, 0]);
      addMesh(group, rounded([.12, .095, SIZE - .2], .022), plankMat, [x + (x > 0 ? -.012 : .012), .265, -.01], [0, .012, 0]);
    }
    for (let i = 0; i < 8; i++) {
      const x = (i % 4) * .32 - .48;
      const z = i < 4 ? -HALF + .06 : HALF - .06;
      addMesh(group, new THREE.DodecahedronGeometry(.025, 0), darkWood, [x, .32, z]);
    }
  }
}

function addSoilDetails(group: THREE.Group, variant: Variant, materials: THREE.Material[]): void {
  let seed = variant === 'rustic' ? 1201 : variant === 'crafted' ? 2303 : 3407;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = variant === 'crafted' ? 10 : 24;
  for (let i = 0; i < count; i++) {
    const x = (random() - .5) * .98;
    const z = (random() - .5) * .98;
    const r = variant === 'crafted' ? .009 + random() * .008 : .012 + random() * .018;
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), materials[i % materials.length]);
    pebble.position.set(x, .18 + random() * .045, z);
    pebble.scale.set(1.5, .45 + random() * .35, .9);
    pebble.rotation.set(random() * .3, random() * Math.PI, random() * .25);
    pebble.castShadow = true;
    group.add(pebble);
  }
  if (variant === 'crafted') {
    // Restrained, straight planting grooves make the layout feel cultivated.
    const grooveMat = new THREE.MeshStandardMaterial({ color: '#67472f', roughness: 1 });
    for (let i = -1; i <= 1; i++) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(.012, .006, .92), grooveMat);
      groove.position.set(i * .27, .198, 0);
      group.add(groove);
    }
  }
}

function makeLabel(name: string, subtitle: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = 'rgba(25, 43, 31, .88)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 144, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 210, 151, .8)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5e8c4';
  ctx.font = 'bold 42px Tahoma, Arial';
  ctx.fillText(name, 256, 68);
  ctx.fillStyle = '#c2cdb9';
  ctx.font = '24px Tahoma, Arial';
  ctx.fillText(subtitle, 256, 112);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(1.35, .42, 1);
  sprite.position.set(0, .76, 0);
  return sprite;
}

function buildVariant(variant: Variant, x: number, wood: THREE.Material,
  darkWood: THREE.Material, soilMaterials: THREE.Material[]): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, .02, 0);
  const base = new THREE.Mesh(
    rounded([1.39, .13, 1.39], .035),
    new THREE.MeshStandardMaterial({ color: '#65472f', roughness: 1 }),
  );
  base.position.y = .07;
  base.receiveShadow = true;
  group.add(base);

  const soil = new THREE.Mesh(makeSoil(variant),
    new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1 }));
  soil.position.y = 0;
  soil.castShadow = true;
  soil.receiveShadow = true;
  group.add(soil);

  addSoilDetails(group, variant, soilMaterials);
  addFrame(group, variant, wood, darkWood);

  const title = variant === 'rustic' ? 'مدل روستیک' : variant === 'crafted' ? 'مدل حرفه‌ای' : 'مدل ارگانیک';
  const sub = variant === 'rustic' ? 'چوب گرد و خاک برجسته' : variant === 'crafted' ? 'قاب دقیق و شیار منظم' : 'ساخت دست‌ساز و طبیعی';
  group.add(makeLabel(title, sub));
  return group;
}

/** Temporary visual gallery. It does not alter the production plot or grid data. */
export function createFarmingPlotVariantGallery(scene: THREE.Scene): FarmingPlots {
  scene.background = new THREE.Color(WORLD_PALETTE.atmosphere);
  scene.fog = new THREE.Fog(WORLD_PALETTE.atmosphere, WORLD_CONFIG.fog.near, WORLD_CONFIG.fog.far);
  addWorldLighting(scene);
  addTerrain(scene);

  const woodMap = woodTexture();
  const wood = new THREE.MeshStandardMaterial({ color: '#ffffff', map: woodMap, roughness: .88 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#795337', roughness: .96 });
  const soilMaterials = [
    new THREE.MeshStandardMaterial({ color: '#b88b60', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#79583b', roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: '#a77a50', roughness: 1 }),
  ];

  const gallery = new THREE.Group();
  scene.add(gallery);
  gallery.add(buildVariant('rustic', -2.05, wood, darkWood, soilMaterials));
  gallery.add(buildVariant('crafted', 0, wood, darkWood, soilMaterials));
  gallery.add(buildVariant('organic', 2.05, wood, darkWood, soilMaterials));

  return {
    hitAreas: [],
    setSelectedPlot: () => undefined,
    setPlotGridPosition: () => undefined,
  };
}
