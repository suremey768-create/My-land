import * as THREE from 'three';
import { WORLD_CONFIG } from './core/WorldConfig';
import { createCameraController } from './camera/CameraController';
import { createPlotSelection } from './selection/PlotSelection';
import { createWorld } from './world/World';
import { createPlotMovement } from './selection/PlotMovement';
import './style.css';

const containerElement = document.querySelector<HTMLDivElement>('#game-container');
if (!containerElement) throw new Error('Missing #game-container');
const container: HTMLDivElement = containerElement;
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: WORLD_CONFIG.renderer.antialias, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, WORLD_CONFIG.renderer.maxPixelRatio));
renderer.shadowMap.enabled = WORLD_CONFIG.renderer.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = WORLD_CONFIG.renderer.exposure;
container.appendChild(renderer.domElement);

const farmingPlots = createWorld(scene);
const cameraController = createCameraController(container, renderer.domElement, (x, y) => {
  if (!movement.handleTap(x, y)) selection.selectPlot(x, y);
});
const { camera } = cameraController;
const selection = createPlotSelection(renderer.domElement, camera, farmingPlots);
const movement = createPlotMovement(
  renderer.domElement,
  camera,
  scene,
  farmingPlots,
  selection.getSelectedPlot,
  selection.setSelectedPlot,
);

function resize(): void {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  renderer.setSize(width, height, false);
  cameraController.resize();
}
new ResizeObserver(resize).observe(container);
resize();

function animate(): void {
  requestAnimationFrame(animate);
  cameraController.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('beforeunload', () => renderer.dispose());
