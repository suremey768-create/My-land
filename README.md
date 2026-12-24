# سرزمین من | My Land

A mobile-first, isometric 2.5D multiplayer sandbox game.

## Current direction

- Independent game project.
- Initial platform: mobile-first web, installable as a PWA later.
- Rendering: Three.js with real 3D geometry.
- Language: TypeScript.
- Build tooling: Vite.
- Art direction: softly stylized realism with a light fantasy influence.
- Initial camera: fixed isometric view, designed so rotation can be added later.
- Camera interaction: pan and zoom.
- Initial player land: two plots.

## Development principles

1. Build a small, playable product before expanding the design.
2. Keep gameplay rules and authoritative economy logic out of client trust boundaries.
3. Optimize for low-end mobile devices from the beginning.
4. Prefer procedural/simple geometry for the first prototype; do not make Blender or paid assets a prerequisite.
5. Add future systems only when the current build reaches the point where they are needed.

## First playable milestone

Create a real Three.js scene with:
- a ground area,
- two distinct interactive farm plots,
- an isometric orthographic camera,
- pointer/touch panning and zoom,
- responsive layout for mobile screens.

Multiplayer, accounts, crop timers, inventory, economy, and leagues are out of scope for this first visual-interaction milestone.

## Run locally

Requirements: Node.js 20+.

```bash
npm install
npm run dev
```

## World map foundation

- The complete player parcel is a 3:1 rectangle, with its long axis running into the depth of the view.
- The initial buildable area is centered; the two matching end sections are visible but locked.
- Locked sections use a darker version of the same ground surface and subtle surface-only boundaries.
- The surrounding terrain is a visual backdrop; detailed hills, forests, mountains, river, and coast are subsequent map passes.

## Status

The first map-foundation implementation is in progress on `feature/world-map-foundation`.
