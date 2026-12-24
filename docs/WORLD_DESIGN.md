# World Design — Industrial Sandbox

## Decision Log

### WD-001 — World Geography Identity
- Status: Approved
- Decision: The game world is inspired by real-world geography and natural systems, but its map, region names, and geographic identity are fictional.
- Implications:
  - Use believable landforms and natural systems such as mountains, plains, rivers, forests, deserts, and coastlines.
  - Do not reproduce the borders or exact geography of a real country.
  - Preserve freedom to create fictional regions and expand the world over time.
- Not decided by this entry:
  - World scale and dimensions.
  - Number of continents, islands, or major landmasses.
  - Exact map shape and regional layout.
  - Resource distribution.
  - Land ownership and multiplayer boundaries.

### WD-002 — Independent Player Plots and Natural Surroundings
- Status: Approved
- Decision: Each player owns or controls a separate, independent, flat buildable plot. Player plots are not physically contiguous with one another. Natural features such as mountains, forests, and seas belong to the surrounding world and are outside the player's buildable plot.
- Implications:
  - The player's primary development area is a level, buildable surface suitable for placing and expanding facilities.
  - Natural surroundings provide geographic context and visual identity, but are not part of the player's buildable plot.
  - The world design must not assume that neighboring players' plots share borders.
  - Multiplayer interaction can still exist through systems such as trade, markets, transport, and events; independent plots do not imply a single-player game.
- Still open:
  - How players travel, trade, and interact across separate plots.
  - Whether players can visit one another's plots and what permissions apply.

### WD-003 — Natural Surroundings Are Visual Only
- Status: Approved
- Decision: Natural surroundings around a player's buildable plot are visual environment only. They are non-interactive and cannot be built on, harvested, mined, or otherwise used for resource extraction or economic activity.
- Implications:
  - Mountains, forests, seas, rivers, and other surrounding natural features serve visual, atmospheric, and geographic-identity purposes.
  - No resource nodes, harvesting systems, extraction mechanics, or ownership rules are required for these surroundings in the current design.
  - The player's development and economic activity take place on the player's own buildable plot.
  - Environmental assets should be designed primarily for visual quality and mobile performance, not interactive simulation.
- Scope note:
  - This decision applies to the natural surroundings outside the player's plot. It does not decide whether decorative objects or landscaping features can be placed inside the player's plot.

### WD-004 — Rectangular Player Buildable Plot
- Status: Approved
- Decision: Each player's flat, buildable plot has a rectangular footprint.
- Implications:
  - The construction area uses a rectangular boundary.
  - The shape should be considered when designing the camera framing, placement grid, and surrounding visual environment.
- Not decided by this entry:
  - Exact length and width.
  - Length-to-width ratio.
  - Whether plot dimensions can be expanded or upgraded.

### WD-005 — Player Plot Aspect Ratio
- Status: Approved
- Decision: The rectangular player plot has a length-to-width ratio of 3:1.
- Implications:
  - The plot is intentionally long and narrow rather than close to square.
  - Camera framing, construction-grid layout, and the visual surroundings must accommodate this elongated footprint.
- Not decided by this entry:
  - Exact dimensions and units.
  - Which screen/camera direction aligns with the plot's long axis.

### WD-006 — Progressive Land Unlocking
- Status: Approved
- Decision: A player starts with a small portion of their rectangular buildable plot and progressively unlocks additional land areas as they advance in the game.
- Implications:
  - The initial construction area is smaller than the eventual available plot.
  - Additional buildable areas become available in stages, expanding the player's usable land over time.
  - The land-expansion layout must remain compatible with the overall 3:1 rectangular plot footprint.
- Not decided by this entry:
  - The initial area size and its position within the full plot.
  - The number, size, and order of expansion areas.
  - The progression requirements or costs for unlocking additional land.
  - Whether unlocking is based on levels, milestones, in-game currency, or a combination.

### WD-007 — Adjacent Rectangular Land Expansion
- Status: Approved
- Decision: The player's buildable plot is divided into rectangular land sections. Starting from the initial unlocked section, the player unlocks adjacent sections progressively. The sections must form a coherent contiguous buildable area and preserve the overall 3:1 plot footprint as expansion proceeds.
- Implications:
  - Newly unlocked sections connect directly to the player's existing buildable area; scattered isolated sections are not used.
  - Expansion is represented as a clear, staged enlargement of the player's usable land.
  - The section layout must be planned together with the overall rectangular plot boundary.
- Not decided by this entry:
  - The number and dimensions of sections.
  - The exact order and direction in which sections unlock.
  - Whether every section has the same dimensions.

### WD-008 — Central Starting Area
- Status: Approved
- Decision: The player's initial unlocked land section is positioned at the center of the eventual full rectangular plot. Further sections unlock progressively around and adjacent to this central starting area.
- Implications:
  - The player begins near the center of the eventual development area rather than at one end.
  - The expansion plan should allow coherent growth outward from the central starting area.
- Not decided by this entry:
  - The exact shape and dimensions of the initial section.
  - The precise order and symmetry of later unlocks.
  - How the central starting section and expansion sections are arranged while preserving the overall 3:1 footprint.

### WD-009 — Symmetrical Land Unlocking
- Status: Approved
- Decision: Additional land sections unlock symmetrically around the central starting area, rather than allowing the player to choose an arbitrary side or isolated section first.
- Implications:
  - The expansion sequence should keep the unlocked buildable area visually and spatially balanced around the center.
  - The sequence must remain compatible with the overall 3:1 rectangular footprint.
  - Unlocking remains staged and adjacent, as defined by WD-006 and WD-007.
- Not decided by this entry:
  - Whether symmetry is maintained across both axes at every stage or in paired expansion steps.
  - The exact section grid and unlock sequence.

### WD-010 — Diverse Natural Surroundings
- Status: Approved
- Decision: The visual environment surrounding each player's buildable plot uses varied natural regions, including mountains, forests, plains, and coastlines. These surroundings remain visual-only and non-interactive under WD-003.
- Implications:
  - The environment should feel geographically varied rather than using a single repeated backdrop.
  - Natural regions provide visual identity, atmosphere, and a sense of place around the player's plot.
  - Variation must not introduce buildable areas, resource extraction, harvesting, or other economic interactions outside the player's plot.
- Not decided by this entry:
  - Which natural region types appear together around one plot.
  - Their exact positions, proportions, transitions, and visual density.
  - Whether different players receive different surrounding-region combinations.

### WD-011 — Consistent Natural Surroundings Across Players
- Status: Approved
- Decision: All players have the same natural surroundings arranged in the same way around their independent buildable plots.
- Implications:
  - Players share a consistent visual setting and environmental identity.
  - The surrounding environment does not create different starting advantages or disadvantages.
  - The same visual layout can be reused across player plots, supporting predictable presentation and asset reuse.
- Not decided by this entry:
  - The exact arrangement and proportions of mountains, forests, plains, and coastlines.
  - Whether the environment has purely static visuals or limited ambient animation.

