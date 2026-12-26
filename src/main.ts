import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WORLD_CONFIG } from './core/WorldConfig';
import { INITIAL_PLOTS } from './core/PlotDefinitions';
import { isFootprintWithinWorldBounds } from './core/GridSystem';
import { extractIronOre, storeWorldAsset, type AssetState } from './core/AssetSystem';
import { createIronMineWorldSystem, MINE_FOOTPRINT } from './world/IronMine';
import { createCameraController } from './camera/CameraController';
import { createPlotSelection } from './selection/PlotSelection';
import { createAssetPlacementController } from './placement/AssetPlacementController';
import { createEnvironmentEditor } from './placement/EnvironmentEditor';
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
  mines: document.querySelector<HTMLElement>('#mines-panel'),
};
const storedPlotsList = document.querySelector<HTMLDivElement>('#stored-plots-list');
const storedPlotCount = document.querySelector<HTMLElement>('#stored-plot-count');
const storedMinesList = document.querySelector<HTMLDivElement>('#stored-mines-list');
const storedMineCount = document.querySelector<HTMLElement>('#stored-mine-count');
const inventoryIronOreTotal = document.querySelector<HTMLElement>('#inventory-iron-ore-total');
const minePanel = document.querySelector<HTMLElement>('#mine-panel');
const mineRemaining = document.querySelector<HTMLElement>('#mine-remaining');
const ironOreTotal = document.querySelector<HTMLElement>('#iron-ore-total');
const extractMineButton = document.querySelector<HTMLButtonElement>('#extract-iron-ore');
const plotPreviewLoader = new GLTFLoader();
const plotPreviewCache = new Map<number, Promise<string | null>>();
let plotPreviewRenderer: THREE.WebGLRenderer | undefined;
let plotPreviewScene: THREE.Scene | undefined;
let plotPreviewCamera: THREE.PerspectiveCamera | undefined;
let plotPreviewModel: THREE.Object3D | undefined;

function getPlotPreview(level: number): Promise<string | null> {
  const cached = plotPreviewCache.get(level);
  if (cached) return cached;
  const task = new Promise<string | null>((resolve) => {
    const levelCode = String(level).padStart(2, '0');
    const modelPath = '/assets/farming-plots/plot_level_' + levelCode + '_v043.glb';
    plotPreviewLoader.load(modelPath, (gltf) => {
      try {
        if (!plotPreviewRenderer) {
          plotPreviewRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
          plotPreviewRenderer.setPixelRatio(1);
          plotPreviewRenderer.setSize(360, 220, false);
          plotPreviewRenderer.outputColorSpace = THREE.SRGBColorSpace;
          plotPreviewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
          plotPreviewRenderer.toneMappingExposure = 1.15;
          plotPreviewScene = new THREE.Scene();
          plotPreviewScene.add(new THREE.HemisphereLight(0xffffff, 0x59432f, 2.1));
          const keyLight = new THREE.DirectionalLight(0xffedcf, 3.2);
          keyLight.position.set(3, 6, 4);
          plotPreviewScene.add(keyLight);
          plotPreviewCamera = new THREE.PerspectiveCamera(32, 360 / 220, 0.01, 100);
        }
        if (!plotPreviewRenderer || !plotPreviewScene || !plotPreviewCamera) { resolve(null); return; }
        if (plotPreviewModel) plotPreviewScene.remove(plotPreviewModel);
        plotPreviewModel = gltf.scene.clone(true);
        const bounds = new THREE.Box3().setFromObject(plotPreviewModel);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        const radius = Math.max(size.length() * 0.5, 0.5);
        plotPreviewModel.position.sub(center);
        plotPreviewScene.add(plotPreviewModel);
        plotPreviewCamera.position.set(radius * 2.5, radius * 2.1, radius * 2.8);
        plotPreviewCamera.lookAt(0, 0, 0);
        plotPreviewCamera.near = Math.max(0.01, radius / 100);
        plotPreviewCamera.far = radius * 20;
        plotPreviewCamera.updateProjectionMatrix();
        plotPreviewRenderer.render(plotPreviewScene, plotPreviewCamera);
        resolve(plotPreviewRenderer.domElement.toDataURL('image/png'));
      } catch (error) {
        console.error('Unable to render plot level ' + level + ' preview.', error);
        resolve(null);
      }
    }, undefined, (error) => {
      console.error('Unable to load plot level ' + level + ' preview: ' + modelPath, error);
      resolve(null);
    });
  });
  plotPreviewCache.set(level, task);
  return task;
}

