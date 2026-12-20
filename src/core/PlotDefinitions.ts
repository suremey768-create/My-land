/** Initial plot layout. IDs must match the plot cards in the UI. */
export interface PlotDefinition {
  id: number;
  position: readonly [number, number, number];
}

export const INITIAL_PLOTS: readonly PlotDefinition[] = [
  { id: 1, position: [-2.15, 0.08, 0.25] },
  { id: 2, position: [2.15, 0.08, -0.25] },
];
