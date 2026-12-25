import * as THREE from 'three';
import { GRID_CONFIG } from '../core/GridSystem';
import { createRock, createShrub, createTree } from '../world/Environment';

type EnvironmentAssetType = 'broadleaf' | 'conifer' | 'shrub' | 'rock';
const STORAGE_KEY = 'my-land.environment-layout.v2';
const LEGACY_STORAGE_KEY = 'my-land.environment-layout.v1';
const ENVIRONMENT_SCALE = 0.82;

interface SavedAsset {
  id: string;
  type: EnvironmentAssetType | 'ironMine';
  position: [number, number, number];
  rotationY: number;
  scale: [number, number, number];
}

const TYPE_LABELS: Record<EnvironmentAssetType, string> = {
  broadleaf: 'درخت پهن‌برگ',
  conifer: 'درخت سوزنی‌برگ',
  shrub: 'درختچه',
  rock: 'سنگ',
};

export function createEnvironmentEditor(scene: THREE.Scene, camera: THREE.Camera, canvas: HTMLCanvasElement) {
  const panel = document.querySelector<HTMLElement>('#environment-tools');
  const toggle = document.querySelector<HTMLButtonElement>('#toggle-environment-tools');
  const status = document.querySelector<HTMLElement>('#environment-status');
  const moveButton = document.querySelector<HTMLButtonElement>('#environment-move');
  const rotateLeft = document.querySelector<HTMLButtonElement>('#environment-rotate-left');
  const rotateRight = document.querySelector<HTMLButtonElement>('#environment-rotate-right');
  const smaller = document.querySelector<HTMLButtonElement>('#environment-smaller');
  const larger = document.querySelector<HTMLButtonElement>('#environment-larger');
  const remove = document.querySelector<HTMLButtonElement>('#environment-delete');
  const cancel = document.querySelector<HTMLButtonElement>('#environment-cancel');
  if (!panel || !toggle || !status || !moveButton || !rotateLeft || !rotateRight || !smaller || !larger || !remove || !cancel) {
    throw new Error('Missing environment editor controls');
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.52, 40),
    new THREE.MeshBasicMaterial({ color: 0xf3d98d, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.045;
  ring.visible = false;
  ring.renderOrder = 5;
  scene.add(ring);

  let enabled = false;
  let pendingType: EnvironmentAssetType | null = null;
  let selected: THREE.Object3D | null = null;
  let moving = false;
  let nextId = 1;

  const getAssets = () => scene.children.filter((item) => item.userData.environmentAsset === true);

  function identifyAssets() {
    for (const asset of getAssets()) {
      if (!asset.userData.assetId) asset.userData.assetId = 'environment-' + nextId++;
    }
  }

  function save() {
    const data: SavedAsset[] = getAssets().map((asset) => ({
      id: String(asset.userData.assetId),
      type: asset.userData.assetType as EnvironmentAssetType,
      position: [asset.position.x, asset.position.y, asset.position.z],
      rotationY: asset.rotation.y,
      scale: [asset.scale.x, asset.scale.y, asset.scale.z],
    }));
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
    catch (error) { console.error('Unable to save environment layout.', error); }
  }

  function restore() {
    try {
      const currentRaw = localStorage.getItem(STORAGE_KEY);
      const legacyRaw = currentRaw ? null : localStorage.getItem(LEGACY_STORAGE_KEY);
      const raw = currentRaw ?? legacyRaw;
      if (!raw) return;
      const parsed = JSON.parse(raw) as SavedAsset[];
      if (!Array.isArray(parsed)) return;
      const saved = parsed.filter((item) => item?.type !== 'ironMine');
      if (saved.length !== parsed.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      // Migrate the previous layout exactly once so existing placements shrink too.
      if (!currentRaw && legacyRaw) {
        for (const item of saved) {
          if (item && Array.isArray(item.scale) && item.scale.length === 3) {
            item.scale = [
              item.scale[0] * ENVIRONMENT_SCALE,
              item.scale[1] * ENVIRONMENT_SCALE,
              item.scale[2] * ENVIRONMENT_SCALE,
            ];
          }
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      }
      const byId = new Map(saved.map((item) => [item.id, item]));
      const existing = new Map(getAssets().map((asset) => [String(asset.userData.assetId), asset]));
      for (const asset of getAssets()) {
        if (!byId.has(String(asset.userData.assetId))) scene.remove(asset);
      }
      for (const item of saved) {
        if (!item || !Array.isArray(item.position) || !Array.isArray(item.scale)) continue;
        let asset = existing.get(item.id);
        if (!asset) {
          const savedNumericId = Number(item.id.split('-').pop()) || 0;
          asset = item.type === 'broadleaf' || item.type === 'conifer'
            ? createTree(item.type)
            : item.type === 'shrub' ? createShrub()
              : createRock(savedNumericId % 3);
          asset.userData.environmentAsset = true;
          asset.userData.assetType = item.type;
          asset.userData.assetId = item.id;
          asset.name = 'placed-' + item.type + '-' + item.id;
          scene.add(asset);
        }
        asset.position.set(item.position[0], item.position[1], item.position[2]);
        asset.rotation.y = Number(item.rotationY) || 0;
        asset.scale.set(item.scale[0], item.scale[1], item.scale[2]);
        const idParts = item.id.split('-');
        const numericId = Number(idParts[idParts.length - 1]);
        if (Number.isFinite(numericId)) nextId = Math.max(nextId, numericId + 1);
      }
    } catch (error) { console.error('Unable to restore environment layout.', error); }
  }

  identifyAssets();
  restore();

  function setStatus(message: string) { status!.textContent = message; }
  function updateSelection() {
    ring.visible = Boolean(selected && enabled);
    if (selected) {
      ring.position.set(selected.position.x, 0.05, selected.position.z);
      const size = new THREE.Box3().setFromObject(selected).getSize(new THREE.Vector3());
      const radius = Math.max(size.x, size.z) * 0.48;
      ring.scale.setScalar(Math.max(0.65, radius / 0.5));
    }
    const hasSelection = Boolean(selected);
    [moveButton, rotateLeft, rotateRight, smaller, larger, remove].forEach((button) => {
      button!.disabled = !hasSelection;
    });
    moveButton!.textContent = moving ? 'لغو جابه‌جایی' : 'جابه‌جایی';
  }

  function setEnabled(value: boolean) {
    enabled = value;
    panel!.hidden = !value;
    toggle!.classList.toggle('is-active', value);
    toggle!.textContent = value ? 'پایان ویرایش' : 'ویرایش محیط';
    if (!value) {
      pendingType = null;
      moving = false;
      selected = null;
      ring.visible = false;
    }
    updateSelection();
    setStatus(value ? 'یک دارایی انتخاب کن یا روی زمین قرار بده.' : 'ویرایش محیط خاموش است.');
  }

  function worldPoint(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.ray.intersectPlane(ground, hitPoint) ? hitPoint.clone() : null;
  }

  function findRoot(object: THREE.Object3D | null): THREE.Object3D | null {
    let current = object;
    while (current && current !== scene) {
      if (current.userData.environmentAsset === true) return current;
      current = current.parent;
    }
    return null;
  }

  function createAsset(type: EnvironmentAssetType, point: THREE.Vector3) {
    const assetId = 'environment-' + nextId++;
    const clone = type === 'broadleaf' || type === 'conifer'
      ? createTree(type)
      : type === 'shrub' ? createShrub()
        : createRock(nextId % 3);
    clone.userData.environmentAsset = true;
    clone.userData.assetType = type;
    clone.userData.assetId = assetId;
    clone.name = 'placed-' + type + '-' + clone.userData.assetId;
    clone.position.set(point.x, 0, point.z);
    clone.rotation.y = 0;
    if (type === 'broadleaf' || type === 'conifer' || type === 'shrub') {
      clone.scale.setScalar((type === 'shrub' ? 0.82 : 0.9) * ENVIRONMENT_SCALE);
    } else {
      clone.scale.multiplyScalar(0.82 * ENVIRONMENT_SCALE);
    }
    scene.add(clone);
    selected = clone;
    pendingType = null;
    save();
    updateSelection();
    setStatus(TYPE_LABELS[type] + ' اضافه شد. برای ادامه، دوباره یک نوع انتخاب کن.');
  }

  function handleTap(clientX: number, clientY: number): boolean {
    if (!enabled) return false;
    const point = worldPoint(clientX, clientY);
    if (!point) return true;
    if (
      Math.abs(point.x) > GRID_CONFIG.worldWidth / 2 - GRID_CONFIG.edgeMargin ||
      Math.abs(point.z) > GRID_CONFIG.worldDepth / 2 - GRID_CONFIG.edgeMargin
    ) {
      setStatus('این نقطه خارج از محدوده‌ی زمین است.');
      return true;
    }

    if (pendingType) {
      createAsset(pendingType, point);
      return true;
    }
    if (moving && selected) {
      selected.position.set(point.x, 0, point.z);
      moving = false;
      save();
      updateSelection();
      setStatus('موقعیت جدید ذخیره شد.');
      return true;
    }

    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const roots = getAssets();
    const hit = raycaster.intersectObjects(roots, true).find((entry) => findRoot(entry.object));
    selected = hit ? findRoot(hit.object) : null;
    updateSelection();
    setStatus(selected ? TYPE_LABELS[selected.userData.assetType as EnvironmentAssetType] + ' انتخاب شد.' : 'دارایی‌ای انتخاب نشد.');
    return true;
  }

  toggle.addEventListener('click', () => setEnabled(!enabled));
  panel.querySelectorAll<HTMLButtonElement>('[data-env-add]').forEach((button) => {
    button.addEventListener('click', () => {
      const type = button.dataset.envAdd as EnvironmentAssetType;
      pendingType = type;
      moving = false;
      setStatus(TYPE_LABELS[type] + ': حالا روی نقطه‌ی دلخواه زمین کلیک کن.');
      updateSelection();
    });
  });
  moveButton.addEventListener('click', () => {
    if (!selected) return;
    moving = !moving;
    pendingType = null;
    setStatus(moving ? 'محل جدید را روی زمین انتخاب کن.' : 'جابه‌جایی لغو شد.');
    updateSelection();
  });
  rotateLeft.addEventListener('click', () => { if (selected) { selected.rotation.y -= Math.PI / 4; save(); } });
  rotateRight.addEventListener('click', () => { if (selected) { selected.rotation.y += Math.PI / 4; save(); } });
  smaller.addEventListener('click', () => {
    if (!selected) return;
    selected.scale.multiplyScalar(0.9);
    selected.scale.clampScalar(0.25, 2.4);
    save(); updateSelection();
  });
  larger.addEventListener('click', () => {
    if (!selected) return;
    selected.scale.multiplyScalar(1.1);
    selected.scale.clampScalar(0.25, 2.4);
    save(); updateSelection();
  });
  remove.addEventListener('click', () => {
    if (!selected) return;
    scene.remove(selected);
    selected = null;
    moving = false;
    save(); updateSelection();
    setStatus('دارایی حذف شد.');
  });
  cancel.addEventListener('click', () => {
    pendingType = null;
    moving = false;
    updateSelection();
    setStatus('عملیات جاری لغو شد.');
  });

  return {
    handleTap,
    canPan: () => !enabled || (!pendingType && !moving),
    update: updateSelection,
  };
}