function hydratePlotPreviews(): void {
  if (!storedPlotsList) return;
  storedPlotsList.querySelectorAll<HTMLImageElement>('[data-plot-preview]').forEach((image) => {
    const level = Number(image.dataset.plotPreview);
    void getPlotPreview(level).then((src) => {
      if (src && image.isConnected) image.src = src;
    });
  });
}

// Mobile inventory sheet: drag the handle to expand or collapse.
const inventorySheet = inventoryScreen?.querySelector<HTMLElement>('.inventory-sheet');
if (inventorySheet && inventoryScreen) {
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'inventory-resize-handle';
  handle.setAttribute('aria-label', 'باز و بسته کردن ارتفاع انبار');
  handle.setAttribute('aria-expanded', 'false');
  inventorySheet.prepend(handle);
  let startY = 0;
  let dragging = false;
  let moved = false;
  let initialHeight = 0;
  const setExpanded = (expanded: boolean) => {
    inventorySheet.classList.toggle('is-expanded', expanded);
    handle.setAttribute('aria-expanded', String(expanded));
  };
  handle.addEventListener('pointerdown', (event) => {
    startY = event.clientY;
    initialHeight = inventorySheet.getBoundingClientRect().height;
    dragging = true;
    moved = false;
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const delta = startY - event.clientY;
    if (Math.abs(delta) > 5) moved = true;
    if (moved) {
      inventorySheet.classList.add('is-dragging');
      const available = inventoryScreen.clientHeight;
      inventorySheet.style.height = Math.max(available * .35, Math.min(available * .75, initialHeight + delta)) + 'px';
    }
  });
  const finish = () => {
    if (!dragging) return;
    dragging = false;
    if (moved) {
      const height = inventorySheet.getBoundingClientRect().height;
      setExpanded(height > inventoryScreen.clientHeight * .55);
    }
    inventorySheet.style.height = '';
    inventorySheet.classList.remove('is-dragging');
  };
  handle.addEventListener('pointerup', finish);
  handle.addEventListener('pointercancel', finish);
  handle.addEventListener('click', () => {
    if (moved) { moved = false; return; }
    setExpanded(!inventorySheet.classList.contains('is-expanded'));
  });
  inventoryScreen.addEventListener('click', (event) => {
    if (event.target === inventoryScreen) hideInventory();
  });
}

