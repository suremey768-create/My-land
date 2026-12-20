/**
 * Initial plot layout.
 * gridPosition is the logical cell used later to detect adjacent plots for merging.
 * position is the corresponding Three.js world position.
 */
export interface PlotDefinition {
  id: number;
  gridPosition: readonly [number, number];
  position: readonly [number, number, number];
}

export const INITIAL_PLOTS: readonly PlotDefinition[] = [
  { id: 1, gridPosition: [0, 0], position: [-1.6, 0.08, 0] },
  { id: 2, gridPosition: [1, 0], position: [1.6, 0.08, 0] },
];
