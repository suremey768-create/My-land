# Wheat crop assets

The wheat crop has exactly three interchangeable GLB growth stages:

1. `wheat_stage_01_sprout.glb` — small green sprout.
2. `wheat_stage_02_growing.glb` — established green plant, without ripe ears.
3. `wheat_stage_03_ready.glb` — golden wheat, ready to harvest.

## Generate

Run from the repository root:

```bash
python tools/assets/generate_wheat.py
```

The generator uses only the Python standard library. It requires no Blender, network access, or additional packages. It writes the three GLB files into this directory.

## Placement contract

- Y-up; origin is at ground contact.
- Compact, elongated crop footprint; approximately 0.6 × 0.25 world units after the current visual-scale pass.
- Sits on the existing soil surface; no soil base, pot, planter, or duplicate plot geometry.
- The game owns crop state and swaps the model at each growth transition.
- All stages share the same origin and compatible footprint.
- This is a first visual prototype. Review it on the existing 2×2 plot at the default isometric camera and mobile viewport before approval.