### WD-012 — Buildable Plot Surrounded on All Sides
- Status: Approved
- Decision: The player's rectangular buildable plot is positioned within a larger natural environment, with natural surroundings visible on all four sides.
- Implications:
  - The buildable plot reads as a distinct developed area embedded within the surrounding landscape.
  - The surrounding environment frames the plot from every side rather than appearing only as a distant backdrop on one edge.
  - This composition applies consistently to all players, in accordance with WD-011.
  - Natural surroundings remain visual-only and non-interactive, in accordance with WD-003.
- Not decided by this entry:
  - The exact distance between the plot boundary and the visible edge of the surrounding environment.
  - The precise placement of mountains, forests, plains, and coastlines around the four sides.
  - Whether the camera always shows all four sides at once on mobile screens.

### WD-013 — Isometric Camera for Initial Version
- Status: Approved
- Decision: The initial version uses a 3D isometric camera with zoom and pan controls. Camera rotation is not available in the initial version.
- Implications:
  - The world and player plot must be composed to read clearly from a consistent isometric viewpoint.
  - Zoom and pan must work comfortably on mobile touch screens.
  - The camera framing must account for the elongated 3:1 plot and its natural surroundings.
  - The initial camera implementation should avoid requiring rotation controls or rotation-specific UI.
- Not decided by this entry:
  - Exact camera angle, field of view, and default zoom level.
  - Zoom limits and pan boundaries.
  - Whether the underlying camera architecture should support rotation in a future version.


### WD-014 — Long Axis Aligned with Image Depth
- Status: Approved
- Decision: The player's rectangular buildable plot is oriented with its long 3:1 axis aligned to the scene's depth direction in the isometric view, extending from the foreground toward the background rather than horizontally from left to right across the screen.
- Implications:
  - The isometric composition should present the elongated plot as extending into the scene.
  - Camera framing and the surrounding natural environment must be designed around this orientation.
  - The orientation is shared by all players, consistent with the common world layout.
- Not decided by this entry:
  - The exact world-space direction and camera azimuth.
  - The camera angle, field of view, and framing.


### WD-015 — Adaptive Camera Framing for Overview and Construction
- Status: Approved
- Decision: The default entry view centers the player's plot within the larger natural environment while keeping the plot large enough to read clearly. Players can zoom in for construction, making the plot occupy more of the screen, and zoom out for a broader view that reveals more of the surrounding environment. These are two framing ranges of the same camera, not separate scenes.
- Implications:
  - The initial composition must balance visibility of the plot with the visual context of the surrounding natural environment.
  - Construction zoom must prioritize readable buildings, placement areas, and interaction targets.
  - Overview zoom must reveal more of the surrounding environment without making the player's plot too small to recognize.
  - Both framing ranges must remain usable on mobile screens and work with the pan-and-zoom camera defined in WD-013.
- Not decided by this entry:
  - Exact default zoom, minimum and maximum zoom levels, and transition behavior.
  - The precise amount of natural environment visible at each zoom level.
  - Whether zoom levels snap to presets or remain continuous.


### WD-016 — Static Natural Environment in Initial Version
- Status: Approved
- Decision: The natural surroundings around the player's plot are static in the initial version. Environmental elements such as trees, mountains, plains, coastlines, and water do not have ambient motion or animation in this version.
- Implications:
  - Prioritize a clear, visually coherent environment with low rendering and performance overhead.
  - Avoid ambient animation systems for the surrounding environment in the initial release.
  - Keep the asset and scene architecture open to adding selected environmental animations in a later version if justified.
- Not decided by this entry:
  - Whether buildings, machines, vehicles, characters, or other gameplay objects will animate.
  - Whether selected environmental animations will be introduced in a future update.


### WD-017 — Subtle Surface Texture on Buildable Plot
- Status: Approved
- Decision: The player's flat, buildable plot uses a subtle soil or grass texture rather than a completely featureless uniform surface. The surface remains level and fully suitable for construction.
- Implications:
  - Surface detail is visual only and must not create uneven terrain, obstacles, or restrictions on building placement.
  - Texture contrast and visual density should remain restrained so buildings, machines, roads, and placement indicators stay easy to read.
  - The surface treatment should be consistent across all players.
- Not decided by this entry:
  - Whether the base material is soil, grass, or a restrained combination.
  - Exact texture pattern, color palette, scale, and material response.
  - Whether roads, foundations, or player-placed landscaping use separate surface materials.


### WD-018 — Combined Soil and Grass Base Surface
- Status: Approved
- Decision: The initial buildable plot uses a restrained combination of natural soil and grass as its base surface, rather than being covered entirely by grass or entirely by bare soil. The plot remains flat and fully buildable.
- Implications:
  - Soil and grass should form a coherent, natural-looking surface treatment.
  - The combination is visual only and must not affect building placement, movement, or gameplay rules.
  - Texture density and contrast must remain restrained to preserve the readability of buildings, machines, roads, and placement indicators.
  - The same base-surface treatment is used consistently across players.
- Not decided by this entry:
  - The exact proportions and spatial distribution of soil and grass.
  - Whether the pattern is irregular, patch-based, or follows a designed layout.
  - Exact colors, texture scale, and material details.


### WD-019 — Clearly Defined Geometric Plot Boundary
- Status: Approved
- Decision: The boundary between the player's rectangular buildable plot and the surrounding natural environment is clearly defined and geometric, with straight, deliberate edges rather than an irregular or gradual natural transition.
- Implications:
  - The buildable plot must read as a distinct, precisely bounded area within the surrounding landscape.
  - The boundary should align with the rectangular plot geometry and remain consistent for all players.
  - The visual treatment must make the buildable limit easy to recognize without unnecessarily dominating the scene.
- Not decided by this entry:
  - Whether the boundary is marked by a low wall, curb, fence, material change, or another visual treatment.
  - Exact boundary thickness, height, color, and material.


### WD-020 — Material-Only Plot Boundary
- Status: Approved
- Decision: The rectangular buildable plot is separated visually from the surrounding natural environment only through a clear change in surface material. There is no physical boundary object such as a wall, curb, or fence.
- Implications:
  - The plot boundary remains straight, geometric, and easy to identify, consistent with WD-019.
  - The material transition must clearly distinguish buildable ground from the surrounding natural terrain without creating a physical obstacle.
  - The boundary treatment should remain visually restrained and consistent across all players.
- Not decided by this entry:
  - The exact materials, colors, and transition width.
  - Whether the transition is flush or uses a subtle non-obstructive visual bevel.


### WD-021 — Varied Natural Elevation Around the Plot
- Status: Approved
- Decision: The natural environment surrounding the player's flat buildable plot has varied elevation, including gentle nearby hills and higher distant terrain such as mountains. The player's own buildable plot remains flat.
- Implications:
  - The surrounding landscape should create visual depth and a believable natural setting around the developed plot.
  - Elevation changes remain outside the buildable plot and do not alter its level construction surface.
  - The terrain profile must preserve clear visibility of the player's plot and important gameplay objects from the isometric camera.
  - The same elevation layout is used for all players, consistent with WD-011.
