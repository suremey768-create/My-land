import * as THREE from 'three';
import { WORLD_CONFIG } from './core/WorldConfig';
import { INITIAL_PLOTS } from './core/PlotDefinitions';
import type { AssetState } from './core/AssetSystem';
import { createCameraController } from './camera/CameraController';
import { createPlotSelection } from './selection/PlotSelection';
import { createAssetPlacementController } from './placement/AssetPlacementController';
import { createWorld } from './world/World';
import { createFarmingPlotVariantGallery } from './world/FarmingPlotVariants';
import './style.css';

const inventoryScreen = document.querySelector<HTMLElement>('#inventory-screen');
const openInventory = document.querySelector<HTMLButtonElement>('#open-inventory');
const closeInventory = document.querySelector<HTMLButtonElement>('#close-inventory');
const inventoryTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-inventory-tab]'));
const inventoryPanels = {
  seeds: document.querySelector<HTMLElement>('#seeds-panel'),
  fertilizers: document.querySelector<HTMLElement>('#fertilizers-panel'),
};

function showInventory(): void {
  if (!inventoryScreen) return;
  inventoryScreen.hidden = false;
  document.body.style.overflow = 'hidden';
  closeInventory?.focus();
}
function hideInventory(): void {
  if (!inventoryScreen) return;
  inventoryScreen.hidden = true;
  document.body.style.overflow = '';
  openInventory?.focus();
}
openInventory?.addEventListener('click', showInventory);
closeInventory?.addEventListener('click', hideInventory);
inventoryTabs.forEach((tab) => tab.addEventListener('click', () => {
  const selected = tab.dataset.inventoryTab as keyof typeof inventoryPanels;
  inventoryTabs.forEach((item) => {
    const active = item === tab;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-selected', String(active));
  });
  Object.entries(inventoryPanels).forEach(([key, panel]) => {
    if (panel) panel.hidden = key !== selected;
  });
}));
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && inventoryScreen && !inventoryScreen.hidden) hideInventory();
});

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

const showPlotVariants = new URLSearchParams(window.location.search).has('plot-variants');
const farmingPlots = showPlotVariants
  ? createFarmingPlotVariantGallery(scene)
  : createWorld(scene);
if (showPlotVariants) {
  const sceneLabel = document.querySelector<HTMLElement>('.scene-label span:last-child');
  const sceneHint = document.querySelector<HTMLElement>('#scene-hint');
  if (sceneLabel) sceneLabel.textContent = 'مقایسه سه مدل پلات';
  if (sceneHint) sceneHint.textContent = 'از چپ به راست: روستیک · حرفه‌ای · ارگانیک';
}
let placement: ReturnType<typeof createAssetPlacementController> | undefined;
let onCanvasTap = (_x: number, _y: number): void => {};
const cameraController = createCameraController(
  container,
  renderer.domElement,
  (x, y) => onCanvasTap(x, y),
  () => !placement?.isActive() && !placement?.isHolding(),
);
const { camera } = cameraController;
const selection = createPlotSelection(renderer.domElement, camera, farmingPlots);

let assetState: AssetState = {
  assets: INITIAL_PLOTS.map((plot) => ({
    id: `plot-${plot.id}`,
    kind: 'plot',
    footprint: plot.footprint,
    location: { type: 'world', gridPosition: plot.gridPosition },
  })),
  inventory: { seeds: {} },
};

placement = createAssetPlacementController({
  canvas: renderer.domElement,
  camera,
  scene,
  getState: () => assetState,
  setState: (nextState) => { assetState = nextState; },
  getSelectedAssetId: selection.getSelectedAssetId,
  getAssetIdAt: selection.getAssetIdAt,
  selectAsset: selection.selectAsset,
  moveVisual: (assetId, position) => {
    const match = /^plot-(\d+)$/.exec(assetId);
    if (match) farmingPlots.setPlotGridPosition(Number(match[1]), position);
  },
});
onCanvasTap = (x, y) => {
  if (!placement?.handleTap(x, y)) selection.selectPlot(x, y);
};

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
  placement?.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('beforeunload', () => renderer.dispose());
