import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WORLD_CONFIG } from '../core/WorldConfig';
import { createTerrainNoise, smoothstep } from './TerrainNoise';
import {
  createGroundBumpTexture,
  createGroundColorTexture,
  createSkirtColorTexture,
} from './TerrainGroundTextures';

/**
 * Base terrain for the player's land.
 *
 * A single rectangular landform: a subtle organic heightfield on top,
 * kept nearly level over the buildable grid strip, and a watertight
 * cut-earth skirt around the edges so the land reads as a solid block
 * from the isometric camera. No environmental features are added here;
 * future layers (paths, vegetation, props) build on top of this surface.
 */

const TERRAIN = WORLD_CONFIG.terrain;
const MIN_X = -TERRAIN.width / 2;
const MAX_X = TERRAIN.width / 2;
const MIN_Z = TERRAIN.centerZ - TERRAIN.depth / 2;
const MAX_Z = TERRAIN.centerZ + TERRAIN.depth / 2;

export interface TerrainSurface {
  readonly group: THREE.Group;
  /** Ground height at world position; future layers use this to sit on the land. */
  heightAt(x: number, z: number): number;
}

/** Plane marker height; only the sign matters when splitting wall rows. */
const WALL_MARKER_HEIGHT = 2;

export function addTerrain(scene: THREE.Scene): TerrainSurface {
  const noise = createTerrainNoise(1337);
  const strip = TERRAIN.keptStrip;

  /**
   * Mostly flat with three gentle octaves: broad swells, medium
   * undulation, and a fine ripple that catches the sunlight. The amplitudes
   * are tuned so the swells still read as calm ground from the isometric
   * camera while producing visible light/shadow modulation. The buildable
   * strip keeps only the fine octave so plots and placement stay level.
   */
  function heightAt(x: number, z: number): number {
    const broad = noise.sample(x * 0.077 + 12.3, z * 0.077 - 4.6) * 0.36;
    const medium = noise.sample(x * 0.26 - 8.8, z * 0.26 + 5.2) * 0.13;
    const fine = noise.sample(x * 0.92 + 3.3, z * 0.92 - 9.1) * 0.04;
    const wild = broad + medium + fine;

    const outsideX = Math.max(strip.minX - x, x - strip.maxX, 0);
    const outsideZ = Math.max(strip.minZ - z, z - strip.maxZ, 0);
    const factor = smoothstep(0, strip.falloff, Math.hypot(outsideX, outsideZ));
    return wild * factor + fine * 0.45 * (1 - factor);
  }

  // Top surface: one heightfield grid, displaced in place.
  const topGeometry = new THREE.PlaneGeometry(
    TERRAIN.width,
    TERRAIN.depth,
    TERRAIN.segmentsX,
    TERRAIN.segmentsZ,
  );
  topGeometry.rotateX(-Math.PI / 2);
  topGeometry.translate(0, 0, TERRAIN.centerZ);
  const topPositions = topGeometry.attributes.position;
  for (let i = 0; i < topPositions.count; i += 1) {
    topPositions.setY(i, heightAt(topPositions.getX(i), topPositions.getZ(i)));
  }
  topGeometry.computeVertexNormals();

  /**
   * One vertical skirt wall. The top row copies the terrain edge heights so
   * the shell is watertight; the bottom row sits at a constant depth.
   */
  function makeWallGeometry(
    length: number,
    segments: number,
    transform: (geometry: THREE.BufferGeometry) => void,
  ): THREE.BufferGeometry {
    const wall = new THREE.PlaneGeometry(length, WALL_MARKER_HEIGHT, segments, 1);
    transform(wall);
    const positions = wall.attributes.position;
    const uvs = wall.attributes.uv;
    // Strata tile repeats roughly every two world units along the wall.
    const uScale = length / 2.05;
    for (let i = 0; i < positions.count; i += 1) {
      if (positions.getY(i) > 0) {
        positions.setY(i, heightAt(positions.getX(i), positions.getZ(i)));
      } else {
        positions.setY(i, -TERRAIN.skirtDepth);
      }
      uvs.setX(i, uvs.getX(i) * uScale);
    }
    wall.computeVertexNormals();
    return wall;
  }

  const southWall = makeWallGeometry(TERRAIN.width, TERRAIN.segmentsX, (wall) => {
    wall.rotateY(Math.PI);
    wall.translate(0, 0, MIN_Z);
  });
  const northWall = makeWallGeometry(TERRAIN.width, TERRAIN.segmentsX, (wall) => {
    wall.translate(0, 0, MAX_Z);
  });
  const westWall = makeWallGeometry(TERRAIN.depth, TERRAIN.segmentsZ, (wall) => {
    wall.rotateY(-Math.PI / 2);
    wall.translate(MIN_X, 0, TERRAIN.centerZ);
  });
  const eastWall = makeWallGeometry(TERRAIN.depth, TERRAIN.segmentsZ, (wall) => {
    wall.rotateY(Math.PI / 2);
    wall.translate(MAX_X, 0, TERRAIN.centerZ);
  });
  const skirtGeometry = mergeGeometries([southWall, northWall, westWall, eastWall], false);
  if (!skirtGeometry) throw new Error('Unable to merge terrain skirt walls');

  const generationStart = performance.now();
  const colorMap = createGroundColorTexture(noise, heightAt);
  const bumpMap = createGroundBumpTexture(noise);
  const skirtMap = createSkirtColorTexture();
  const generationMs = Math.round(performance.now() - generationStart);
  console.info(`[terrain] procedural textures generated in ${generationMs} ms`);

  const groundMaterial = new THREE.MeshStandardMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.03,
    roughness: 1,
  });
  const skirtMaterial = new THREE.MeshStandardMaterial({
    map: skirtMap,
    roughness: 1,
  });

  const ground = new THREE.Mesh(topGeometry, groundMaterial);
  ground.name = 'terrain-ground';
  ground.receiveShadow = true;

  const skirt = new THREE.Mesh(skirtGeometry, skirtMaterial);
  skirt.name = 'terrain-skirt';
  skirt.receiveShadow = true;

  const group = new THREE.Group();
  group.name = 'terrain';
  group.add(ground, skirt);
  scene.add(group);

  return { group, heightAt };
}
