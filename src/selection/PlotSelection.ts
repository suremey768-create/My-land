import * as THREE from 'three';
import type { createWorld } from '../world/World';
import type { IronMineWorldSystem } from '../world/IronMine';

type FarmingPlots = ReturnType<typeof createWorld>;

export function createPlotSelection(
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  farmingPlots: FarmingPlots,
  ironMine?: IronMineWorldSystem,
) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let selectedPlot: number | null = null;
  let selectedAssetId: string | null = null;

  function setSelectedAsset(assetId: string | null): void {
    selectedAssetId = assetId;
    const plotMatch = assetId ? /^plot-(\d+)$/.exec(assetId) : null;
    selectedPlot = plotMatch ? Number(plotMatch[1]) : null;
    farmingPlots.setSelectedPlot(selectedPlot);
    ironMine?.setSelected(assetId === 'mine-1');
    document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
      const active = selectedPlot !== null && Number(button.dataset.plot) === selectedPlot;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function getAssetIdAt(clientX: number, clientY: number): string | null {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const targets = [...farmingPlots.hitAreas, ...(ironMine?.hitAreas ?? [])];
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (!hit) return null;
    const plotIndex = Number(hit.object.userData.plotIndex);
    if (Number.isFinite(plotIndex)) return `plot-${plotIndex}`;
    return typeof hit.object.userData.worldAssetId === 'string'
      ? hit.object.userData.worldAssetId
      : null;
  }

  function selectAsset(assetId: string): void {
    if (/^plot-\d+$/.test(assetId) || assetId === 'mine-1') setSelectedAsset(assetId);
  }

  function selectPlot(clientX: number, clientY: number): void {
    setSelectedAsset(getAssetIdAt(clientX, clientY));
  }

  document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
    button.addEventListener('click', () => {
      const plotIndex = Number(button.dataset.plot);
      if (Number.isFinite(plotIndex)) setSelectedAsset(`plot-${plotIndex}`);
    });
  });

  return {
    selectPlot,
    setSelectedPlot: (plotIndex: number | null) => setSelectedAsset(plotIndex === null ? null : `plot-${plotIndex}`),
    getSelectedPlot: () => selectedPlot,
    getSelectedAssetId: () => selectedAssetId,
    getAssetIdAt,
    selectAsset,
  };
}
