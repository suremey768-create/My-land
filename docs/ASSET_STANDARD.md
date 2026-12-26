# My Land — Asset Production Standard

**Version:** 1.0  
**Status:** Production rules for the first approved asset set. The plot is the first visual benchmark; it is not approved until it passes the review gate below.

## 1. Visual direction

The world uses a **stylized semi-realistic look with restrained cartoon influence**.

- Recognizable real-world forms, simplified into clean, readable shapes.
- Softly rounded major edges; avoid both razor-sharp primitives and inflated toy-like shapes.
- Warm, natural, slightly muted colors. Saturation is reserved for gameplay signals and crop identity.
- Detail is layered: silhouette first, large forms second, medium surface detail third. Tiny decorative detail is optional and must survive the target camera distance.
- Materials should feel tactile and distinct: soil is earthy and matte, wood is warm and fibrous, stone is rough, foliage is soft and varied.
- Avoid photorealistic scans, flat low-poly placeholder appearance, noisy procedural textures, excessive outlines, and unrelated art styles.

## 2. World scale and coordinate rules

- Three.js world uses **Y-up**.
- Grid configuration is the source of truth for gameplay footprint and placement.
- Every asset must document its footprint in grid cells and its world-space dimensions.
- Grounded assets use a pivot at the center of the ground-contact footprint. Tall props must not pivot at their visual center.
- Asset bottoms must sit exactly on the intended ground plane; no floating, sinking, or z-fighting.
- Visual geometry must stay inside its allocated footprint unless an intentional overhang is documented.
- Selection, hit areas, and interaction helpers are separate from the visible model.
- Moving an asset must move its complete visual group and its interaction area together.
- Keep the camera-facing silhouette readable from the game's default isometric view.

## 3. Shape language

- Use bevels or rounded transitions on major manufactured edges.
- Prefer a few deliberate, broad forms over many tiny disconnected pieces.
- Avoid paper-thin surfaces and narrow details that disappear at mobile resolution.
- Use asymmetry and controlled variation for natural assets; use consistent construction logic for manufactured assets.
- Repeated assets may vary in rotation, scale, or surface detail only within documented limits. Do not randomize gameplay-critical dimensions.

## 4. Color and material system

Use shared palette tokens from `src/core/WorldPalette.ts` wherever a matching token exists. New tokens must be added centrally rather than introducing arbitrary colors in individual asset files.

| Surface | Required response |
|---|---|
| Soil | Warm earthy brown, matte, subtle broad variation; furrows readable without high-contrast striping |
| Wood | Warm mid-brown, visible but restrained grain, slightly varied edge tones |
| Foliage | Natural green range with clear light/shadow separation; avoid one flat green mass |
| Stone | Muted natural gray/brown, rough and non-metallic |
| Metal | Controlled highlights, higher material definition; no mirror-like chrome unless justified |
| Cloth | Soft diffuse response and restrained folds |

- Use MeshStandardMaterial or an appropriate physically based material.
- Roughness must match the surface; avoid making every material equally glossy or equally flat.
- Color maps must be authored in sRGB; non-color data maps must use the correct linear color space.
- Texture detail must be visible at default zoom, not only when the camera is extremely close.
- Do not use a noisy texture as a substitute for real form and shading.
- Avoid unnecessary transparency.

## 5. Geometry and texture budgets

Budgets are provisional ceilings for the first mobile release and must be validated with profiling.

- Prefer shared geometries and materials for repeated assets.
- Use instancing or geometry batching when measured draw-call reduction justifies the added complexity.
- Do not merge meshes that need independent animation, selection, visibility, or material behavior.
- Keep static geometry static; do not update transforms or rebuild buffers every frame.
- Use the lowest segment count that preserves the silhouette at target zoom.
- Small props should generally use one material where practical; large hero assets may use a few clearly justified material slots.
- Avoid large unique textures for small objects. Prefer shared atlases or procedural material variation where appropriate.
- Use texture resolution proportional to on-screen size. No 2K/4K textures for ordinary small props.
- Shadows are selective: only assets whose shape benefits materially should cast them. Avoid many tiny shadow casters.

