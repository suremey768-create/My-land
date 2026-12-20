import type { GridFootprint, GridPosition } from './GridSystem';

/**
 * Initial plot layout.
 * gridPosition is the top-left logical cell occupied by the plot.
 * position is the plot's world-space center.
 */
export interface PlotDefinition {
  id: number;
  gridPosition: GridPosition;
  footprint: GridFootprint;
  position: readonly [number, number, number];
}

export const INITIAL_PLOTS: readonly PlotDefinition[] = [
  {
    id: 1,
    gridPosition: { x: 0, z: 0 },
    footprint: { width: 2, depth: 2 },
    position: [-1.6, 0.08, 0],
  },
  {
    id: 2,
    gridPosition: { x: 2, z: 0 },
    footprint: { width: 2, depth: 2 },
    position: [1.6, 0.08, 0],
  },
];
