# Wheat crop assets

The wheat crop has exactly three interchangeable GLB growth stages:

1. `wheat_stage_01_sprout.glb` — a small cluster of fresh, upright leaves.
2. `wheat_stage_02_growing.glb` — a fuller green clump with multiple tillers and arching blades; no ripe ears.
3. `wheat_stage_03_ready.glb` — mature golden ears with visible kernels and restrained awns.

## Visual construction

- Stylized semi-realistic, with restrained cartoon influence, matching `docs/ASSET_STANDARD.md`.
- Natural asymmetry and layered silhouettes; avoid flat low-poly placeholder shapes and toy-like exaggeration.
- Broad leaf forms and distinct stems establish the silhouette; kernels and awns are secondary details.
- Warm, muted greens and straw-gold tones with matte foliage and grain materials.
- Geometry is intentionally lightweight for mobile rendering. Fine details must remain subordinate to the crop silhouette at the default isometric camera distance.

## Generate

Run from the repository root:

```bash
python tools/assets/generate_wheat.py
```

The generator uses only the Python standard library. It requires no Blender, network access, or additional packages. It writes the three GLB files into this directory.

## Placement contract

- Y-up; origin is at ground contact.
- Shared centered footprint; target is a compact clump occupying a meaningful portion of the approximately 1.15 × 1.15 world-unit planting area.
- Sits on the existing soil surface; no soil base, pot, planter, or duplicate plot geometry.
- The game owns crop state and swaps the model at each growth transition.
- All stages share the same origin and compatible footprint.
- Stage height increases from sprout to mature crop; all bottoms remain at ground contact.
- Review all three stages on the existing 2×2 plot at the default isometric camera and mobile viewport before approval. Generator success is not visual approval.
