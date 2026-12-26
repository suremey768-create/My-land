# Asset generators

Run generators from the repository root with Python 3.10+.

## Iron mine rock mass

```bash
python tools/assets/generate_iron_mine_rock.py
```

This writes:

`public/assets/mines/iron_mine_rock_mass.glb`

The generator uses only the Python standard library. Blender, external Python packages, a GPU, and GitHub Actions are not required. It exports the outer mountain shell, inner tunnel surface, and a closed irregular rear rock face as one indexed GLB mesh.

The game loads this GLB automatically. Until the file exists, or if it fails to load, the existing procedural Three.js rock mass remains visible as a fallback. The portal masonry, interior masonry lining, floor, rails, cart, ore and stockpile remain separate game components.

After generation, refresh the game and inspect the mine from the front, both sides, and directly behind. A successful export is not visual approval; adjust the generator and regenerate if the rear silhouette, tunnel cavity, or joins are wrong.

## Wheat growth stages

```bash
python tools/assets/generate_wheat.py
```

