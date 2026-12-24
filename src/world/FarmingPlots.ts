import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GRID_CONFIG, type GridPosition } from '../core/GridSystem';
import { INITIAL_PLOTS } from '../core/PlotDefinitions';
import { WORLD_PALETTE } from '../core/WorldPalette';

export interface FarmingPlots {
  hitAreas: THREE.Mesh[];
  worldRoot?: THREE.Group;
  setSelectedPlot(plotIndex: number | null): void;
  setPlotGridPosition(plotIndex: number, position: GridPosition): void;
  setPlotVisible(plotIndex: number, visible: boolean): void;
}

/**
 * Farming plot model v2:
 * a single sculpted field surface inside a substantial, joined timber frame.
 * Unlike the previous three repeated soil mounds, the soil is one continuous
 * piece of geometry with four broad cultivation channels shaped into it.
 */
export function createFarmingPlots(scene: THREE.Object3D): FarmingPlots {
  const root = new THREE.Group();
  scene.add(root);

  const hitAreas: THREE.Mesh[] = [];
  const outlines = new Map<number, THREE.LineSegments>();
  const groups = new Map<number, THREE.Group>();

  function makeWoodTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable for plot wood texture');
    ctx.fillStyle = '#b98553';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Long, irregular fibers follow the board direction; contrast is deliberately restrained.
    let seed = 73129;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 420; i++) {
      const y = random() * canvas.height;
      const x = random() * canvas.width;
      const length = 28 + random() * 260;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + length * 0.28, y - 2 + random() * 4,
        x + length * 0.72, y - 2 + random() * 4, x + length, y - 1 + random() * 2);
      ctx.strokeStyle = random() > 0.48
        ? `rgba(91, 55, 31, ${0.035 + random() * 0.075})`
        : `rgba(255, 221, 170, ${0.025 + random() * 0.065})`;
      ctx.lineWidth = 0.5 + random() * 2.2;
      ctx.stroke();
    }
    // A few subtle knots make the timber read as wood rather than a flat brown material.
    for (let i = 0; i < 5; i++) {
      const x = 35 + random() * 440;
      const y = 18 + random() * 220;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.8, 0.55);
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 3 + ring * 3, 1.5 + ring * 1.2, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(83, 49, 29, ${0.12 - ring * 0.025})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.restore();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  function makeEarthTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable for plot soil texture');
    const image = ctx.createImageData(canvas.width, canvas.height);
    let seed = 19471;
    const random = () => {
      seed = (seed * 1103515245 + 12345) >>> 0;
      return seed / 4294967296;
    };
    const noise = new Float32Array(canvas.width * canvas.height);
    for (let i = 0; i < noise.length; i++) noise[i] = random();
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const i = y * canvas.width + x;
        const broad = noise[((y >> 4) << 4) * canvas.width + ((x >> 4) << 4)] ?? 0.5;
        const medium = noise[((y >> 2) << 2) * canvas.width + ((x >> 2) << 2)] ?? 0.5;
        const fine = noise[i];
        const furrow = Math.pow(Math.max(0, Math.cos((y / canvas.height) * Math.PI * 8)), 18);
        const value = 0.52 + (broad - 0.5) * 0.24 + (medium - 0.5) * 0.18 +
          (fine - 0.5) * 0.16 - furrow * 0.055;
        const p = i * 4;
        const grain = Math.round(220 + value * 28);
        image.data[p] = grain;
        image.data[p + 1] = grain;
        image.data[p + 2] = grain;
        image.data[p + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  const woodTexture = makeWoodTexture();
  const earthTexture = makeEarthTexture();
  const wood = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: woodTexture,
    roughness: 0.88,
  });
  const woodTop = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: woodTexture,
    roughness: 0.82,
  });
  const endGrain = new THREE.MeshStandardMaterial({ color: '#795337', roughness: 0.96 });
  const soilSide = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.furrow, roughness: 1 });
  const soilClod = new THREE.MeshStandardMaterial({ color: '#b88b60', roughness: 1 });
  const soilClodShade = new THREE.MeshStandardMaterial({ color: '#79583b', roughness: 1 });
  const earth = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: earthTexture,
    bumpMap: earthTexture,
    bumpScale: 0.012,
    roughness: 1,
    vertexColors: true,
  });

  function roundedBox(
    size: [number, number, number],
    radius: number,
  ): THREE.BufferGeometry {
    return new RoundedBoxGeometry(...size, 2, radius);
  }

  function addPart(
    parent: THREE.Group,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    at: [number, number, number],
    rotation?: [number, number, number],
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    if (rotation) mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function makeSculptedEarth(width: number, depth: number): THREE.BufferGeometry {
    // A continuous surface: broad raised planting lanes separated by four
    // gently winding irrigation channels. The variation is deterministic.
    const nx = 48;
    const nz = 40;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const base = new THREE.Color(WORLD_PALETTE.soil);
    const light = new THREE.Color('#ad8158');
    const dark = new THREE.Color(WORLD_PALETTE.furrow);

    for (let iz = 0; iz <= nz; iz++) {
      const v = iz / nz;
      for (let ix = 0; ix <= nx; ix++) {
        const u = ix / nx;
        const wave = v * Math.PI * 8 + 0.28 * Math.sin(u * Math.PI * 2.2);
        const ridge = (0.5 + 0.5 * Math.cos(wave));
        const broadVariation =
          0.004 * Math.sin(u * 17 + v * 9) +
          0.003 * Math.sin(u * 31 - v * 13);
        const channel = Math.pow(1 - ridge, 3.2);
        const edgeFade = Math.min(1, u * 9, (1 - u) * 9, v * 9, (1 - v) * 9);
        const y = 0.145 + edgeFade * (0.018 + 0.048 * ridge + broadVariation - 0.022 * channel);
        positions.push((u - 0.5) * width, y, (v - 0.5) * depth);

        const shade = 0.22 * channel + 0.035 * (0.5 + 0.5 * Math.sin(u * 21 + v * 14));
        const color = base.clone().lerp(light, 0.24 + ridge * 0.25).lerp(dark, shade);
        colors.push(color.r, color.g, color.b);
      }
    }

    for (let z = 0; z < nz; z++) {
      for (let x = 0; x < nx; x++) {
        const a = z * (nx + 1) + x;
        const b = a + nx + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function createPlot(
    position: THREE.Vector3,
    id: number,
    footprint: { width: number; depth: number },
  ): void {
    const width = footprint.width * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
    const depth = footprint.depth * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
    const rail = 0.12;
    const innerW = width - rail * 2 - 0.045;
    const innerD = depth - rail * 2 - 0.045;
    const halfW = width / 2;
    const halfD = depth / 2;

    const group = new THREE.Group();
    group.position.copy(position);
    root.add(group);
    groups.set(id, group);

    // Dark, compact soil body gives the field a real cut edge and ground contact.
    addPart(
      group,
      roundedBox([width - 0.025, 0.16, depth - 0.025], 0.035),
      soilSide,
      [0, 0.015, 0],
    );

    // One sculpted earth sheet replaces the old row-by-row mound construction.
    addPart(group, makeSculptedEarth(innerW, innerD), earth, [0, 0, 0]);

    // Low-profile, irregular soil aggregates sit on the sculpted surface.
    // They add tactile scale without occupying the planting lanes as large props.
    let clodSeed = 9127 + id * 101;
    const randomClod = () => {
      clodSeed = (clodSeed * 1664525 + 1013904223) >>> 0;
      return clodSeed / 4294967296;
    };
    for (let i = 0; i < 22; i++) {
      const u = 0.07 + randomClod() * 0.86;
      const v = 0.07 + randomClod() * 0.86;
      const wave = v * Math.PI * 8 + 0.28 * Math.sin(u * Math.PI * 2.2);
      const ridge = 0.5 + 0.5 * Math.cos(wave);
      const broadVariation =
        0.004 * Math.sin(u * 17 + v * 9) +
        0.003 * Math.sin(u * 31 - v * 13);
      const channel = Math.pow(1 - ridge, 3.2);
      const edgeFade = Math.min(1, u * 9, (1 - u) * 9, v * 9, (1 - v) * 9);
      const surfaceY = 0.145 + edgeFade *
        (0.018 + 0.048 * ridge + broadVariation - 0.022 * channel);
      const radius = 0.004 + randomClod() * 0.008;
      const clod = new THREE.Mesh(
        new THREE.DodecahedronGeometry(radius, 0),
        i % 4 === 0 ? soilClodShade : soilClod,
      );
      clod.position.set((u - 0.5) * innerW, surfaceY + radius * 0.28, (v - 0.5) * innerD);
      clod.scale.set(1.45, 0.42 + randomClod() * 0.22, 0.82);
      clod.rotation.set(randomClod() * 0.3, randomClod() * Math.PI, randomClod() * 0.3);
      clod.castShadow = true;
      group.add(clod);
    }

    // Four substantial timber rails, joined around the corners.
    const railY = 0.175;
    const railH = 0.16;
    const railTop = railY + railH / 2;
    const railCapY = railTop + 0.012;
    const railCapH = 0.024;
    const xRailLength = width + 0.015;
    const zRailLength = depth - rail * 2 + 0.02;

    for (const z of [-halfD + rail / 2, halfD - rail / 2]) {
      addPart(group, roundedBox([xRailLength, railH, rail], 0.018), wood, [0, railY, z]);
      addPart(group, roundedBox([xRailLength + 0.012, railCapH, rail + 0.018], 0.012),
        woodTop, [0, railCapY, z]);
    }
    for (const x of [-halfW + rail / 2, halfW - rail / 2]) {
      addPart(group, roundedBox([rail, railH, zRailLength], 0.018), wood, [x, railY, 0]);
      addPart(group, roundedBox([rail + 0.018, railCapH, zRailLength + 0.012], 0.012),
        woodTop, [x, railCapY, 0]);
    }

    // Four shaped corner joints visually lock the frame together.
    for (const x of [-halfW + rail / 2, halfW - rail / 2]) {
      for (const z of [-halfD + rail / 2, halfD - rail / 2]) {
        addPart(group, roundedBox([0.105, 0.19, 0.105], 0.018), woodTop,
          [x, railY + 0.008, z]);
        addPart(group, new THREE.CylinderGeometry(0.012, 0.012, 0.004, 10),
          endGrain, [x, railCapY + 0.014, z]);
      }
    }

    // Merge static meshes by material. Interaction and selection stay separate.
    const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const child of [...group.children]) {
      if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
      child.updateMatrix();
      const geometry = child.geometry.index
        ? child.geometry.toNonIndexed()
        : child.geometry.clone();
      geometry.applyMatrix4(child.matrix);
      const list = batches.get(child.material) ?? [];
      list.push(geometry);
      batches.set(child.material, list);
      group.remove(child);
    }

    for (const [material, geometries] of batches) {
      const merged = mergeGeometries(geometries, false);
      if (!merged) throw new Error('Unable to merge farming plot geometry');
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      geometries.forEach((geometry) => geometry.dispose());
    }

    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(width + 0.08, 0.32, depth + 0.08)),
      new THREE.LineBasicMaterial({
        color: WORLD_PALETTE.selection,
        transparent: true,
        opacity: 0.95,
      }),
    );
    outline.position.y = 0.2;
    outline.visible = false;
    group.add(outline);
    outlines.set(id, outline);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(
        footprint.width * GRID_CONFIG.tileSize,
        0.5,
        footprint.depth * GRID_CONFIG.tileSize,
      ),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hit.position.y = 0.1;
    hit.userData.plotIndex = id;
    group.add(hit);
    hitAreas.push(hit);
  }

  INITIAL_PLOTS.forEach(({ position, id, footprint }) => {
    createPlot(new THREE.Vector3(...position), id, footprint);
  });

  // Replace the prototype geometry with the approved standalone asset.
  // Existing hit areas, selection outlines, and placement groups stay intact.
  const plotAssetLoader = new GLTFLoader();
  plotAssetLoader.load(
    '/assets/farming-plots/plot_level_01_v043.glb',
    (gltf) => {
      INITIAL_PLOTS.forEach(({ id, footprint }) => {
        const group = groups.get(id);
        if (!group) return;

        const model = gltf.scene.clone(true);
        const sourceBounds = new THREE.Box3().setFromObject(model);
        const sourceSize = sourceBounds.getSize(new THREE.Vector3());
        if (
          !Number.isFinite(sourceSize.x) ||
          !Number.isFinite(sourceSize.z) ||
          sourceSize.x <= 0 ||
          sourceSize.z <= 0
        ) {
          console.error('Invalid farming plot asset bounds: plot_level_01_v043.glb');
          return;
        }

        const targetWidth = footprint.width * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
        const targetDepth = footprint.depth * GRID_CONFIG.tileSize - GRID_CONFIG.visualGap;
        const scale = Math.min(targetWidth / sourceSize.x, targetDepth / sourceSize.z);
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        model.position.x -= (bounds.min.x + bounds.max.x) / 2;
        model.position.z -= (bounds.min.z + bounds.max.z) / 2;
        model.position.y -= bounds.min.y;

        model.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
        });

        // Remove only the temporary procedural meshes. Keep the invisible
        // hit target and selection outline used by the existing interaction.
        for (const child of [...group.children]) {
          if (!(child instanceof THREE.Mesh) || child.userData.plotIndex === id) continue;
          group.remove(child);
          child.geometry.dispose();
        }
        group.add(model);
      });
    },
    undefined,
    (error) => {
      console.error('Unable to load farming plot asset v0.4.3; keeping procedural fallback.', error);
    },
  );

  function setSelectedPlot(plotIndex: number | null): void {
    outlines.forEach((outline, id) => {
      outline.visible = id === plotIndex;
    });
  }

  function setPlotVisible(plotIndex: number, visible: boolean): void {
    const group = groups.get(plotIndex);
    if (group) group.visible = visible;
  }

  function setPlotGridPosition(plotIndex: number, position: GridPosition): void {
    const group = groups.get(plotIndex);
    const definition = INITIAL_PLOTS.find((plot) => plot.id === plotIndex);
    if (!group || !definition) return;

    group.position.set(
      (position.x + definition.footprint.width / 2 - GRID_CONFIG.originCellX) *
        GRID_CONFIG.tileSize,
      0.08,
      (position.z + definition.footprint.depth / 2 - GRID_CONFIG.originCellZ) *
        GRID_CONFIG.tileSize,
    );
  }

  return { hitAreas, setSelectedPlot, setPlotGridPosition, setPlotVisible };
}
