import * as THREE from 'three';
import { WORLD_CONFIG } from './core/WorldConfig';
import { createCameraController } from './camera/CameraController';
import { createWorld } from './world/World';
import './style.css';

const containerElement = document.querySelector<HTMLDivElement>('#game-container');
if (!containerElement) throw new Error('Missing #game-container');
const container: HTMLDivElement = containerElement;

const scene = new THREE.Scene();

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

const farmingPlots = createWorld(scene);
const cameraController = createCameraController(container, renderer.domElement, selectPlot);
const { camera } = cameraController;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function resize(): void {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  renderer.setSize(width, height, false);
  cameraController.resize();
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

document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
  button.addEventListener('click', () => {
    const plotIndex = Number(button.dataset.plot);
    if (Number.isFinite(plotIndex)) setSelectedPlot(plotIndex);
  });
});

function animate(): void {
  requestAnimationFrame(animate);
  // Keep the camera directly under pointer control; avoid visible drag lag.
  cameraController.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('beforeunload', () => {
  renderer.dispose();
});
