# World asset standard v1
Status: baseline for iterative review, not a claim of final visual quality.

## Art direction
Stylized semi-realistic, slightly cartoon, readable at the default isometric camera distance. Consistent warm palette, soft bevels, clear silhouettes, restrained surface variation. Avoid excessive micro-detail, photorealism and visual noise. Review in the actual game lighting and at mobile scale.

## Geometry and placement
Use world grid footprints as the source of truth; visual geometry must fit within its assigned footprint and respect spacing. Keep pivot at ground center, Y up. Separate static plot frame/soil from crop growth models and interaction overlays. Moving a plot must move its visuals and hit area together. Fixed plot frame, no upgrade variants in v1.

## Materials
Use shared physically based materials with roughness appropriate to the surface. Bevel major edges; use broad tonal variation before adding fine details. Avoid unnecessary transparent surfaces and tiny shadow casters. No baked lighting that conflicts with world lighting.

## Performance
Mobile first; target 60 FPS, measure on real devices before claiming success. Share geometries and materials; avoid per-frame allocations and updates for static assets. Budget draw calls, triangles, texture memory and shadow cost at representative world density. Use instancing or batching when measurements justify it. Keep interaction hit areas separate from visual meshes.

## Asset pipeline
Procedural Three.js is the initial reference; independent GLB assets must match scale, pivot, palette and silhouette. Compare both in the same scene and camera before choosing. Prefer reusable assets, compressed textures when appropriate, and no external runtime dependencies without review.

## Acceptance checklist
- Readable silhouette at default zoom and on a phone.
- Correct footprint, spacing, selection and movement.
- Consistent lighting, palette and material response.
- No z-fighting, clipping or distracting artifacts.
- Measured performance with representative numbers of assets.
- Review light/shadow and camera zoom; document limitations.
- Record approved changes before applying them to other assets.

## Plot reference
2x2 grid footprint; fixed wooden frame and soil, crop growth separate. The current procedural version is a prototype pending visual and performance review. GLB comparison remains open.
