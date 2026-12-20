import * as THREE from 'three';
import { GRID_CONFIG, type GridPosition } from '../core/GridSystem';
import { INITIAL_PLOTS } from '../core/PlotDefinitions';
import { moveWorldAsset, type AssetState } from '../core/AssetSystem';
import type { FarmingPlots } from '../world/FarmingPlots';

export function createPlotMovement(
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  scene: THREE.Scene,
  farmingPlots: FarmingPlots,
  getSelectedPlot: () => number | null,
) {
  const moveButton = document.querySelector<HTMLButtonElement>('#move-plot');
  const confirmButton = document.querySelector<HTMLButtonElement>('#confirm-move');
  const cancelButton = document.querySelector<HTMLButtonElement>('#cancel-move');
  const status = document.querySelector<HTMLParagraphElement>('#move-status');
  const dialog = document.querySelector<HTMLDivElement>('#move-dialog');
  const feedback = document.querySelector<HTMLParagraphElement>('#move-feedback');
  if (!moveButton || !confirmButton || !cancelButton || !status || !dialog || !feedback) {
    throw new Error('Missing plot movement dialog controls');
  }
  const moveControl = moveButton;
  const confirmControl = confirmButton;
  const cancelControl = cancelButton;
  const statusText = status;
  const dialogElement = dialog;
  const feedbackText = feedback;

  let state: AssetState = {
    assets: INITIAL_PLOTS.map((plot) => ({
      id: `plot-${plot.id}`,
      kind: 'plot',
      footprint: plot.footprint,
      location: { type: 'world', gridPosition: plot.gridPosition },
    })),
    inventory: { seeds: {} },
  };
  let active = false;
  let candidate: GridPosition | null = null;
  let candidateValid = false;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const preview = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(
      2 * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap,
      0.18,
      2 * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap,
    )),
    new THREE.LineBasicMaterial({ color: 0x78d68b, transparent: true, opacity: 0.95 }),
  );
  preview.visible = false;
  preview.position.y = 0.2;
  scene.add(preview);

  function setStatus(message: string): void {
    statusText.textContent = message;
  }

  function setActive(value: boolean): void {
    active = value;
    candidate = null;
    candidateValid = false;
    preview.visible = value;
    confirmControl.disabled = true;
    dialogElement.hidden = !value;
    cancelControl.disabled = !value;
    moveControl.disabled = value;
    if (value) {
      feedbackText.textContent = '';
      setStatus('محل جدید پلات را روی زمین انتخاب کن.');
    }
  }

  function getGridPosition(clientX: number, clientY: number): GridPosition | null {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const point = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(groundPlane, point)) return null;
    return {
      x: Math.round(point.x / GRID_CONFIG.tileSize) + 1,
      z: Math.round(point.z / GRID_CONFIG.tileSize),
    };
  }

  function updatePreview(clientX: number, clientY: number): void {
    if (!active) return;
    const plotId = getSelectedPlot();
    const destination = getGridPosition(clientX, clientY);
    if (plotId === null || !destination) return;
    const result = moveWorldAsset(state, `plot-${plotId}`, destination);
    candidate = destination;
    candidateValid = result.ok;
    preview.position.set(
      (destination.x - 1) * GRID_CONFIG.tileSize,
      0.2,
      destination.z * GRID_CONFIG.tileSize,
    );
    (preview.material as THREE.LineBasicMaterial).color.setHex(candidateValid ? 0x78d68b : 0xe36b62);
    confirmControl.disabled = !candidateValid;
    setStatus(candidateValid
      ? 'محل مناسب است؛ برای ثبت جابه‌جایی تأیید کن.'
      : 'این محل با دارایی دیگری تداخل دارد.');
  }

  function handleTap(clientX: number, clientY: number): boolean {
    if (!active) return false;
    updatePreview(clientX, clientY);
    return true;
  }

  canvas.addEventListener('pointermove', (event) => updatePreview(event.clientX, event.clientY));
  moveControl.addEventListener('click', () => {
    if (getSelectedPlot() === null) {
      feedbackText.textContent = 'برای جابه‌جایی، ابتدا یکی از پلات‌ها را انتخاب کن.';
      return;
    }
    setActive(true);
  });
  cancelControl.addEventListener('click', () => setActive(false));
  confirmControl.addEventListener('click', () => {
    const plotId = getSelectedPlot();
    if (!active || plotId === null || !candidate || !candidateValid) return;
    const result = moveWorldAsset(state, `plot-${plotId}`, candidate);
    if (!result.ok) {
      setStatus('جابه‌جایی ممکن نیست؛ محل دیگری انتخاب کن.');
      return;
    }
    state = result.state;
    farmingPlots.setPlotGridPosition(plotId, candidate);
    setActive(false);
    feedbackText.textContent = 'پلات با موفقیت جابه‌جا شد.';
  });

  return { handleTap };
}
