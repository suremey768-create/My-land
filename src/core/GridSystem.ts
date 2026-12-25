/**
 * Shared placement rules for every world asset.
 * Logical occupancy uses whole cells; visual spacing is handled by each asset's render size.
 */
export const GRID_CONFIG = {
  tileSize: 0.8,
  visualGap: 0.16,
  originCellX: 4,
  originCellZ: 2,
  worldWidth: 34,
  worldDepth: 28,
  edgeMargin: 0.2,
} as const;

/** Keeps an asset's complete footprint on the playable terrain surface. */
export function isFootprintWithinWorldBounds(
  position: GridPosition,
  footprint: GridFootprint,
): boolean {
  const minX = -GRID_CONFIG.worldWidth / 2 + GRID_CONFIG.edgeMargin;
  const maxX = GRID_CONFIG.worldWidth / 2 - GRID_CONFIG.edgeMargin;
  const minZ = -GRID_CONFIG.worldDepth / 2 + GRID_CONFIG.edgeMargin;
  const maxZ = GRID_CONFIG.worldDepth / 2 - GRID_CONFIG.edgeMargin;
  const left = (position.x - GRID_CONFIG.originCellX) * GRID_CONFIG.tileSize;
  const right = (position.x + footprint.width - GRID_CONFIG.originCellX) * GRID_CONFIG.tileSize;
  const top = (position.z - GRID_CONFIG.originCellZ) * GRID_CONFIG.tileSize;
  const bottom = (position.z + footprint.depth - GRID_CONFIG.originCellZ) * GRID_CONFIG.tileSize;
  return left >= minX && right <= maxX && top >= minZ && bottom <= maxZ;
}

export interface GridPosition {
  x: number;
  z: number;
}

export interface GridFootprint {
  width: number;
  depth: number;
}

export interface GridOccupant {
  id: string | number;
  position: GridPosition;
  footprint: GridFootprint;
}

export function getOccupiedCells(
  position: GridPosition,
  footprint: GridFootprint,
): GridPosition[] {
  const cells: GridPosition[] = [];
  for (let x = 0; x < footprint.width; x += 1) {
    for (let z = 0; z < footprint.depth; z += 1) {
      cells.push({ x: position.x + x, z: position.z + z });
    }
  }
  return cells;
}

/**
 * Checks logical overlap. Pass movingAssetId when relocating an existing asset
 * so its current cells do not block its proposed destination.
 */
export function canPlaceFootprint(
  position: GridPosition,
  footprint: GridFootprint,
  occupants: readonly GridOccupant[],
  movingAssetId?: string | number,
): boolean {
  const targetCells = getOccupiedCells(position, footprint);
  const targetKeys = new Set(targetCells.map(({ x, z }) => `${x},${z}`));

  for (const occupant of occupants) {
    if (occupant.id === movingAssetId) continue;

    for (const cell of getOccupiedCells(occupant.position, occupant.footprint)) {
      if (targetKeys.has(`${cell.x},${cell.z}`)) return false;
    }
  }

  return true;
}
