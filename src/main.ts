import * as THREE from 'three';
import { WORLD_CONFIG } from './core/WorldConfig';
import { INITIAL_PLOTS } from './core/PlotDefinitions';
import type { AssetState } from './core/AssetSystem';
import { createCameraController } from './camera/CameraController';
import { createPlotSelection } from './selection/PlotSelection';
import { createAssetPlacementController } from './placement/AssetPlacementController';
import { createWorld } from './world/World';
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
