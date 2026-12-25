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
  texture.repeat.set(12, 12);
  texture.anisotropy = 4;
  return texture;
}

export function addTerrain(scene: THREE.Object3D): void {
  const { centerX, centerZ, landWidth, landDepth } = WORLD_CONFIG.map;
  const grassTexture = createGrassTexture();

  // Keep the scenic footprint close to the playable land. The old 120x120 meadow
  // made the actual play area look like a tiny island in an oversized empty map.
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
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
    new THREE.MeshStandardMaterial({ color: '#b3c58b', map: grassTexture, roughness: 1 }),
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

}
