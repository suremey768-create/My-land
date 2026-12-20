# ADR-001: Shared Asset Placement System

- Status: Accepted
- Date: 2026-12-20

## Decision
Use one shared placement controller for plots, buildings, and decorations. Separate responsibilities:
- Asset System: asset state and state transitions.
- Grid System: logical occupancy and footprint overlap.
- Asset Placement Controller: start, preview, confirm, cancel, and commit-time revalidation.
- Input layer: pointer, touch, and keyboard.
- Visual adapter: preview rendering and moving the corresponding Three.js object.

The controller receives callbacks for asset selection, lookup, state access, and visual movement. It must not depend on plot-specific IDs or meshes.

## Interaction
- Short tap/click selects an asset.
- A 550 ms long press is a shortcut, not the only way to start moving.
- An explicit move action is also available.
- Pointer movement updates a snapped footprint preview: green is valid, red is invalid.
- Pointer release never commits. The user confirms explicitly.
- Escape cancels on desktop; a cancel action is always visible.
- Occupancy is revalidated at confirmation.
- Moving preserves crop state. Storage remains a separate operation.

## Scope and deferred work
This milestone connects the shared controller to current plots. It does not implement storage UI, persistence, multiplayer authority, asset construction, or finite land bounds. The controller accepts an optional bounds validator, to be connected when playable land dimensions are defined.

## Acceptance
1. Existing plots move through the shared controller.
2. Both long press and explicit move action work.
3. Preview snaps to grid and respects asset footprint.
4. Occupied cells cannot be confirmed; the optional bounds validator is connected when land dimensions are defined.
5. Commit revalidates before changing state and visuals.
6. Cancel changes neither state nor visuals.
7. Placement mode does not pan the camera.
8. Buildings and decorations can later use the same controller API.