- Not decided by this entry:
  - Exact hill and mountain heights, distances, slopes, and placement.
  - Whether distant terrain forms a continuous horizon or separate landforms.
  - The detailed transition between the flat plot edge and surrounding terrain.


### WD-022 — Open Plain Buffer Around the Buildable Plot
- Status: Approved
- Decision: A band of open, relatively level plain separates the player's buildable plot from the more varied natural terrain beyond it. Hills, forests, and distant mountains begin beyond this open buffer rather than immediately at the plot boundary.
- Implications:
  - The open plain creates visual breathing room between the developed plot and surrounding natural features.
  - The buffer helps preserve visual focus on buildings and other gameplay objects while adding depth to the isometric scene.
  - The buffer is part of the non-interactive, visual-only surroundings defined in WD-003; it is not additional buildable land.
  - Its width must be balanced against mobile screen space so the player's plot remains sufficiently prominent.
- Not decided by this entry:
  - Exact buffer width and whether it is uniform on all four sides.
  - Exact ground material and vegetation density within the buffer.
  - Precise locations where hills, forests, and distant mountains begin.


### WD-023 — Large Dense Forest Clusters
- Status: Approved
- Decision: Forests in the natural surroundings are arranged as several distinct, relatively large and dense clusters rather than as uniformly scattered individual trees.
- Implications:
  - Forest clusters create recognizable natural masses and a clearer visual identity.
  - Open plains and other natural clearings remain between forest clusters to preserve visual breathing room.
  - Tree density and cluster placement must preserve visibility of the player's plot from the isometric camera.
  - The same forest-cluster layout is used for all players, consistent with WD-011.
  - Cluster-based placement can help manage vegetation density and mobile rendering performance.
- Not decided by this entry:
  - Number, size, shape, and exact positions of forest clusters.
  - Tree species, variation, and internal density.
  - Whether smaller isolated trees appear outside the main clusters.


### WD-024 — Separate Distant Mountain Massifs
- Status: Approved
- Decision: Distant mountains are presented as several separate mountain masses or peaks with natural valleys and visible gaps between them, rather than as one continuous unbroken mountain chain.
- Implications:
  - The distant horizon should have a varied silhouette with distinct mountain forms.
  - Valleys and gaps between mountain masses create visual depth and prevent the horizon from reading as a single uniform wall.
  - Mountain placement remains part of the shared visual environment used for all players.
- Not decided by this entry:
  - Number, height, shape, and exact placement of mountain masses.
  - Whether any individual mountain groups overlap visually from the default camera angle.
  - Exact atmospheric perspective, color, and detail level for distant mountains.


### WD-025 — One Major Winding River in the Surrounding Environment
- Status: Approved
- Decision: The natural environment includes one prominent, relatively large winding river as a visual feature. It passes through part of the surrounding landscape, among plains and forest areas.
- Implications:
  - The river adds a recognizable geographic feature and visual variety to the shared environment.
  - The river remains outside the player's buildable plot and is visual-only and non-interactive under WD-003.
  - Its placement must not obscure the player's plot or compromise the isometric composition.
  - The same river layout is used for all players, consistent with WD-011.
- Not decided by this entry:
  - Exact river route, width, distance from the plot, and whether it connects visually to a coastline or lake.
  - Riverbank shape, vegetation, and water material details.


### WD-026 — Coastal Sea Area in the Surrounding Environment
- Status: Approved
- Decision: A portion of the shared natural environment includes a sea and coastline, adding a coastal region alongside the plains, forests, hills, distant mountains, and major river.
- Implications:
  - The coastline and sea are visual features outside the player's buildable plot.
  - The sea remains non-interactive and has no economic or resource-gathering gameplay under WD-003.
  - The coastal region should contribute to geographic variety without reducing the visual prominence of the player's plot.
  - The same coastline and sea arrangement is used for all players, consistent with WD-011.
- Not decided by this entry:
  - Exact coastline location, shape, visibility, and distance from the plot.
  - Whether the major river visually meets the sea.
  - Shoreline materials, beach width, and coastal vegetation.


### WD-027 — River Connects to the Sea
- Status: Approved
- Decision: The major winding river visually flows into and connects with the sea within the surrounding natural environment.
- Implications:
  - The river and coastline form one coherent geographic system rather than unrelated water features.
  - The river mouth and its transition into the sea should read as geographically believable from the isometric camera.
  - Both features remain outside the player's buildable plot and visual-only under WD-003.
  - The same river-to-sea layout is used for all players.
- Not decided by this entry:
  - Exact river route, mouth location, delta or estuary form, and coastline geometry.


### WD-028 — Curved Sandy Coastline
- Status: Approved
- Decision: The coastline is primarily sandy, with a natural curved shoreline rather than a predominantly rocky or cliff-like edge.
- Implications:
  - The sandy shore provides a soft visual transition between land and sea.
  - The coastline should use natural curves and avoid an overly geometric shoreline.
  - The beach remains outside the player's buildable plot and visual-only under WD-003.
  - The river mouth should transition plausibly into the sandy coast and sea.
- Not decided by this entry:
  - Beach width, sand color, shoreline slope, and the exact curvature of the coast.
  - Whether small rocks or limited coastal vegetation appear as minor details.


### WD-029 — Mostly Green Plains with Limited Dry-Grass Patches
- Status: Approved
- Decision: The open plains around the player's plot are predominantly green, with limited patches of dry grass in yellow and brown tones.
- Implications:
  - The surrounding landscape retains an overall green and lively appearance without looking uniformly saturated or artificial.
  - Dry-grass patches provide restrained natural variation and visual texture.
  - Vegetation remains part of the visual-only, non-interactive environment defined in WD-003.
  - The same vegetation treatment is used for all players, consistent with WD-011.
- Not decided by this entry:
  - Exact proportions, distribution, and size of dry-grass patches.
  - Seasonal variation, if any, in the future.
  - Specific grass species and asset details.


### WD-030 — Sparse Individual Trees Across Open Plains
- Status: Approved
- Decision: In addition to the large, dense forest clusters defined in WD-023, a limited number of individual trees may be scattered across the open plains. These trees are sparse accents, not a continuous or evenly distributed tree cover.
- Implications:
  - The scattered trees add natural variation and help the plains feel less empty.
  - The large forest clusters remain the dominant areas of dense tree cover.
  - Individual trees must be placed selectively so they do not obscure the player plot or important gameplay objects from the isometric camera.
  - The same scattered-tree arrangement is used for all players, consistent with WD-011.
  - All trees remain static and visual-only in the initial version, consistent with WD-003 and WD-016.
