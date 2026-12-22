import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WORLD_PALETTE } from '../core/WorldPalette';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { addWorldLighting } from './Lighting';
import { addTerrain } from './Terrain';
import type { FarmingPlots } from './FarmingPlots';

const TEST_ASSET = {
  file: 'plot_level_01_v043.glb',
  name: 'پلات کشاورزی · سطح ۱',
  subtitle: 'بلوط عسلی · نسخه ۰٫۴٫۳',
} as const;

function makeLabel(name: string, subtitle: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = 'rgba(25, 43, 31, .9)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 144, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 210, 151, .85)';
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
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  }));
  sprite.scale.set(1.75, 0.55, 1);
  sprite.position.set(0, 1.0, 0);
  return sprite;
}

/**
 * Temporary in-game validation scene for the latest standalone farming plot.
 * Production plot geometry, placement data, and interaction remain untouched.
 */
export function createFarmingPlotVariantGallery(scene: THREE.Scene): FarmingPlots {
  scene.background = new THREE.Color(WORLD_PALETTE.atmosphere);
  scene.fog = new THREE.Fog(WORLD_PALETTE.atmosphere, WORLD_CONFIG.fog.near, WORLD_CONFIG.fog.far);
  addWorldLighting(scene);
  addTerrain(scene);

  const gallery = new THREE.Group();
  scene.add(gallery);
  const loader = new GLTFLoader();

  loader.load(
    `/assets/farming-plots/${TEST_ASSET.file}`,
    (gltf) => {
      const model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const footprint = Math.max(size.x, size.z);
      if (!Number.isFinite(footprint) || footprint <= 0) {
        console.error(`Invalid farming plot GLB bounds: ${TEST_ASSET.file}`);
        return;
      }

      // Match the existing 2×2 logical plot footprint in the game world.
      model.scale.setScalar(1.44 / footprint);
      model.updateMatrixWorld(true);
      const scaledBounds = new THREE.Box3().setFromObject(model);
      model.position.x -= (scaledBounds.min.x + scaledBounds.max.x) / 2;
      model.position.z -= (scaledBounds.min.z + scaledBounds.max.z) / 2;
      model.position.y -= scaledBounds.min.y;

      model.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.castShadow = true;
        object.receiveShadow = true;
      });

      gallery.add(model);
      gallery.add(makeLabel(TEST_ASSET.name, TEST_ASSET.subtitle));
    },
    undefined,
    (error) => {
      console.error(
        `Unable to load ${TEST_ASSET.file}. Copy the generated GLB into public/assets/farming-plots/.`,
        error,
      );
      const sceneHint = document.querySelector<HTMLElement>('#scene-hint');
      if (sceneHint) sceneHint.textContent = 'فایل پلات v0.4.3 پیدا نشد؛ مسیر فایل را بررسی کنید.';
    },
  );

  return {
    hitAreas: [],
    setSelectedPlot: () => undefined,
    setPlotGridPosition: () => undefined,
    setPlotVisible: () => undefined,
  };
}
