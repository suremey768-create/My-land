import * as THREE from 'three';
import { WORLD_CONFIG } from './core/WorldConfig';
import { WORLD_PALETTE } from './core/WorldPalette';
import { addWorldLighting } from './world/Lighting';
import { addTerrain } from './world/Terrain';
import { createFarmingPlots } from './world/FarmingPlots';
import { addDecorativeVegetation } from './world/Environment';
import './style.css';

const containerElement = document.querySelector<HTMLDivElement>('#game-container');
if (!containerElement) throw new Error('Missing #game-container');
const container: HTMLDivElement = containerElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(WORLD_PALETTE.atmosphere);
scene.fog = new THREE.Fog(
  WORLD_PALETTE.atmosphere,
  WORLD_CONFIG.fog.near,
  WORLD_CONFIG.fog.far,
);

const renderer = new THREE.WebGLRenderer({
  antialias: WORLD_CONFIG.renderer.antialias,
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, WORLD_CONFIG.renderer.maxPixelRatio));
renderer.shadowMap.enabled = WORLD_CONFIG.renderer.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = WORLD_CONFIG.renderer.exposure;
container.appendChild(renderer.domElement);

const aspect = () => container.clientWidth / Math.max(container.clientHeight, 1);
const frustumSize = WORLD_CONFIG.camera.frustumSize;
const camera = new THREE.OrthographicCamera(
  (-frustumSize * aspect()) / 2,
  (frustumSize * aspect()) / 2,
  frustumSize / 2,
  -frustumSize / 2,
  0.1,
  100,
);
const cameraTarget = new THREE.Vector3(0, 0, 0);
const cameraOffset = new THREE.Vector3(10, 12, 10);
camera.position.copy(cameraTarget).add(cameraOffset);
camera.lookAt(cameraTarget);

addWorldLighting(scene);

addTerrain(scene);
const farmingPlots = createFarmingPlots(scene);
addDecorativeVegetation(scene);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let dragging = false;
let moved = false;
let lastX = 0;
let lastY = 0;
let pinchDistance = 0;
let isPinching = false;
let zoom = 1;
const targetPan = new THREE.Vector3();
const currentPan = new THREE.Vector3();

function updateCamera(): void {
  const target = cameraTarget.clone().add(currentPan);
  camera.position.copy(target).add(cameraOffset);
  camera.zoom = zoom;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}

function resize(): void {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  renderer.setSize(width, height, false);
  const ratio = width / height;
  camera.left = (-frustumSize * ratio) / 2;
  camera.right = (frustumSize * ratio) / 2;
  camera.top = frustumSize / 2;
  camera.bottom = -frustumSize / 2;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(container);
resize();

function setSelectedPlot(plotIndex: number): void {
  farmingPlots.setSelectedPlot(plotIndex);

  // Keep the 3D world and the bottom-panel cards in the same selection state.
  document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
    const isSelected = Number(button.dataset.plot) === plotIndex;
    button.classList.toggle('is-selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });
}

function selectPlot(clientX: number, clientY: number): void {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(farmingPlots.hitAreas, false)[0];
  if (!hit) return;
  const plotIndex = Number(hit.object.userData.plotIndex);
  if (Number.isFinite(plotIndex)) setSelectedPlot(plotIndex);
}

function pointerDown(event: PointerEvent): void {
  dragging = true;
  moved = false;
  lastX = event.clientX;
  lastY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
}
function pointerMove(event: PointerEvent): void {
  if (!dragging || isPinching) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  if (moved) {
    // Convert screen-space mouse movement into the camera's ground-plane axes.
    // This keeps dragging aligned with the isometric view instead of world X/Z.
    camera.updateMatrixWorld();

    const cameraRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const cameraUpOnGround = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    cameraUpOnGround.y = 0;

    const worldUnitsPerPixel = (frustumSize / zoom) / Math.max(container.clientHeight, 1);

    // Move the camera opposite to the pointer so the world follows the drag.
    targetPan.addScaledVector(cameraRight, -dx * worldUnitsPerPixel);
    targetPan.addScaledVector(
      cameraUpOnGround,
      (dy * worldUnitsPerPixel) / Math.max(cameraUpOnGround.lengthSq(), 0.001),
    );
  }
  lastX = event.clientX;
  lastY = event.clientY;
}
function pointerUp(event: PointerEvent): void {
  if (!moved) selectPlot(event.clientX, event.clientY);
  dragging = false;
  if (renderer.domElement.hasPointerCapture(event.pointerId)) {
    renderer.domElement.releasePointerCapture(event.pointerId);
  }
}

renderer.domElement.addEventListener('pointerdown', pointerDown);
renderer.domElement.addEventListener('pointermove', pointerMove);
renderer.domElement.addEventListener('pointerup', pointerUp);
renderer.domElement.addEventListener('pointercancel', () => { dragging = false; });
renderer.domElement.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoom = THREE.MathUtils.clamp(zoom * (event.deltaY > 0 ? 0.92 : 1.08), WORLD_CONFIG.camera.minZoom, WORLD_CONFIG.camera.maxZoom);
}, { passive: false });

renderer.domElement.addEventListener('touchstart', (event) => {
  if (event.touches.length === 2) {
    isPinching = true;
    pinchDistance = Math.hypot(
      event.touches[0].clientX - event.touches[1].clientX,
      event.touches[0].clientY - event.touches[1].clientY,
    );
  }
}, { passive: true });
renderer.domElement.addEventListener('touchmove', (event) => {
  if (event.touches.length !== 2 || pinchDistance === 0) return;
  const nextDistance = Math.hypot(
    event.touches[0].clientX - event.touches[1].clientX,
    event.touches[0].clientY - event.touches[1].clientY,
  );
  zoom = THREE.MathUtils.clamp(zoom * (nextDistance / pinchDistance), WORLD_CONFIG.camera.minZoom, WORLD_CONFIG.camera.maxZoom);
  pinchDistance = nextDistance;
}, { passive: true });
renderer.domElement.addEventListener('touchend', (event) => {
  if (event.touches.length < 2) {
    pinchDistance = 0;
    isPinching = false;
  }
});

document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
  button.addEventListener('click', () => {
    const plotIndex = Number(button.dataset.plot);
    if (Number.isFinite(plotIndex)) setSelectedPlot(plotIndex);
  });
});

function animate(): void {
  requestAnimationFrame(animate);
  // Keep the camera directly under pointer control; avoid visible drag lag.
  currentPan.copy(targetPan);
  updateCamera();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('beforeunload', () => {
  renderer.dispose();
});