- Not decided by this entry:
  - Exact number, species, size variation, and placement of individual trees.
  - Whether scattered trees are concentrated near forest edges, riverbanks, or distributed more broadly across the plains.

### WD-031 — Graduated Hill Heights Around the Plains
- Status: Approved
- Decision: The surrounding terrain uses a progression of hill heights: shorter, gentler hills nearer the player's plot and taller, more pronounced hills farther away.
- Implications:
  - The gradual height progression adds depth and visual scale to the landscape.
  - The open plain buffer remains between the plot and the more varied raised terrain, consistent with WD-022.
  - Hill silhouettes and slopes must preserve visibility of the player's plot and important gameplay objects from the isometric camera.
  - The same terrain-height arrangement is used for all players, consistent with WD-011.
  - The player's buildable plot remains completely flat, consistent with WD-021.
- Not decided by this entry:
  - Exact hill heights, slope profiles, spacing, and placement.
  - The transition from the nearer hills to the separate distant mountain masses defined in WD-024.
  - Whether the hills form continuous ridges or separate low rolling forms.

### WD-032 — Mixed Hill Arrangement
- Status: Approved
- Decision: The surrounding hills use a combination of separate standalone hills and smaller connected rolling rises, rather than a single continuous ridge system or only isolated hills.
- Implications:
  - The mixed arrangement creates a varied, natural-looking terrain silhouette.
  - The arrangement complements the graduated hill heights defined in WD-031: lower forms remain nearer the plot and taller forms occur farther away.
  - Hill placement and connected rises must preserve visibility of the player's plot and important gameplay objects from the isometric camera.
  - The same hill arrangement is used for all players, consistent with WD-011.
  - All hills remain outside the flat buildable plot and visual-only under WD-003 and WD-021.
- Not decided by this entry:
  - Exact number, size, shape, spacing, and placement of individual hills and connected rises.
  - The precise balance between standalone hills and connected formations.
  - Detailed slope profiles and terrain transitions.

### WD-033 — Mixed Grass, Shrub, and Exposed-Soil Hill Cover
- Status: Approved
- Decision: The surrounding hills use a mixed natural ground cover consisting primarily of grass, with low shrubs and limited exposed-soil patches.
- Implications:
  - The mixed cover distinguishes the hills from the predominantly green open plains while keeping the landscape naturally vegetated.
  - Shrubs and exposed soil should be distributed in restrained, irregular patches rather than as uniform bands or dense continuous cover.
  - Vegetation and ground detail must preserve visibility of the player's plot and important gameplay objects from the isometric camera.
  - The same hill-cover treatment is used for all players, consistent with WD-011.
  - Hill vegetation remains static and visual-only in the initial version, consistent with WD-003 and WD-016.
- Not decided by this entry:
  - Exact proportions, colors, density, and distribution of grass, shrubs, and exposed soil.
  - Specific shrub species, asset variation, and placement density.

### WD-034 — Sparse Trees on Hills
- Status: Approved
- Decision: A limited number of individual trees are scattered across the hills.
- Implications:
  - Hill trees are sparse accents, not dense clusters or continuous woodland.
  - The main dense forest masses remain the dominant tree formations in the surrounding landscape.
  - Tree placement must preserve visibility of the player's plot and important gameplay objects from the isometric camera.
  - The arrangement is identical for all players, consistent with WD-011.
  - Hill trees remain static and visual-only in the initial version, consistent with WD-003 and WD-016.
- Not decided by this entry:
  - Exact tree count, species, scale, spacing, and placement.
  - Whether any hill areas should remain entirely tree-free.

### WD-035 — Compact Surrounding Natural Environment
- Status: Approved
- Decision: The natural environment surrounding each player's buildable plot is compact, with nearby scenery and a relatively narrow visual border.
- Implications:
  - The player's plot remains the clear visual focus.
  - Natural features should be arranged close enough to read clearly in the isometric mobile view without requiring a very large surrounding scene.
  - This is a scale direction, not a finalized numeric dimension; the environment must still provide enough room for the previously approved plains, hills, forests, mountains, river, and coast.
  - The same environment scale and layout apply to all players, consistent with WD-011.
- Not decided by this entry:
  - Exact dimensions, border widths, and distances between individual natural features.
  - Whether every natural feature must be visible simultaneously from the default camera framing.

### WD-036 — Deeper Natural Border Behind the Plot
- Status: Approved
- Decision: The natural border behind the player's plot is deeper than the borders on the other three sides.
- Implications:
  - The added depth behind the plot provides more room for the isometric view to show forests, hills, and distant mountains.
  - The side and front borders remain comparatively compact, preserving the player's plot as the visual focus.
  - This is a relative layout decision; exact dimensions and ratios remain open.
  - The same arrangement applies to all players, consistent with WD-011.
- Not decided by this entry:
  - Exact depth and proportions of the rear, front, and side borders.
  - Whether the rear border is deeper by a fixed ratio or by a fixed world-space distance.


### WD-037 — Grid-Based Placement with a Free-Placement Feel
- Status: Approved
- Decision: Building placement uses a hybrid approach: placement appears flexible to the player, while an underlying grid governs positioning.
- Implications:
  - The grid provides consistent spatial alignment and a reliable basis for placement validation, spacing, and future building interactions.
  - The interface should avoid making placement feel rigid or visibly constrained to obvious square cells.
  - The underlying grid can support predictable object footprints and efficient spatial calculations.
- Not decided by this entry:
  - Grid cell dimensions and whether different object types use different footprint sizes.
  - Whether rotation, snapping strength, and fine position offsets are supported.
  - Exact placement feedback and collision/overlap rules.


### WD-038 — Multiple Building Size Classes
- Status: Approved
- Decision: Buildings may have varied sizes, broadly including small, medium, and large footprints, while following the underlying placement grid defined in WD-037.
- Implications:
  - Different building sizes support visual and functional variety without abandoning consistent spatial placement.
  - Building footprints should align with the shared placement system.
- Not decided by this entry:
  - Exact footprint dimensions, proportions, and the number of size variants.
  - Whether any buildings may use irregular footprints or special placement rules.


### WD-039 — Right-Angle Building Rotation
- Status: Approved
- Decision: Buildings may be rotated in 90-degree increments during placement.
- Implications:
  - The four-direction rotation rule keeps placement predictable and easy to operate on touch screens.
  - Rotation must remain compatible with each building's grid-aligned footprint.
- Not decided by this entry:
  - Whether every building supports rotation or some have a fixed orientation.
  - The exact rotation control and placement-preview behavior.


### WD-040 — Default Rotation Support for Buildings
- Status: Approved
- Decision: All buildings support 90-degree incremental rotation by default, unless a specific building has a justified technical or design constraint requiring a fixed orientation.
- Implications:
  - Rotation support is the standard behavior rather than a per-building exception that must be designed from scratch.
  - Any fixed-orientation exception must be intentional and documented for that building.
- Not decided by this entry:
  - Which specific buildings, if any, require fixed orientation.