function showInventory(): void {
  if (!inventoryScreen) return;
  inventorySheet?.classList.remove('is-expanded');
  inventorySheet?.querySelector('.inventory-resize-handle')?.setAttribute('aria-expanded', 'false');
  renderStoredPlots();
  renderStoredMines();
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
let environmentEditor: ReturnType<typeof createEnvironmentEditor> | undefined;
let ironMine: ReturnType<typeof createIronMineWorldSystem> | undefined;
let onCanvasTap = (_x: number, _y: number): void => {};
const cameraController = createCameraController(
  container,
  renderer.domElement,
  (x, y) => onCanvasTap(x, y),
  () => !placement?.isActive() && !placement?.isHolding() && (environmentEditor?.canPan() ?? true),
);
const { camera } = cameraController;
// Size the drawing buffer before the first animation frame.
resize();
const cameraRotateButton = document.createElement('button');
cameraRotateButton.type = 'button';
cameraRotateButton.className = 'camera-rotate-toggle';
cameraRotateButton.textContent = '↻ چرخش دوربین';
cameraRotateButton.setAttribute('aria-pressed', 'false');
const cameraHint = document.querySelector<HTMLElement>('#scene-hint');
const defaultCameraHint = cameraHint?.textContent ?? '';
cameraRotateButton.setAttribute('aria-label', 'فعال‌سازی چرخش آزاد دوربین');
cameraRotateButton.addEventListener('click', () => {
  const enabled = !cameraController.isRotationMode();
  cameraController.setRotationMode(enabled);
  cameraRotateButton.classList.toggle('is-active', enabled);
  cameraRotateButton.textContent = enabled ? '× پایان چرخش' : '↻ چرخش دوربین';
  cameraRotateButton.setAttribute('aria-pressed', String(enabled));
  if (cameraHint) cameraHint.textContent = enabled
    ? 'برای چرخش آزاد، صفحه را بکش · برای زوم، دو انگشت'
    : defaultCameraHint;
  cameraRotateButton.setAttribute('aria-label', enabled ? 'پایان چرخش دوربین' : 'فعال‌سازی چرخش آزاد دوربین');
});
container.appendChild(cameraRotateButton);

// Start rendering before optional gameplay/editor systems are initialized.
// A failure in any later subsystem must not leave only the green scene background.
const animationClock = new THREE.Clock();
function animate(): void {
  requestAnimationFrame(animate);
  const deltaSeconds = animationClock.getDelta();
  cameraController.update();
  placement?.update();
  environmentEditor?.update();
  ironMine?.update(deltaSeconds);
  renderer.render(scene, camera);
}
animate();

try {
  environmentEditor = createEnvironmentEditor(scene, camera, renderer.domElement);
} catch (error) {
  console.error('Environment editor initialization failed; keeping the world renderer active.', error);
}
try {
  ironMine = createIronMineWorldSystem(scene);
} catch (error) {
  console.error('Iron mine initialization failed; keeping the world renderer active.', error);
}
const selection = createPlotSelection(renderer.domElement, camera, farmingPlots, ironMine);

const defaultAssetState: AssetState = {
  assets: [
    ...INITIAL_PLOTS.map((plot) => ({ id: `plot-${plot.id}`, kind: 'plot' as const, footprint: plot.footprint, location: { type: 'world' as const, gridPosition: plot.gridPosition }, level: 1 })),
    { id: 'mine-1', kind: 'mine' as const, footprint: MINE_FOOTPRINT, location: { type: 'storage' as const }, level: 1, mine: { resource: 'ironOre' as const, remainingOre: 1200, extractionLevel: 1 } },
  ],
  inventory: { seeds: {}, ironOre: 0 },
};

function loadAssetState(): AssetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultAssetState;
    const parsed = JSON.parse(raw) as AssetState;
    if (!Array.isArray(parsed.assets) || !parsed.inventory || !parsed.inventory.seeds) return defaultAssetState;
    if (parsed.assets.some((asset) => !asset.id || !asset.footprint || (asset.location.type !== 'storage' && asset.location.type !== 'world'))) return defaultAssetState;
    const mergedAssets = [...parsed.assets];
    for (const fallback of defaultAssetState.assets) if (!mergedAssets.some((asset) => asset.id === fallback.id)) mergedAssets.push(fallback);
    const mine = mergedAssets.find((asset) => asset.id === 'mine-1');
    if (mine) {
      // Migrate saved mines to the current footprint without changing their grid anchor.
      mine.footprint = MINE_FOOTPRINT;
      if (mine.kind !== 'mine' || !mine.mine) Object.assign(mine, { kind: 'mine', footprint: MINE_FOOTPRINT, mine: { resource: 'ironOre', remainingOre: 1200, extractionLevel: 1 } });
    }
    return { assets: mergedAssets, inventory: { seeds: parsed.inventory.seeds, ironOre: Number.isFinite(parsed.inventory.ironOre) ? Math.max(0, parsed.inventory.ironOre) : 0 } };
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
  if (storedPlotCount) storedPlotCount.textContent = new Intl.NumberFormat('fa-IR').format(stored.length) + ' عدد';
  if (stored.length === 0) {
    storedPlotsList.innerHTML = '<div class="storage-empty">انبار پلات خالی است.</div>';
    return;
  }
  const groups = new Map<number, typeof stored>();
  for (const asset of stored) {
    const level = asset.level ?? 1;
    const group = groups.get(level) ?? [];
    group.push(asset);
    groups.set(level, group);
  }
  storedPlotsList.innerHTML = Array.from(groups.entries()).map(([level, group]) => {
    const count = new Intl.NumberFormat('fa-IR').format(group.length);
    return '<button type="button" class="stored-plot-card" data-restore-plot="' + group[0].id + '" aria-label="پلات سطح ' + level + '، تعداد ' + count + '">' +
      '<div class="stored-plot-preview"><img data-plot-preview="' + level + '" alt="پلات کشاورزی سطح ' + level + '" /></div>' +
      '<span class="stored-item-count">× ' + count + '</span></button>';
  }).join('');
  hydratePlotPreviews();
}

