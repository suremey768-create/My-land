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
  setSelectedPlot: (plotIndex: number) => void,
) {
  const confirmButton = document.querySelector<HTMLButtonElement>('#confirm-move');
  const cancelButton = document.querySelector<HTMLButtonElement>('#cancel-move');
  const status = document.querySelector<HTMLDivElement>('#move-status');
  const statusMessage = status?.querySelector<HTMLElement>('.status-message');
  const dialog = document.querySelector<HTMLDivElement>('#move-dialog');
  const feedback = document.querySelector<HTMLParagraphElement>('#move-feedback');
  const holdFeedback = document.querySelector<HTMLDivElement>('#hold-feedback');
  const plotName = document.querySelector<HTMLElement>('#move-plot-name');
  const shell = document.querySelector<HTMLElement>('.game-shell');
  if (!confirmButton || !cancelButton || !status || !statusMessage || !dialog || !feedback || !holdFeedback || !plotName || !shell) {
    throw new Error('Missing plot movement controls');
  }
  const confirmControl = confirmButton;
  const cancelControl = cancelButton;
  const statusElement = status;
  const statusText = statusMessage;
  const dialogElement = dialog;
  const feedbackText = feedback;
  const holdElement = holdFeedback;
  const plotNameElement = plotName;
  const shellElement = shell;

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
  let holdTimer: number | null = null;
  let holdStart: { x: number; y: number; plotIndex: number } | null = null;
  let ignoreNextTap = false;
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

  function setStatus(message: string, stateName: 'idle' | 'valid' | 'invalid' = 'idle'): void {
    statusText.textContent = message;
    statusElement.dataset.state = stateName;
  }

  function setActive(value: boolean): void {
    active = value;
    candidate = null;
    candidateValid = false;
    preview.visible = value;
    confirmControl.disabled = true;
    dialogElement.hidden = !value;
    if (value) {
      feedbackText.textContent = '';
      const selected = getSelectedPlot();
      plotNameElement.textContent = selected === null ? 'پلات' : `پلات ${selected === 1 ? 'اول' : selected === 2 ? 'دوم' : selected}`;
      setStatus('نشانگر را روی محل دلخواه ببر؛ سپس تأیید را بزن.', 'idle');
    }
  }

  function getPlotAt(clientX: number, clientY: number): number | null {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(farmingPlots.hitAreas, false)[0];
    if (!hit) return null;
    const plotIndex = Number(hit.object.userData.plotIndex);
    return Number.isFinite(plotIndex) ? plotIndex : null;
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
    (preview.material as THREE.LineBasicMaterial).color.setHex(candidateValid ? 0x8bd47b : 0xe8756c);
    confirmControl.disabled = !candidateValid;
    setStatus(
      candidateValid ? 'این محل آزاد است و می‌توانی پلات را اینجا قرار بدهی.' : 'این محل با پلات یا دارایی دیگری تداخل دارد.',
      candidateValid ? 'valid' : 'invalid',
    );
  }

  function hideHoldFeedback(): void {
    holdElement.hidden = true;
    holdElement.classList.remove('is-holding');
  }

  function clearHold(): void {
    if (holdTimer !== null) window.clearTimeout(holdTimer);
    holdTimer = null;
    holdStart = null;
    ignoreNextTap = false;
    hideHoldFeedback();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (active || event.button !== 0) return;
    const plotIndex = getPlotAt(event.clientX, event.clientY);
    if (plotIndex === null) return;
    clearHold();
    holdStart = { x: event.clientX, y: event.clientY, plotIndex };
    const shellRect = shellElement.getBoundingClientRect();
    holdElement.style.left = `${event.clientX - shellRect.left}px`;
    holdElement.style.top = `${event.clientY - shellRect.top}px`;
    holdElement.hidden = false;
    holdElement.classList.add('is-holding');
    holdTimer = window.setTimeout(() => {
      if (!holdStart) return;
      const heldPlot = holdStart.plotIndex;
      holdStart = null;
      ignoreNextTap = true;
      holdTimer = null;
      hideHoldFeedback();
      setSelectedPlot(heldPlot);
      setActive(true);
    }, 550);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (holdStart && !active) {
      const distance = Math.hypot(event.clientX - holdStart.x, event.clientY - holdStart.y);
      if (distance > 8) clearHold();
    }
    updatePreview(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerup', clearHold);
  canvas.addEventListener('pointercancel', clearHold);

  function handleTap(clientX: number, clientY: number): boolean {
    if (ignoreNextTap) {
      ignoreNextTap = false;
      return true;
    }
    if (!active) return false;
    updatePreview(clientX, clientY);
    return true;
  }

  cancelControl.addEventListener('click', () => setActive(false));
  confirmControl.addEventListener('click', () => {
    const plotId = getSelectedPlot();
    if (!active || plotId === null || !candidate || !candidateValid) return;
    const result = moveWorldAsset(state, `plot-${plotId}`, candidate);
    if (!result.ok) {
      setStatus('این محل دیگر قابل استفاده نیست؛ محل دیگری انتخاب کن.', 'invalid');
      return;
    }
    state = result.state;
    farmingPlots.setPlotGridPosition(plotId, candidate);
    setActive(false);
    feedbackText.textContent = 'پلات با موفقیت جابه‌جا شد.';
  });

  return { handleTap };
}