### WD-041 — Placeable Industrial Equipment and Vehicles
- Status: Approved
- Decision: Players can place both buildings and non-building assets such as industrial machinery, equipment, storage units, and vehicles on their own plots.
- Implications:
  - The player's plot supports a broader industrial layout rather than buildings alone.
  - Placeable assets should use a coherent placement system, while behavior can differ by asset type: some assets are stationary and others can move.
- Not decided by this entry:
  - Which asset categories are directly placeable, movable, or restricted to predefined positions.
  - Whether every asset uses the same footprint, rotation, and placement rules.


### WD-042 — Vehicle Movement Within the Player Plot
- Status: Approved
- Decision: Vehicles can move within the player's own plot.
- Implications:
  - Vehicles can travel between relevant locations such as warehouses, factories, and loading areas.
  - Vehicle movement can make industrial operations visible within the player's space.
- Not decided by this entry:
  - Whether routes are manually assigned or selected automatically.
  - Traffic rules, pathfinding details, movement speed, and collision behavior.


### WD-043 — Player-Built Roads and Traffic Areas
- Status: Approved
- Decision: Players can build roads and designated traffic areas on their own plots.
- Implications:
  - Players can organize movement between buildings, machinery, storage, and loading areas.
  - Roads and traffic areas form part of the player's industrial layout.
- Not decided by this entry:
  - Road shapes, widths, surface types, and placement controls.
  - Whether vehicles are required to follow roads or may also travel across open ground.


### WD-044 — Roads Used for Vehicle Routing
- Status: Approved
- Decision: Vehicles use player-built roads and traffic areas for movement within the player's plot.
- Implications:
  - Roads have a functional gameplay role, not merely a decorative one.
  - The road layout must provide usable connections between relevant destinations.
- Not decided by this entry:
  - Whether vehicles can leave roads when necessary.
  - Detailed routing, traffic, collision, and road-connection rules.


### WD-045 — Locked Land Remains Visible
- Status: Approved
- Decision: The full final plot is visible from the beginning, including sections that have not yet been unlocked; locked sections cannot be used for construction.
- Implications:
  - Players can see the overall size and shape of the land they may eventually develop.
  - The visible locked area communicates future expansion without hiding it behind fog or omitting it from the scene.
- Not decided by this entry:
  - The exact visual treatment used to distinguish locked sections from unlocked sections.


### WD-046 — Darkened Natural Surface for Locked Land
- Status: Approved
- Decision: Locked land sections use the same soil-and-grass surface treatment as unlocked land, but with a darker appearance.
- Implications:
  - Locked sections remain visually consistent with the overall plot surface.
  - The darker treatment distinguishes unavailable sections without adding prominent icons or extra visual clutter.
- Not decided by this entry:
  - Exact color values and the strength of the darkening.
  - Whether a subtle boundary or other secondary cue is also needed for accessibility.


### WD-047 — Subtle Boundaries for Locked Land Sections
- Status: Approved
- Decision: Locked land sections are separated by very subtle surface boundary lines. When a section is unlocked, its internal boundary line fades away so the expanded buildable area reads as one continuous plot.
- Implications:
  - Players can understand the expansion sections without prominent grid lines across the whole land.
  - The unlocked area remains visually cohesive as it grows.
  - Boundary treatment should remain understated and consistent with the soil-and-grass surface.
- Not decided by this entry:
  - Exact line color, thickness, opacity, and fade behavior.


### WD-048 — Medium Starting Land Section
- Status: Approved
- Decision: The player's initial unlocked land section is medium-sized, providing room for several starter buildings, storage, and basic access routes.
- Implications:
  - The starting area supports a meaningful initial industrial layout without giving away too much of the land intended for progression.
  - The initial section remains part of the central, symmetric expansion plan established in earlier decisions.
- Not decided by this entry:
  - Exact dimensions, grid-cell count, and the precise starter building capacity.


### WD-049 — Empty Starting Plot
- Status: Approved
- Decision: The player's starting unlocked land section is empty at the beginning of the game; no buildings or equipment are pre-placed.
- Implications:
  - Players create their own initial layout and decide where to place their first buildings and equipment.
  - The starting experience should provide clear guidance so an empty plot does not feel confusing or directionless.
- Not decided by this entry:
  - The exact tutorial, starter objectives, and initial asset acquisition flow.


### WD-050 — Guided First Industrial Setup
- Status: Approved
- Decision: The game guides the player through the first industrial setup in stages, while allowing the player to choose where buildings and equipment are placed.
- Implications:
  - Early guidance helps players understand the basic placement and setup loop.
  - Guidance should teach rather than force exact coordinates or a single rigid layout.
- Not decided by this entry:
  - The exact tutorial steps, objectives, pacing, and whether guidance can be skipped.


### WD-051 — Stylized Semi-Realistic Industrial Buildings
- Status: Approved
- Decision: Industrial buildings use a stylized semi-realistic visual style with simplified forms and restrained detail.
- Implications:
  - Building designs remain recognizable as industrial facilities while fitting the established world art direction.
  - Detail density should be controlled for clear readability and efficient mobile rendering.
- Not decided by this entry:
  - Specific architectural language, material palette, color scheme, and individual building designs.


### WD-052 — Varied but Cohesive Industrial Colors
- Status: Approved
- Decision: Industrial buildings use a broader range of colors while maintaining a coordinated visual palette.
- Implications:
  - Different facilities can be visually distinguishable without making the industrial area feel chaotic.
  - Color choices should remain consistent with the stylized semi-realistic art direction in WD-051.
- Not decided by this entry:
  - The exact palette, color assignments by industry, and material-specific color rules.


### WD-053 — Varied Building Heights
- Status: Approved
- Decision: Industrial buildings use varied heights, including low, medium, and tall structures.
- Implications:
  - Height variation creates a more visually interesting industrial skyline and helps distinguish facility types.
  - Building heights must preserve readability of the plot and important gameplay objects from the isometric camera.
- Not decided by this entry:
  - Exact height ranges and which building categories use each height.


### WD-054 — Restrained Building Animations
- Status: Approved
- Decision: A limited number of important buildings may have subtle animated details, such as rotating fans, chimney smoke, or warning lights.
- Implications:
  - Animation is selective and supports visual identity rather than making every building continuously animated.
  - Effects should remain restrained and must not distract from gameplay or impair mobile performance.
- Not decided by this entry:
  - Which specific buildings receive animations and the exact effects used.


### WD-055 — Stylized Semi-Realistic Industrial Equipment
- Status: Approved
- Decision: Industrial machinery and equipment use a stylized semi-realistic visual style with simplified forms and restrained detail, consistent with the industrial buildings.
- Implications:
  - Equipment should remain recognizable and visually coherent with the established world art direction.
  - Detail density should be controlled for clear readability and efficient mobile rendering.
- Not decided by this entry:
  - Specific equipment designs, material treatments, and category-specific visual differences.


