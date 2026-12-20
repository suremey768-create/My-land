import * as THREE from 'three';
import type { createWorld } from '../world/World';

type FarmingPlots = ReturnType<typeof createWorld>;

export function createPlotSelection(canvas: HTMLCanvasElement, camera: THREE.Camera, farmingPlots: FarmingPlots) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let selectedPlot: number | null = null;

  function setSelectedPlot(plotIndex: number | null): void {
    selectedPlot = plotIndex;
    farmingPlots.setSelectedPlot(plotIndex);
    document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
      const isSelected = plotIndex !== null && Number(button.dataset.plot) === plotIndex;
      button.classList.toggle('is-selected', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
  }

  function getAssetIdAt(clientX: number, clientY: number): string | null {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(farmingPlots.hitAreas, false)[0];
    if (!hit) return null;
    const plotIndex = Number(hit.object.userData.plotIndex);
    return Number.isFinite(plotIndex) ? `plot-${plotIndex}` : null;
  }

  function selectAsset(assetId: string): void {
    const match = /^plot-(\d+)$/.exec(assetId);
    if (!match) return;
    const plotIndex = Number(match[1]);
    if (Number.isFinite(plotIndex)) setSelectedPlot(plotIndex);
  }

  function selectPlot(clientX: number, clientY: number): void {
    const assetId = getAssetIdAt(clientX, clientY);
    if (assetId) {
      selectAsset(assetId);
      return;
    }
    setSelectedPlot(null);
  }

  document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
    button.addEventListener('click', () => {
      const plotIndex = Number(button.dataset.plot);
      if (Number.isFinite(plotIndex)) setSelectedPlot(plotIndex);
    });
  });

  return {
    selectPlot,
    setSelectedPlot,
    getSelectedPlot: () => selectedPlot,
    getSelectedAssetId: () => selectedPlot === null ? null : `plot-${selectedPlot}`,
    getAssetIdAt,
    selectAsset,
  };
}
