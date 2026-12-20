import type { GridFootprint, GridPosition } from './GridSystem';
import { canPlaceFootprint } from './GridSystem';

export type AssetKind = 'plot' | 'building' | 'decoration';

export interface CropState {
  seedId: string;
  growthProgress: number;
  growthStage: number;
}

export type AssetLocation =
  | { type: 'world'; gridPosition: GridPosition }
  | { type: 'storage' };

export interface WorldAsset {
  id: string;
  kind: AssetKind;
  footprint: GridFootprint;
  location: AssetLocation;
  crop?: CropState;
}

export interface AssetInventory {
  seeds: Readonly<Record<string, number>>;
}

export interface AssetState {
  assets: readonly WorldAsset[];
  inventory: AssetInventory;
}

export type AssetOperationResult =
  | { ok: true; state: AssetState; returnedSeedId?: string }
  | { ok: false; reason: 'asset-not-found' | 'not-in-world' | 'occupied' | 'invalid-position' };

/**
 * Moves an asset inside the world. Crop state is deliberately preserved.
 */
export function moveWorldAsset(
  state: AssetState,
  assetId: string,
  destination: GridPosition,
): AssetOperationResult {
  const asset = state.assets.find((item) => item.id === assetId);
  if (!asset) return { ok: false, reason: 'asset-not-found' };
  if (asset.location.type !== 'world') return { ok: false, reason: 'not-in-world' };

  if (
    !Number.isInteger(destination.x) ||
    !Number.isInteger(destination.z)
  ) {
    return { ok: false, reason: 'invalid-position' };
  }

  const occupants = state.assets
    .filter((item) => item.id !== assetId && item.location.type === 'world')
    .map((item) => ({
      id: item.id,
      position: item.location.type === 'world' ? item.location.gridPosition : destination,
      footprint: item.footprint,
    }));

  if (!canPlaceFootprint(destination, asset.footprint, occupants)) {
    return { ok: false, reason: 'occupied' };
  }

  return {
    ok: true,
    state: {
      ...state,
      assets: state.assets.map((item) =>
        item.id === assetId
          ? { ...item, location: { type: 'world', gridPosition: destination } }
          : item,
      ),
    },
  };
}

/**
 * Transfers an asset to storage. A growing crop is removed and its seed
 * returned to inventory; growth progress is intentionally discarded.
 */
export function storeWorldAsset(
  state: AssetState,
  assetId: string,
): AssetOperationResult {
  const asset = state.assets.find((item) => item.id === assetId);
  if (!asset) return { ok: false, reason: 'asset-not-found' };
  if (asset.location.type !== 'world') return { ok: false, reason: 'not-in-world' };

  const returnedSeedId = asset.crop?.seedId;
  const seeds = returnedSeedId
    ? {
        ...state.inventory.seeds,
        [returnedSeedId]: (state.inventory.seeds[returnedSeedId] ?? 0) + 1,
      }
    : state.inventory.seeds;

  return {
    ok: true,
    returnedSeedId,
    state: {
      assets: state.assets.map((item) =>
        item.id === assetId
          ? { ...item, location: { type: 'storage' }, crop: undefined }
          : item,
      ),
      inventory: { ...state.inventory, seeds },
    },
  };
}

/**
 * Restores a stored asset to a valid world position. It is empty after storage.
 */
export function restoreStoredAsset(
  state: AssetState,
  assetId: string,
  destination: GridPosition,
): AssetOperationResult {
  const asset = state.assets.find((item) => item.id === assetId);
  if (!asset) return { ok: false, reason: 'asset-not-found' };
  if (asset.location.type !== 'storage') return { ok: false, reason: 'not-in-world' };

  if (
    !Number.isInteger(destination.x) ||
    !Number.isInteger(destination.z)
  ) {
    return { ok: false, reason: 'invalid-position' };
  }

  const occupants = state.assets
    .filter((item) => item.location.type === 'world')
    .map((item) => ({
      id: item.id,
      position: item.location.type === 'world' ? item.location.gridPosition : destination,
      footprint: item.footprint,
    }));

  if (!canPlaceFootprint(destination, asset.footprint, occupants)) {
    return { ok: false, reason: 'occupied' };
  }

  return {
    ok: true,
    state: {
      ...state,
      assets: state.assets.map((item) =>
        item.id === assetId
          ? { ...item, location: { type: 'world', gridPosition: destination }, crop: undefined }
          : item,
      ),
    },
  };
}