### WD-056 — Limited Machinery Animations
- Status: Approved
- Decision: Machinery may use simple, restrained animations during operation, such as rotating parts, moving components, and indicator lights.
- Implications:
  - Animations should communicate that equipment is operating without becoming visually distracting.
  - Animation complexity and frequency should remain suitable for mobile performance.
- Not decided by this entry:
  - Which machine categories animate, exact animation behaviors, and performance budgets.

## Working Principles
- Record approved decisions separately from temporary assumptions and open questions.
- Validate major world rules against gameplay, technical feasibility, and mobile performance before implementation.
- Do not treat undecided details as approved requirements.

## Open Questions
1. What is the macro-structure of the world: one large continent, multiple continents, or an archipelago?
2. How should the playable world expand: fixed world, staged expansion, or procedurally generated regions?
3. How do players travel, trade, and interact across separate plots?
4. What are the exact length and width of a player's plot?
6. What are the initial area size and the number and dimensions of land sections?
7. What progression requirements or costs unlock additional land?
8. What is the precise section grid and unlock sequence needed to maintain symmetry around the central starting area?
9. What is the exact arrangement and proportion of natural region types around the shared player-plot environment?

### WD-057 — Stylized Semi-Realistic Vehicles
- Status: Approved
- Decision: Vehicles used within the player's plot, such as trucks, tractors, and forklifts, use a stylized semi-realistic visual style with simplified forms and restrained detail, consistent with industrial buildings and machinery.
- Implications:
  - Vehicles should be readily recognizable by type while fitting the established world art direction.
  - Detail density should be controlled to preserve clear readability and efficient mobile rendering.
  - Vehicle designs should remain visually coherent with the machinery and buildings defined in WD-051 and WD-055.
- Not decided by this entry:
  - Specific vehicle models, proportions, colors, and category-specific details.
  - Whether different vehicle classes use distinct visual treatments beyond their recognizable forms.

### WD-058 — Natural Vehicle Movement Animation
- Status: Approved
- Decision: Moving vehicles use restrained movement animations that communicate natural operation, including wheel rotation, steering or visible directional changes, and smooth turning where appropriate.
- Implications:
  - Vehicle motion should feel more natural than simple rigid translation while remaining readable from the isometric camera.
  - Animation detail should be proportional to vehicle type and movement context.
  - Movement and animation must remain efficient for mobile performance.
- Not decided by this entry:
  - Exact steering, wheel, suspension, and turning behaviors for each vehicle class.
  - Vehicle speeds, acceleration, braking, and traffic interaction rules.

### WD-059 — Subtle Idle Animations for Active Stationary Vehicles
- Status: Approved
- Decision: Stationary vehicles may show subtle idle animations when their engines or systems are active, such as illuminated lights or gentle engine vibration. Vehicles that are switched off remain visually still.
- Implications:
  - Idle animation communicates that a stationary vehicle is active without requiring it to move.
  - Effects should be subtle, context-appropriate, and limited to vehicles whose operating state justifies them.
  - Idle effects must remain lightweight and suitable for mobile performance.
- Not decided by this entry:
  - Which vehicle classes support idle effects and which specific effects they use.
  - Exact animation intensity, timing, and operating-state rules.

### WD-060 — Basic Vehicle Route Separation
- Status: Approved
- Decision: In the initial version, vehicles follow defined routes within the player's plot and avoid colliding with one another. Advanced coordination for shared routes and traffic management is not required.
- Implications:
  - Vehicle routes and movement rules should support predictable operation without introducing a full traffic simulation.
  - Collision avoidance should prevent vehicles from physically overlapping or blocking one another during normal operation.
  - The system should remain lightweight and suitable for mobile performance.
- Not decided by this entry:
  - Whether routes are assigned manually or generated automatically.
  - How vehicles behave when routes cross, become blocked, or have no valid alternative.
  - Detailed right-of-way, waiting, and rerouting rules.

### WD-061 — Automatic Vehicle Route Finding
- Status: Approved
- Decision: The game automatically determines suitable routes for vehicles moving between their relevant origin and destination points within the player's plot. Players do not need to manually draw or assign each vehicle's route.
- Implications:
  - Vehicle routing should use the player's road and traffic-area network defined in WD-043 and WD-044.
  - The system should reduce routine route-management work for players.
  - Route finding and movement must remain predictable and efficient for mobile performance.
- Not decided by this entry:
  - How destinations and origin points are assigned.
  - The pathfinding algorithm and route optimization criteria.
  - Behavior when no valid route exists or a route becomes blocked.

### WD-062 — Automatic Rerouting Around Blocked Routes
- Status: Approved
- Decision: When a vehicle's current route becomes blocked, the game attempts to find a valid alternative route automatically and continue the trip. If no valid alternative exists, the vehicle waits until a route becomes available.
- Implications:
  - Rerouting should work with the automatic route-finding system defined in WD-061.
  - Vehicles should not become permanently stuck merely because their original route is temporarily blocked.
  - Rerouting and blockage checks should remain efficient and predictable for mobile performance.
- Not decided by this entry:
  - How often the system retries route finding.
  - How blockages are detected and what qualifies as a valid alternative route.
  - Whether players receive a notification when no alternative route is available.

### WD-063 — Fixed Vehicle Speeds by Vehicle Type
- Status: Approved
- Decision: In the initial version, vehicle speeds are predefined by vehicle type. Players cannot directly adjust individual vehicle speeds.
- Implications:
  - Different vehicle classes may have different fixed speeds appropriate to their roles and characteristics.
  - Vehicle movement remains predictable and requires less micromanagement.
  - Speed values should be balanced with route length, gameplay pacing, and mobile simulation performance.
- Not decided by this entry:
  - Exact speed values for each vehicle class.
  - Whether temporary effects or later upgrades may modify vehicle speed.

### WD-064 — Stop and Wait at Assigned Destination
- Status: Approved
- Decision: When a vehicle reaches its assigned destination, it stops at the designated location and waits for its next task. It does not automatically return to its origin after completing a trip.
- Implications:
  - Vehicle destinations can serve as meaningful operational positions within the player's industrial layout.
  - The next task or movement is determined by the game's logistics and production systems.
  - Vehicles should remain stationary at the destination until another valid task is assigned.
- Not decided by this entry:
  - How the next task is assigned and how long a vehicle may wait.
  - Whether vehicles use dedicated parking or staging positions at destinations.

### WD-065 — Designated Vehicle Stopping Positions
- Status: Approved
- Decision: Each operational destination that receives vehicles must provide designated stopping positions for them.
- Implications:
  - Vehicles stop at defined positions rather than choosing arbitrary free space near a destination.
  - Stopping positions help prevent vehicle overlap and preserve orderly movement around facilities.
  - Destination layouts should account for the stopping capacity needed by their expected vehicle traffic.