function renderStoredMines(): void {
  if (!storedMinesList) return;
  const stored = assetState.assets.filter((asset) => asset.kind === 'mine' && asset.location.type === 'storage');
  if (storedMineCount) storedMineCount.textContent = new Intl.NumberFormat('fa-IR').format(stored.length) + ' عدد';
  if (inventoryIronOreTotal) inventoryIronOreTotal.textContent = new Intl.NumberFormat('fa-IR').format(assetState.inventory.ironOre);
  storedMinesList.innerHTML = stored.length
    ? stored.map((asset) => '<button type="button" class="stored-mine-card" data-restore-mine="' + asset.id + '"><strong>معدن سنگ‌آهن</strong><span>سطح ' + (asset.level ?? 1) + '</span><small>ذخیره باقی‌مانده: ' + new Intl.NumberFormat('fa-IR').format(asset.mine?.remainingOre ?? 0) + '</small><b>قرار دادن در زمین</b></button>').join('')
    : '<div class="storage-empty">معدنی در انبار نیست.</div>';
}

function updateMinePanel(): void {
  const mine = assetState.assets.find((asset) => asset.id === 'mine-1');
  const active = selection.getSelectedAssetId() === 'mine-1' && mine?.location.type === 'world';
  if (minePanel) minePanel.hidden = !active;
  if (mineRemaining) mineRemaining.textContent = new Intl.NumberFormat('fa-IR').format(mine?.mine?.remainingOre ?? 0);
  if (ironOreTotal) ironOreTotal.textContent = new Intl.NumberFormat('fa-IR').format(assetState.inventory.ironOre);
  if (extractMineButton) extractMineButton.disabled = !active || (mine?.mine?.remainingOre ?? 0) <= 0;
}

storedMinesList?.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLButtonElement>('[data-restore-mine]');
  if (!button?.dataset.restoreMine || !placement) return;
  hideInventory();
  placement.startRestore(button.dataset.restoreMine);
});

extractMineButton?.addEventListener('click', () => {
  const result = extractIronOre(assetState, 'mine-1');
  if (!result.ok) return;
  setAssetState(result.state);
  renderStoredMines();
  updateMinePanel();
});

storedPlotsList?.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLButtonElement>('[data-restore-plot]');
  if (!button?.dataset.restorePlot || !placement) return;
  const asset = assetState.assets.find((item) => item.id === button.dataset.restorePlot);
  if (!asset || asset.location.type !== 'storage') return;
  hideInventory();
  placement.startRestore(asset.id);
});

INITIAL_PLOTS.forEach(({ id }) => {
  const asset = assetState.assets.find((item) => item.id === `plot-${id}`);
  farmingPlots.setPlotVisible(id, asset?.location.type !== 'storage');
});
const mineAsset = assetState.assets.find((item) => item.id === 'mine-1');
ironMine?.setVisible(mineAsset?.location.type === 'world');
if (mineAsset?.location.type === 'world') ironMine?.setGridPosition(mineAsset.location.gridPosition);

placement = createAssetPlacementController({
  canvas: renderer.domElement,
  camera,
  scene,
  getState: () => assetState,
  isWithinBounds: isFootprintWithinWorldBounds,
  setState: setAssetState,
  getSelectedAssetId: selection.getSelectedAssetId,
  getAssetIdAt: selection.getAssetIdAt,
  selectAsset: selection.selectAsset,
  moveVisual: (assetId, position) => {
    const match = /^plot-(\d+)$/.exec(assetId);
    if (match) {
      farmingPlots.setPlotGridPosition(Number(match[1]), position);
      farmingPlots.setPlotVisible(Number(match[1]), true);
    } else if (assetId === 'mine-1') {
      ironMine?.setGridPosition(position);
      ironMine?.setVisible(true);
    }
  },
  storeAsset: (assetId) => {
    const result = storeWorldAsset(assetState, assetId);
    if (!result.ok) return false;
    setAssetState(result.state);
    const match = /^plot-(\d+)$/.exec(assetId);
    if (match) farmingPlots.setPlotVisible(Number(match[1]), false);
    if (assetId === 'mine-1') ironMine?.setVisible(false);
    selection.setSelectedPlot(null);
    renderStoredPlots();
    renderStoredMines();
    updateMinePanel();
    return true;
  },
});
onCanvasTap = (x, y) => {
  if (environmentEditor?.handleTap(x, y)) return;
  if (!placement?.handleTap(x, y)) {
    selection.selectPlot(x, y);
    updateMinePanel();
  }
};

function resize(): void {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  renderer.setSize(width, height, false);
  cameraController.resize();
}
new ResizeObserver(resize).observe(container);
resize();

window.addEventListener('beforeunload', () => renderer.dispose());
