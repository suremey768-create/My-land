import * as THREE from 'three';
import { WORLD_CONFIG } from './core/WorldConfig';
import { INITIAL_PLOTS } from './core/PlotDefinitions';
import { restoreStoredAsset, storeWorldAsset, type AssetState } from './core/AssetSystem';
import { createCameraController } from './camera/CameraController';
import { createPlotSelection } from './selection/PlotSelection';
import { createAssetPlacementController } from './placement/AssetPlacementController';
import { createWorld } from './world/World';
import { createFarmingPlotVariantGallery } from './world/FarmingPlotVariants';
import './style.css';

const STORAGE_KEY = 'my-land.asset-state.v1';
const inventoryScreen = document.querySelector<HTMLElement>('#inventory-screen');
const openInventory = document.querySelector<HTMLButtonElement>('#open-inventory');
const closeInventory = document.querySelector<HTMLButtonElement>('#close-inventory');
const inventoryTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-inventory-tab]'));
const inventoryPanels = {
  seeds: document.querySelector<HTMLElement>('#seeds-panel'),
  fertilizers: document.querySelector<HTMLElement>('#fertilizers-panel'),
  plots: document.querySelector<HTMLElement>('#plots-panel'),
};
const storedPlotsList = document.querySelector<HTMLDivElement>('#stored-plots-list');
const storedPlotCount = document.querySelector<HTMLElement>('#stored-plot-count');

function showInventory(): void {
  if (!inventoryScreen) return;
  renderStoredPlots();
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

const defaultAssetState: AssetState = {
  assets: INITIAL_PLOTS.map((plot) => ({
    id: `plot-${plot.id}`,
    kind: 'plot',
    footprint: plot.footprint,
    location: { type: 'world', gridPosition: plot.gridPosition },
  })),
  inventory: { seeds: {} },
};

function loadAssetState(): AssetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultAssetState;
    const parsed = JSON.parse(raw) as AssetState;
    if (!Array.isArray(parsed.assets) || !parsed.inventory || !parsed.inventory.seeds) return defaultAssetState;
    const validIds = new Set(defaultAssetState.assets.map((asset) => asset.id));
    if (parsed.assets.length !== defaultAssetState.assets.length ||
      parsed.assets.some((asset) => !validIds.has(asset.id) ||
        (asset.location.type !== 'storage' && asset.location.type !== 'world'))) return defaultAssetState;
    return parsed;
  } catch {
    return defaultAssetState;
  }
}
let assetState: AssetState = loadAssetState();

function setAssetState(nextState: AssetState): void {
  assetState = nextState;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assetState));
  } catch (error) {
    console.error('Unable to persist asset state.', error);
  }
}