- Not decided by this entry:
  - Whether stopping positions are built separately, included in facility footprints, or provided by road/loading-area assets.
  - The number and dimensions of stopping positions at each destination.
  - What happens when all stopping positions are occupied.

### WD-066 — Retry Destination When All Stopping Positions Are Occupied
- Status: Approved
- Decision: If all designated stopping positions at a destination are occupied, an arriving vehicle does not wait in the entrance route. It leaves the immediate destination area and retries the delivery or task later.
- Implications:
  - Vehicles should not block the destination entrance or obstruct other traffic while waiting for capacity.
  - The logistics system must retain the pending task and arrange a later retry.
  - Retry behavior should avoid unnecessary repeated trips or excessive route calculations.
- Not decided by this entry:
  - The retry interval and whether it uses a fixed delay or availability checks.
  - Where the vehicle waits or what other task it may perform before retrying.
  - How the system prioritizes multiple vehicles waiting to access the same destination.

### WD-067 — First-Come-First-Served Destination Retry Priority
- Status: Approved
- Decision: When multiple vehicles are waiting to retry access to the same destination, priority is given to the vehicle that arrived and became pending earlier.
- Rationale: This keeps destination access predictable and avoids introducing a mission-priority system in the initial version.
- Not decided by this entry: Exact retry timing and how the system detects newly available stopping positions.

### WD-068 — Fixed Road Width in Initial Version
- Status: Approved
- Decision: Road width is fixed in the initial version; players cannot choose or customize the width of individual roads.
- Implications:
  - Road construction and vehicle routing use a consistent, predefined road width.
  - The initial road-building system remains simpler to understand, implement, and balance.
  - Vehicle dimensions and traffic capacity must be designed around the selected standard road width.
- Not decided by this entry:
  - The exact standard road width.
  - Whether multiple road classes or customizable widths may be introduced in a later version.

### WD-069 — Orthogonal Road Layout in Initial Version
- Status: Approved
- Decision: In the initial version, roads are built using straight horizontal and vertical segments aligned to the construction grid. Diagonal road segments are not supported.
- Implications:
  - Road placement and connectivity remain simple and predictable.
  - Vehicle routing can use a consistent orthogonal road network.
  - The rule aligns with the fixed road width defined in WD-068.
- Not decided by this entry:
  - Exact road connection and intersection shapes.
  - Whether curved or diagonal roads may be introduced in a later version.

### WD-070 — Roads Cannot Pass Under Buildings
- Status: Approved
- Decision: In the initial version, roads cannot be placed beneath or pass through buildings. Road segments must occupy clear, buildable space that is not covered by a building footprint.
- Implications:
  - Road placement validation must prevent overlap with building footprints.
  - Vehicle routes remain on an explicit road network with clear spatial separation from buildings.
  - Players must plan access routes and building placement together.
- Not decided by this entry:
  - Whether roads may pass beneath other non-building assets.
  - Whether buildings require a road connection or direct access to a road.

### WD-071 — Road Access Required Only for Vehicle-Served Facilities
- Status: Approved
- Decision: Only operational buildings and facilities that receive, dispatch, or otherwise require vehicle traffic must have road access. Buildings that do not use vehicles are not required to connect to the road network.
- Implications:
  - Road connectivity is determined by a building's operational role, not by a universal rule for all buildings.
  - Players retain flexibility when placing buildings that do not participate in vehicle logistics.
  - Vehicle-served facilities must provide valid access to the road network and their designated stopping positions.
- Not decided by this entry:
  - The exact categories of buildings that require road access.
  - Whether access is checked at placement time, when assigning a task, or both.

### WD-072 — Road Access Validation Before Vehicle Operations
- Status: Approved
- Decision: If a player assigns a vehicle-based operation to a building or facility without valid road access, the game prevents that operation from starting and clearly indicates that road access must be provided first.
- Implications:
  - Road access is validated when a vehicle-based operation is requested, not imposed on every building at construction time.
  - The player receives actionable feedback explaining why the operation cannot begin.
  - Once valid road access is established, the operation can proceed subject to the normal logistics rules.
- Not decided by this entry:
  - The exact user-interface message and visual indicator.
  - The detailed criteria for a valid road connection.

### WD-073 — Road Construction Cost Based on Length
- Status: Approved
- Decision: Building roads has an in-game cost calculated from the total length of road constructed, rather than charging separately for each placement action or individual segment.
- Implications:
  - Extending a road farther incurs a proportionally greater construction cost.
  - The cost calculation should be consistent whether the player builds a road in one continuous action or several connected actions.
  - The road-building interface should communicate the estimated cost before the player confirms construction.
- Not decided by this entry:
  - The exact cost per unit of road length.
  - Which in-game resource or currency pays for road construction.
  - Whether road removal refunds any construction cost.

### WD-074 — No Refund for Road Removal
- Status: Approved
- Decision: Removing or demolishing a road does not refund its original construction cost.
- Implications:
  - Road construction remains a committed expenditure.
  - Players should review the planned route and displayed construction cost before confirming.
  - The rule prevents repeated build-and-remove actions from being used to recover or exploit construction costs.
- Not decided by this entry:
  - Whether road removal itself has an additional demolition cost.
  - Whether removed road materials have any separate salvage value.

### WD-075 — Roads Cannot Be Moved Directly
- Status: Approved
- Decision: In the initial version, players cannot directly move or relocate an existing road. To change a road's route, the player removes the old road and constructs a new one.
- Implications:
  - Road layout changes use the existing removal and construction rules.
  - Removed roads do not refund their original construction cost, as defined in WD-074.
  - The road-building system avoids a separate relocation mechanic and its associated validation and cost rules.
- Not decided by this entry:
  - Whether road removal requires a confirmation step.
  - Whether road removal itself has an additional cost.

### WD-076 — Prevent Road Removal While Occupied by a Moving Vehicle
- Status: Approved
- Decision: A road segment currently occupied by a moving vehicle cannot be removed until the vehicle has cleared that segment.
- Implications:
  - Road-removal validation must detect vehicles currently occupying the affected segment.
  - The player is prevented from removing the occupied segment and may retry after the vehicle passes.
  - This avoids deleting road space from underneath a moving vehicle and keeps vehicle movement predictable.
- Not decided by this entry:
  - The exact user-interface feedback shown when removal is blocked.
  - Whether a multi-segment removal action is rejected entirely or only the occupied segments are excluded.

### WD-077 — Prevent Road Removal That Disconnects Active Vehicle Routes
- Status: Approved
- Decision: The game prevents removal of a road segment if doing so would leave an active vehicle operation without a valid route to its destination. The player must establish a valid alternative route before removing the segment.
- Implications:
  - Road-removal validation checks the impact on active vehicle routes.
  - Existing vehicle operations are not knowingly left without a valid route by a confirmed road-removal action.
  - The player receives clear feedback that an alternative route is required before removal.
- Not decided by this entry:
  - Whether the validation considers only vehicles currently moving or all active assigned trips.
  - The exact user-interface feedback and route-preview behavior.

