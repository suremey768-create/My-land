import * as THREE from 'three';
import type { GridPosition } from '../core/GridSystem';
import { GRID_CONFIG } from '../core/GridSystem';
import { moveWorldAsset, restoreStoredAsset, type AssetState, type WorldAsset } from '../core/AssetSystem';
import { createPlacementGrid } from './PlacementGrid';

interface Options {
  canvas: HTMLCanvasElement;
  camera: THREE.Camera;
  scene: THREE.Scene;
  getState: () => AssetState;
  setState: (state: AssetState) => void;
  getSelectedAssetId: () => string | null;
  getAssetIdAt: (x: number, y: number) => string | null;
  selectAsset: (id: string) => void;
  moveVisual: (id: string, position: GridPosition) => void;
  isWithinBounds?: (position: GridPosition, footprint: WorldAsset['footprint']) => boolean;
  storeAsset: (id: string) => boolean;
}

export function createAssetPlacementController(options: Options) {
  const { canvas, camera, scene, getState, setState, getSelectedAssetId, getAssetIdAt, selectAsset, moveVisual } = options;
  const withinBounds = options.isWithinBounds ?? (() => true);
  const actions = document.querySelector<HTMLDivElement>('#placement-actions');
  const confirm = document.querySelector<HTMLButtonElement>('#confirm-move');
  const cancel = document.querySelector<HTMLButtonElement>('#cancel-move');
  const store = document.querySelector<HTMLButtonElement>('#store-plot');
  const feedback = document.querySelector<HTMLParagraphElement>('#move-feedback');
  const hold = document.querySelector<HTMLDivElement>('#hold-feedback');
  const shell = document.querySelector<HTMLElement>('.game-shell');
  const assetToast = document.createElement('div');
  assetToast.className = 'asset-toast';
  assetToast.setAttribute('role', 'status');
  assetToast.setAttribute('aria-live', 'polite');
  assetToast.setAttribute('aria-atomic', 'true');
  shell?.append(assetToast);
  let toastTimer: number | null = null;

  function showAssetToast(asset: WorldAsset, action: 'moved' | 'stored' | 'restored') {
    const assetName = asset.kind === 'plot'
      ? 'پلات کشاورزی'
      : asset.kind === 'mine'
        ? 'معدن سنگ‌آهن'
        : asset.kind === 'building'
          ? 'ساختمان'
          : 'دارایی تزئینی';
    const message = action === 'stored'
      ? `${assetName} به انبار منتقل شد.`
      : action === 'restored'
        ? `${assetName} از انبار به زمین منتقل شد.`
        : `${assetName} جابه‌جا شد.`;

    if (toastTimer !== null) window.clearTimeout(toastTimer);
    assetToast.textContent = message;
    assetToast.classList.remove('is-visible');
    // Restart the entrance transition when notifications arrive in quick succession.
    void assetToast.offsetWidth;
    assetToast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => {
      assetToast.classList.remove('is-visible');
      toastTimer = null;
    }, 2500);
  }
  if (!actions || !confirm || !cancel || !store || !feedback || !hold || !shell) {
    throw new Error('Missing asset placement controls');
  }

  let restoring = false;
  let active = false;
  let activeAssetId: string | null = null;
  let candidate: GridPosition | null = null;
  let valid = false;
  let timer: number | null = null;
  let holdStart: { x: number; y: number; id: string; pointerId: number } | null = null;
  let placementPointerId: number | null = null;
  let ignoreNextTap = false;
  let preview: THREE.LineSegments | null = null;
  const placementGrid = createPlacementGrid(scene);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const projected = new THREE.Vector3();

  const selectedAsset = () => {
    const id = activeAssetId ?? getSelectedAssetId();
    return id ? getState().assets.find((item) => item.id === id) : undefined;
  };

  function makePreview(asset: WorldAsset) {
    if (preview) {
      scene.remove(preview);
      preview.geometry.dispose();
      (preview.material as THREE.Material).dispose();
    }
    const width = asset.footprint.width * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
    const depth = asset.footprint.depth * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
    preview = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(width, 0.18, depth)),
      new THREE.LineBasicMaterial({ color: 0x78d68b, transparent: true, opacity: 0.95 }),
    );
    preview.position.y = 0.2;
    scene.add(preview);
  }

  function setActive(value: boolean) {
    active = value;
    activeAssetId = value ? (restoring ? activeAssetId : getSelectedAssetId()) : null;
    if (!value) restoring = false;
    candidate = null;
    valid = false;
    confirm!.disabled = true;
    actions!.hidden = !value;
    placementGrid.setVisible(value);
    if (preview) preview.visible = value;
    if (!value) {
      placementPointerId = null;
      return;
    }
    const asset = selectedAsset();
    if (!asset) { setActive(false); return; }
    makePreview(asset);
    if (asset.location.type === 'world') {
      const origin = asset.location.gridPosition;
      preview!.position.set(
        (origin.x + asset.footprint.width / 2 - GRID_CONFIG.originCellX) * GRID_CONFIG.tileSize,
        0.2,
        (origin.z + asset.footprint.depth / 2 - GRID_CONFIG.originCellZ) * GRID_CONFIG.tileSize,
      );
      (preview!.material as THREE.LineBasicMaterial).color.setHex(0xd7bd77);
    }
    feedback!.textContent = '';
  }

  function startMove(id: string) {
    selectAsset(id);
    if (getSelectedAssetId() === id) setActive(true);
  }

  function startRestore(id: string) {
    const asset = getState().assets.find((item) => item.id === id);
    if (!asset || asset.location.type !== 'storage') return;
    restoring = true;
    activeAssetId = id;
    setActive(true);
    feedback!.textContent = 'محل قرارگیری دارایی را روی زمین انتخاب کن.';
  }

  function gridAt(x: number, y: number): GridPosition | null {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const point = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(ground, point)) return null;
    const asset = selectedAsset();
    if (!asset) return null;
    return {
      x: Math.floor(point.x / GRID_CONFIG.tileSize + GRID_CONFIG.originCellX) - Math.floor(asset.footprint.width / 2),
      z: Math.floor(point.z / GRID_CONFIG.tileSize + GRID_CONFIG.originCellZ) - Math.floor(asset.footprint.depth / 2),
    };
  }

  function updatePreview(x: number, y: number) {
    if (!active || !preview) return;
    const asset = selectedAsset();
    const destination = gridAt(x, y);
    if (!asset || !destination) return;
    const inBounds = withinBounds(destination, asset.footprint);
    const result = inBounds ? (restoring ? restoreStoredAsset(getState(), asset.id, destination) : moveWorldAsset(getState(), asset.id, destination)) : { ok: false as const, reason: 'invalid-position' as const };
    candidate = destination;
    valid = result.ok;
    preview.position.set(
      (destination.x + asset.footprint.width / 2 - GRID_CONFIG.originCellX) * GRID_CONFIG.tileSize,
      0.2,
      (destination.z + asset.footprint.depth / 2 - GRID_CONFIG.originCellZ) * GRID_CONFIG.tileSize,
    );
    (preview.material as THREE.LineBasicMaterial).color.setHex(valid ? 0x8bd47b : 0xe8756c);
    confirm!.disabled = !valid;
    confirm!.setAttribute('aria-label', valid ? 'تأیید محل جدید' : 'محل انتخاب‌شده نامعتبر است');
  }

  // Keep the controls attached to the preview in screen space, even as the
  // preview moves across the 3D grid. They remain outside the canvas hit area.
  function update() {
    if (!active || !preview) return;
    const asset = selectedAsset();
    if (!asset) return;
    const shellRect = shell!.getBoundingClientRect();
    const halfWidth = asset.footprint.width * GRID_CONFIG.tileSize / 2;
    const halfDepth = asset.footprint.depth * GRID_CONFIG.tileSize / 2;
    const corners: [number, number, number][] = [
      [-halfWidth, 0.28, -halfDepth],
      [halfWidth, 0.28, -halfDepth],
      [-halfWidth, 0.28, halfDepth],
      [halfWidth, 0.28, halfDepth],
    ];
    let top = Number.POSITIVE_INFINITY;
    let centerX = 0;
    projected.set(preview.position.x, 0.28, preview.position.z).project(camera);
    centerX = (projected.x * 0.5 + 0.5) * canvas.clientWidth + canvas.getBoundingClientRect().left - shellRect.left;
    for (const [dx, dy, dz] of corners) {
      projected.set(preview.position.x + dx, dy, preview.position.z + dz).project(camera);
      const screenY = (1 - (projected.y * 0.5 + 0.5)) * canvas.clientHeight + canvas.getBoundingClientRect().top - shellRect.top;
      top = Math.min(top, screenY);
    }
    const controlsWidth = 180;
    const left = Math.max(controlsWidth / 2 + 8, Math.min(shellRect.width - controlsWidth / 2 - 8, centerX));
    const topPosition = Math.max(10, Math.min(shellRect.height - 62, top - 58));
    actions!.style.left = `${left}px`;
    actions!.style.top = `${topPosition}px`;
  }

  function hideHold() { hold!.hidden = true; hold!.classList.remove('is-holding'); }
  function clearHold() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    holdStart = null;
    hideHold();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;

    // In placement mode, only an intentional press on the world starts a drag.
    // Hovering or aiming for the floating actions must never move the preview.
    if (active) {
      placementPointerId = event.pointerId;
      updatePreview(event.clientX, event.clientY);
      return;
    }

    const id = getAssetIdAt(event.clientX, event.clientY);
    if (!id) return;
    clearHold();
    holdStart = { x: event.clientX, y: event.clientY, id, pointerId: event.pointerId };
    const rect = shell!.getBoundingClientRect();
    hold!.style.left = `${event.clientX - rect.left}px`;
    hold!.style.top = `${event.clientY - rect.top}px`;
    hold!.hidden = false;
    hold!.classList.add('is-holding');
    timer = window.setTimeout(() => {
      if (!holdStart) return;
      const heldId = holdStart.id;
      placementPointerId = holdStart.pointerId;
      holdStart = null;
      ignoreNextTap = true;
      timer = null;
      hideHold();
      startMove(heldId);
    }, 550);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (holdStart && !active && Math.hypot(event.clientX - holdStart.x, event.clientY - holdStart.y) > 8) clearHold();
    if (active && placementPointerId === event.pointerId) {
      updatePreview(event.clientX, event.clientY);
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (placementPointerId === event.pointerId) placementPointerId = null;
    clearHold();
  });
  canvas.addEventListener('pointercancel', (event) => {
    if (placementPointerId === event.pointerId) placementPointerId = null;
    clearHold();
  });

  function handleTap(_x: number, _y: number) {
    if (ignoreNextTap) { ignoreNextTap = false; return true; }
    // The preview is positioned on pointerdown/drag, not on pointerup.
    // This keeps a tap on the floating confirm/cancel controls independent.
    return active;
  }

  document.querySelectorAll<HTMLButtonElement>('[data-move-asset]').forEach((button) => {
    button.addEventListener('click', () => { if (button.dataset.moveAsset) startMove(button.dataset.moveAsset); });
  });
  cancel.addEventListener('click', () => setActive(false));
  store.addEventListener('click', () => {
    const id = activeAssetId;
    if (!active || !id) return;
    const asset = selectedAsset();
    if (asset && options.storeAsset(id)) {
      setActive(false);
      showAssetToast(asset, 'stored');
      feedback!.textContent = '';
    }
  });
  confirm!.addEventListener('click', () => {
    const id = activeAssetId;
    if (!active || !id || !candidate || !valid) return;
    const wasRestoring = restoring;
    const asset = selectedAsset();
    const result = wasRestoring ? restoreStoredAsset(getState(), id, candidate) : moveWorldAsset(getState(), id, candidate);
    if (!result.ok) {
      valid = false;
      confirm!.disabled = true;
      (preview?.material as THREE.LineBasicMaterial | undefined)?.color.setHex(0xe8756c);
      return;
    }
    setState(result.state);
    moveVisual(id, candidate);
    setActive(false);
    if (asset) showAssetToast(asset, wasRestoring ? 'restored' : 'moved');
    feedback!.textContent = '';
  });
  window.addEventListener('keydown', (event) => {
    if (!active) return;
    if (event.key === 'Escape') setActive(false);
    if (event.key === 'Enter' && !confirm!.disabled) confirm!.click();
  });

  return { startRestore, handleTap, isActive: () => active, isHolding: () => holdStart !== null, startMove, update };
}