## 6. Asset construction pipeline

1. Confirm gameplay purpose, footprint, dimensions, pivot, and interaction requirements.
2. Create a graybox silhouette and review it in the actual game camera.
3. Establish primary materials and large color blocks.
4. Add medium details that improve recognition or material identity.
5. Add fine details only if they remain visible and useful at default zoom.
6. Test the asset in the real world scene, lighting, terrain, and neighboring assets.
7. Profile representative asset counts on a target mobile device.
8. Record approval, known limitations, and reusable rules before producing variants.

Procedural Three.js and authored GLB are both allowed. Compare them in the same scene, at the same scale, camera, and lighting. Choose based on visual quality, editability, file/runtime cost, and performance—not on the production method alone.

## 6A. Python-authored static assets

For large, static, reusable assets whose geometry is becoming difficult to maintain inside the runtime scene code, use a Python generator as the source of truth and export a GLB into `public/assets`.

- Generators live in `tools/assets/` and must run from the repository root.
- Prefer the Python standard library when it is sufficient; do not make Blender or a local GPU a requirement for routine generation.
- Output must use the same Y-up coordinates, world dimensions, and ground/pivot conventions as the corresponding runtime asset.
- Keep gameplay systems, hit areas, animation, and moving parts in Three.js unless they are deliberately included in the exported asset.
- Runtime loading must retain a procedural fallback until the generated GLB has been created and verified.
- Generated binaries are build artifacts: regenerate them from the committed script rather than hand-editing the GLB.
- Each generator must report output path, byte size, and triangle count. Validate the GLB container header and inspect it in the actual game scene before visual approval.

First migrated component: the iron-mine mountain rock mass. The Python script builds the outer geological shell, inner tunnel surface, and closed rear mountain face as one reusable GLB. The entrance masonry, interior masonry lining, dirt floor, rails, cart, ore, and stockpile remain separate Three.js/gameplay components.

## 7. First benchmark: farming plot

- Gameplay footprint: **2 × 2 grid cells**.
- The plot frame and soil are fixed in the first release; no frame upgrades or alternate structural tiers.
- The planted seed and crop growth stages are separate models/layers placed on the soil.
- Moving the plot moves the frame, soil, crop layers, and hit area together.
- Moving a plot does not change its crop state. Transferring it to storage pauses growth and returns the seed according to the game's agreed rule.
- The frame must read as constructed timber, not four plain cubes. Grain and joints should be subtle and physically plausible.
- Soil must read as cultivated earth from the default camera: clear bed/furrow structure, controlled color variation, and no distracting speckle noise.
- Keep crop placement area clear; decorative details must not obstruct planting or crop readability.

The current plot implementation is a **prototype**, not an approved benchmark. The latest soil noise texture and mesh batching change do not by themselves satisfy visual acceptance.

## 8. Review and acceptance gate

An asset is not approved because it compiles. It must pass all of these checks:

- **Silhouette:** recognizable at default isometric zoom and at a typical phone screen size.
- **Style:** matches the established semi-realistic, gently stylized direction.
- **Scale:** correct footprint, ground contact, pivot, and spacing.
- **Materials:** soil, wood, foliage, stone, and metal are visually distinguishable.
- **Readability:** no noisy micro-detail, clipping, z-fighting, or confusing overlap.
- **Gameplay:** hit areas, selection, movement, and crop placement remain correct.
- **Performance:** no unjustified draw calls, geometry duplication, texture cost, or shadow cost.
- **Scene fit:** reviewed beside existing terrain and neighboring assets under actual game lighting.
- **Evidence:** keep a before/after screenshot at the same camera angle and zoom, plus a short note of what changed.

A visual approval requires review of the rendered game scene. A code diff or successful build is not visual evidence.

## 9. Change control

- Do not propagate an unapproved asset style to other asset categories.
- Changes to palette, scale, bevel language, material response, or detail density must be reflected here.
- The first approved plot becomes the visual reference for later assets.
- Keep optimization changes separate from visual-quality claims.