### WD-078 — Dual Supply of Industrial Inputs
- Status: Approved
- Decision: Players can obtain industrial input materials either by purchasing them from the market or by producing them through their own buildings and facilities.
- Implications:
  - New players can begin production without first building a complete upstream supply chain.
  - Players can invest in self-sufficient or partially integrated production chains as they progress.
  - Market purchasing and in-house production are both valid supply paths for factory inputs.
- Not decided by this entry:
  - Market availability, pricing, and trading rules.
  - Whether inputs can be sourced from other players.
  - How inventory is allocated between market purchases and in-house production.

### WD-079 — Hybrid Product Storage
- Status: Approved
- Decision: Factories have limited built-in storage capacity for their produced goods. Players can build separate warehouses to provide additional storage capacity.
- Implications:
  - Production does not require a separate warehouse immediately.
  - Dedicated warehouses support larger-scale production and inventory management.
- Not decided by this entry:
  - Exact built-in factory storage capacity.
  - Warehouse sizes, costs, and upgrade rules.
  - Whether warehouses are shared across facilities or require transport links.
  - What happens when all available storage is full.

### WD-080 — Production Stops When Storage Is Full
- Status: Approved
- Decision: When a factory's available storage capacity is full, that factory's production stops until storage space becomes available.
- Implications:
  - Produced goods are not silently discarded to make room for continued production.
  - Storage capacity and the removal or dispatch of stored goods directly affect production continuity.
  - The rule applies to the factory's own available storage; separate warehouse capacity contributes only according to the storage-access rules defined by the logistics system.
- Not decided by this entry:
  - Whether a factory can use capacity in a separate warehouse directly or must transfer goods through vehicles.
  - Whether production resumes automatically as soon as sufficient space becomes available.
  - Whether partially completed production cycles pause and resume or restart.

### WD-081 — Warehouse Transfers Require Vehicles
- Status: Approved
- Decision: Materials and products are transferred between factories and separate warehouses by vehicles. Factories do not have direct, instantaneous access to inventory stored in separate warehouses.
- Implications:
  - Transfers between facilities are part of the physical logistics system and use the road network and vehicle operations.
  - Storage in a separate warehouse does not automatically make goods available to a factory; a vehicle transfer is required.
  - Vehicle capacity, loading and unloading, destination access, and travel time can meaningfully affect production supply and continuity.
- Not decided by this entry:
  - Whether a factory's own built-in storage is directly available to its production process.
  - Whether warehouse-to-factory and factory-to-warehouse transfers are automatically dispatched or require player configuration.
  - The exact loading, unloading, and transfer-capacity rules.

### WD-082 — Player-Configured, Automatically Executed Supply Transfers
- Status: Approved
- Decision: The player specifies the source facility or warehouse and the destination factory for a supply flow. The game then automatically manages the required vehicle dispatches and transfers according to the destination factory's needs.
- Implications:
  - Players retain control over where a factory obtains its inputs and where those inputs are sent.
  - Players do not need to create a separate manual transport mission for every shipment.
  - Automatic dispatch must operate within the existing vehicle, road-access, route, stopping-position, and storage-capacity rules.
  - Supply configuration is distinct from the execution of individual deliveries.
- Not decided by this entry:
  - Whether the player sets a target stock level, a minimum threshold, or another replenishment rule.
  - How the system prioritizes multiple factories competing for the same source inventory or vehicles.
  - How it behaves when the source has insufficient stock, vehicles are unavailable, or a route is blocked.

### WD-083 — Player-Defined Target Stock for Automatic Replenishment
- Status: Approved
- Decision: The player sets a target stock level for the input materials required by each factory. The automatic supply system uses that target to determine when and how much material to replenish.
- Implications:
  - Replenishment is planned before a factory's input stock is completely depleted.
  - Players can tune inventory buffers to balance production continuity against storage usage and transport activity.
  - The game handles routine replenishment deliveries after the player configures the target.
- Not decided by this entry:
  - Whether the target is configured separately for each input material or as a combined factory setting.
  - Whether replenishment fills all the way to the target or uses shipment batches.
  - How target stock is constrained by available storage, source inventory, vehicle capacity, and transport availability.

### WD-084 — Player-Defined Factory Supply Priority
- Status: Approved
- Decision: The player can assign supply priorities to factories connected to the same source inventory. When available stock is insufficient to satisfy all replenishment needs, the automatic supply system serves higher-priority factories first.
- Implications:
  - Players can protect critical production chains when source materials are scarce.
  - Supply allocation remains a strategic player decision while individual dispatches remain automated.
  - The priority rule applies when factories compete for the same available source inventory.
- Not decided by this entry:
  - The number of priority levels and their user-interface representation.
  - How factories at the same priority level share limited stock.
  - Whether priorities apply across all input materials or can be configured separately by material.

### WD-085 — Request Order for Equal Supply Priority
- Status: Approved
- Decision: When factories with equal supply priority compete for insufficient stock at the same source, replenishment requests are served in the order they were received (first come, first served).
- Not decided by this entry:
  - Handling simultaneous requests and partial shipments.
  - Whether waiting requests retain their position after a configuration change.

### WD-086 — Partial Supply Shipments
- Status: Approved
- Decision: If the source has insufficient materials to fulfill a replenishment request in full, the available quantity is dispatched rather than waiting for the full requested amount.
- Implications:
  - Partial deliveries can support continued production.
  - Existing supply priorities and request-order rules still apply.
- Not decided by this entry:
  - Minimum shipment size and handling of the unfulfilled remainder.

### WD-087 — Production Stops on Input Shortage
- Status: Approved
- Decision: If a factory runs out of required input materials, production stops until new materials arrive. The game does not automatically purchase replacement inputs from the market.
- Implications:
  - Market purchases remain a player-controlled economic decision.
  - Production can continue only when required inputs are available.
- Not decided by this entry:
  - Whether production resumes automatically when inputs arrive.
  - How partially completed production cycles are handled.

### WD-088 — Configurable Production Restart
- Status: Approved
- Decision: Restart after an input shortage is configurable, supporting both automatic resumption when production conditions are met and manual resumption on player command.
- Default mode: Manual. The player must issue a restart command after an input shortage unless automatic restart has been enabled.
- Configuration scope: Each factory has its own independent restart setting.
- Not decided by this entry:
  - None for this decision.
  - Handling of partially completed production cycles.

### WD-089 — Configurable Restart After Storage-Full Interruption
- Status: Approved
- Decision: When production stops because the factory's available storage is full, its restart behavior after storage space becomes available is configurable independently for each factory. The player can choose manual restart or automatic restart.
- Default mode: Manual, consistent with the default restart behavior defined in WD-088.
- Implications:
  - Freeing storage space does not restart production automatically when the factory is set to manual mode.
  - Each factory can use a restart behavior suited to the player's operational preferences.
- Not decided by this entry:
  - None for the restart configuration itself.
