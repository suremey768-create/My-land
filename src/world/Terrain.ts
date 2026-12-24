import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { WORLD_PALETTE } from '../core/WorldPalette';

/**
 * Creates the first complete parcel layout.
 * The central 7x7 starting area remains buildable; matching sections at
 * both ends are visible from the beginning but visually locked.
 */
function createParcelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context unavailable for parcel texture');

  context.fillStyle = '#829b6e';
  context.fillRect(0, 0, canvas.width, canvas.height);

  let seed = 42871;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Soft soil patches blend into the grass instead of forming a tiled pattern.
  for (let i = 0; i < 95; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const rx = 10 + random() * 48;
    const ry = 8 + random() * 42;
    context.beginPath();
    context.ellipse(x, y, rx, ry, random() * Math.PI, 0, Math.PI * 2);
    context.fillStyle = random() > 0.48
      ? 'rgba(126, 101, 68, 0.12)'
      : 'rgba(174, 177, 119, 0.10)';
    context.fill();
  }

  // Fine, low-contrast surface variation keeps the parcel from reading as flat color.
  for (let i = 0; i < 9000; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const size = 0.35 + random() * 1.25;
    context.fillStyle = random() > 0.5
      ? 'rgba(44, 75, 43, 0.10)'
      : 'rgba(238, 224, 174, 0.12)';
    context.fillRect(x, y, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addSurfaceLine(
  scene: THREE.Object3D,
  z: number,
  width: number,
  color: string,
  opacity: number,
): void {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-width / 2, -0.035, z),
    new THREE.Vector3(width / 2, -0.035, z),
  ]);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  scene.add(new THREE.Line(geometry, material));
}

/**
 * Builds the natural ground backdrop and the player's full rectangular land.
 * The land itself is flat; surrounding natural relief is added in a later pass.
 */
export function addTerrain(scene: THREE.Object3D): void {
  const { centerX, centerZ, landWidth, landDepth, initialGridCells } = WORLD_CONFIG.map;
  const tileSize = 0.8;
  const initialDepth = initialGridCells * tileSize;
  const lockedDepth = (landDepth - initialDepth) / 2;
  const landTexture = createParcelTexture();

  const surroundingGround = new THREE.Mesh(
    new THREE.PlaneGeometry(72, 72),
    new THREE.MeshStandardMaterial({
      color: '#78966a',
      roughness: 1,
    }),
  );
  surroundingGround.rotation.x = -Math.PI / 2;
  surroundingGround.position.set(centerX, -0.16, centerZ);
  surroundingGround.receiveShadow = true;
  scene.add(surroundingGround);

  const parcel = new THREE.Mesh(
    new THREE.PlaneGeometry(landWidth, landDepth),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: landTexture,
      roughness: 1,
    }),
  );
  parcel.rotation.x = -Math.PI / 2;
  parcel.position.set(centerX, -0.08, centerZ);
  parcel.receiveShadow = true;
  scene.add(parcel);

  const lockedMaterial = new THREE.MeshStandardMaterial({
    color: '#737c6d',
    map: landTexture,
    roughness: 1,
  });

  for (const direction of [-1, 1] as const) {
    const lockedSection = new THREE.Mesh(
      new THREE.PlaneGeometry(landWidth, lockedDepth),
      lockedMaterial,
    );
    lockedSection.rotation.x = -Math.PI / 2;
    lockedSection.position.set(
      centerX,
      -0.055,
      centerZ + direction * (initialDepth / 2 + lockedDepth / 2),
    );
    lockedSection.receiveShadow = true;
    scene.add(lockedSection);
  }

  // Thin surface markings distinguish the locked sections without adding walls or fences.
  const halfStart = initialDepth / 2;
  const halfLocked = lockedDepth / 2;
  for (const direction of [-1, 1] as const) {
    addSurfaceLine(scene, centerZ + direction * halfStart, landWidth, '#d7d0a6', 0.38);
    addSurfaceLine(scene, centerZ + direction * (halfStart + halfLocked), landWidth, '#d7d0a6', 0.20);
  }
}