function renderStoredPlots(): void {
  if (!storedPlotsList) return;
  const stored = assetState.assets.filter((asset) => asset.kind === 'plot' && asset.location.type === 'storage');
  if (storedPlotCount) storedPlotCount.textContent = `${new Intl.NumberFormat('fa-IR').format(stored.length)} عدد`;
  if (stored.length === 0) {
    storedPlotsList.innerHTML = '<div class="storage-empty">هنوز پلاتی در انبار نیست.<br>از زمین، یک پلات را به این بخش منتقل کن.</div>';
    return;
  }
  storedPlotsList.innerHTML = stored.map((asset) => {
    const number = asset.id.replace('plot-', '');
    return `<article class="stored-plot-card">
      <div class="stored-plot-preview" role="img" aria-label="نمای پلات کشاورزی با قاب چوب بلوط عسلی و خاک آماده کشت">
        <svg viewBox="0 0 180 112" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="plot-wood-${number}" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#d6a66c"/><stop offset=".55" stop-color="#b9824e"/><stop offset="1" stop-color="#875832"/>
            </linearGradient>
            <linearGradient id="plot-soil-${number}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#9b7049"/><stop offset="1" stop-color="#684a32"/>
            </linearGradient>
          </defs>
          <path d="M90 9 164 44 90 82 16 44Z" fill="#0b1710" opacity=".35" transform="translate(0 7)"/>
          <path d="M90 7 164 42 90 79 16 42Z" fill="url(#plot-wood-${number})" stroke="#e0b77d" stroke-width="2"/>
          <path d="M16 42 90 79 90 96 16 58Z" fill="#80532f"/>
          <path d="M164 42 90 79 90 96 164 58Z" fill="#694326"/>
          <path d="M25 42 90 11 155 42 90 74Z" fill="url(#plot-soil-${number})" stroke="#e0b77d" stroke-width="3"/>
          <path d="M34 42 90 16 146 42 90 68Z" fill="#876044" opacity=".85"/>
          <g fill="none" stroke="#c49a6b" stroke-width="3" stroke-linecap="round" opacity=".8">
            <path d="M49 38 90 19 131 38"/><path d="M43 45 90 67 137 45"/>
            <path d="M60 32 90 46 120 32"/><path d="M53 49 90 31 127 49"/>
          </g>
          <path d="M16 42 25 38 34 42 25 47Z" fill="#e2b77c"/>
          <path d="M155 42 164 38 164 46 155 50Z" fill="#80532f"/>
          <path d="M90 79 99 75 99 92 90 96Z" fill="#583b27"/>
          <path d="M16 58 25 62 25 54 16 50Z" fill="#a87545"/>
        </svg>
      </div>
      <div class="stored-plot-info">
        <div><strong>پلات کشاورزی شماره ${number}</strong><small>ذخیره‌شده · آمادهٔ بازگشت به زمین</small></div>
      </div>
      <button class="restore-plot" type="button" data-restore-plot="${asset.id}">بازگرداندن به زمین</button>
    </article>`;
  }).join('');
}

storedPlotsList?.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement) || !target.dataset.restorePlot) return;
  const assetId = target.dataset.restorePlot;
  let result: { state: AssetState; position: { x: number; z: number } } | null = null;
  for (let z = 0; z <= 6 && !result; z++) {
    for (let x = 0; x <= 7 && !result; x++) {
      const attempt = restoreStoredAsset(assetState, assetId, { x, z });
      if (attempt.ok) result = { state: attempt.state, position: { x, z } };
    }
  }
  if (!result) {
    target.textContent = 'زمین جا ندارد';
    target.disabled = true;
    return;
  }
  setAssetState(result.state);
  const match = /^plot-(\d+)$/.exec(assetId);
  if (match) {
    const plotIndex = Number(match[1]);
    farmingPlots.setPlotGridPosition(plotIndex, result.position);
    farmingPlots.setPlotVisible(plotIndex, true);
  }
  renderStoredPlots();
});

INITIAL_PLOTS.forEach(({ id }) => {
  const asset = assetState.assets.find((item) => item.id === `plot-${id}`);
  farmingPlots.setPlotVisible(id, asset?.location.type !== 'storage');
});

placement = createAssetPlacementController({
  canvas: renderer.domElement,
  camera,
  scene,
  getState: () => assetState,
  setState: setAssetState,
  getSelectedAssetId: selection.getSelectedAssetId,
  getAssetIdAt: selection.getAssetIdAt,
  selectAsset: selection.selectAsset,
  moveVisual: (assetId, position) => {
    const match = /^plot-(\d+)$/.exec(assetId);
    if (match) farmingPlots.setPlotGridPosition(Number(match[1]), position);
  },
  storeAsset: (assetId) => {
    const result = storeWorldAsset(assetState, assetId);
    if (!result.ok) return false;
    setAssetState(result.state);
    const match = /^plot-(\d+)$/.exec(assetId);
    if (match) {
      farmingPlots.setPlotVisible(Number(match[1]), false);
      selection.setSelectedPlot(null);
    }
    renderStoredPlots();
    return true;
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
