import * as THREE from 'three';
import { WORLD_CONFIG } from './core/WorldConfig';
import { WORLD_PALETTE } from './core/WorldPalette';
import { addWorldLighting } from './world/Lighting';
import './style.css';

const containerElement = document.querySelector<HTMLDivElement>('#game-container');
if (!containerElement) throw new Error('Missing #game-container');
const container: HTMLDivElement = containerElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(WORLD_PALETTE.atmosphere);
scene.fog = new THREE.Fog(
  WORLD_PALETTE.atmosphere,
  WORLD_CONFIG.fog.near,
  WORLD_CONFIG.fog.far,
);

const renderer = new THREE.WebGLRenderer({
  antialias: WORLD_CONFIG.renderer.antialias,
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, WORLD_CONFIG.renderer.maxPixelRatio));
renderer.shadowMap.enabled = WORLD_CONFIG.renderer.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = WORLD_CONFIG.renderer.exposure;
container.appendChild(renderer.domElement);

const aspect = () => container.clientWidth / Math.max(container.clientHeight, 1);
const frustumSize = WORLD_CONFIG.camera.frustumSize;
const camera = new THREE.OrthographicCamera(
  (-frustumSize * aspect()) / 2,
  (frustumSize * aspect()) / 2,
  frustumSize / 2,
  -frustumSize / 2,
  0.1,
  100,
);
const cameraTarget = new THREE.Vector3(0, 0, 0);
const cameraOffset = new THREE.Vector3(10, 12, 10);
camera.position.copy(cameraTarget).add(cameraOffset);
camera.lookAt(cameraTarget);

addWorldLighting(scene);

const groundMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.grass, roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const plotGroup = new THREE.Group();
scene.add(plotGroup);

const plots: THREE.Mesh[] = [];
const plotSelectionOutlines: THREE.LineSegments[] = [];
const plotPositions = [
  new THREE.Vector3(-2.15, 0.08, 0.25),
  new THREE.Vector3(2.15, 0.08, -0.25),
];

function createPlot(position: THREE.Vector3, index: number): THREE.Mesh {
  const group = new THREE.Group();
  group.position.copy(position);
  plotGroup.add(group);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.22, 2.5),
    new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.plotBase, roughness: 1 }),
  );
  base.position.y = 0;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(3.02, 0.08, 2.32),
    new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.soil, roughness: 1 }),
  );
  soil.position.y = 0.15;
  soil.receiveShadow = true;
  group.add(soil);

  const rows = 3;
  for (let row = 0; row < rows; row += 1) {
    const furrow = new THREE.Mesh(
      new THREE.BoxGeometry(2.72, 0.025, 0.035),
      new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.furrow, roughness: 1 }),
    );
    furrow.position.set(0, 0.205, -0.72 + row * 0.72);
    group.add(furrow);
  }

  const borderMaterial = new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.wood, roughness: 0.9 });
  const borderPieces = [
    { size: [3.2, 0.12, 0.12] as const, pos: [0, 0.17, -1.25] as const },
    { size: [3.2, 0.12, 0.12] as const, pos: [0, 0.17, 1.25] as const },
    { size: [0.12, 0.12, 2.5] as const, pos: [-1.6, 0.17, 0] as const },
    { size: [0.12, 0.12, 2.5] as const, pos: [1.6, 0.17, 0] as const },
  ];
  for (const piece of borderPieces) {
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(...piece.size),
      borderMaterial,
    );
    border.position.set(piece.pos[0], piece.pos[1], piece.pos[2]);
    border.castShadow = true;
    group.add(border);
  }

  const marker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: index === 1 ? '#e5c46b' : '#d6e0a1' }),
  );
  marker.position.set(-1.25, 0.28, -0.92);
  group.add(marker);

  const selectionOutline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(3.34, 0.3, 2.64)),
    new THREE.LineBasicMaterial({ color: WORLD_PALETTE.selection, transparent: true, opacity: 0.95 }),
  );
  selectionOutline.position.y = 0.2;
  selectionOutline.visible = false;
  group.add(selectionOutline);
  plotSelectionOutlines.push(selectionOutline);

  const hitArea = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.5, 2.5),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitArea.position.y = 0.1;
  hitArea.userData.plotIndex = index;
  group.add(hitArea);
  plots.push(hitArea);
  return hitArea;
}

plotPositions.forEach((position, index) => createPlot(position, index + 1));

const decorativeTrees = [
  [-5.5, -2.7], [-5.1, 2.8], [5.4, 2.7], [5.8, -2.5], [0, -5.2],
] as const;

for (const [x, z] of decorativeTrees) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.2, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.treeBark }),
  );
  trunk.position.set(x, 0.5, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.85, 1),
    new THREE.MeshStandardMaterial({ color: WORLD_PALETTE.treeLeaves, roughness: 1 }),
  );
  crown.position.set(x, 1.45, z);
  crown.scale.set(1, 1.15, 1);
  crown.castShadow = true;
  scene.add(crown);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let dragging = false;
let moved = false;
let lastX = 0;
let lastY = 0;
let pinchDistance = 0;
let isPinching = false;
let zoom = 1;
let selectedPlot: number | null = null;
const targetPan = new THREE.Vector3();
const currentPan = new THREE.Vector3();

function updateCamera(): void {
  const target = cameraTarget.clone().add(currentPan);
  camera.position.copy(target).add(cameraOffset);
  camera.zoom = zoom;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}

function resize(): void {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  renderer.setSize(width, height, false);
  const ratio = width / height;
  camera.left = (-frustumSize * ratio) / 2;
  camera.right = (frustumSize * ratio) / 2;
  camera.top = frustumSize / 2;
  camera.bottom = -frustumSize / 2;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(container);
resize();

function setSelectedPlot(plotIndex: number): void {
  selectedPlot = plotIndex;

  // Keep the 3D world and the bottom-panel cards in the same selection state.
  plotSelectionOutlines.forEach((outline, index) => {
    outline.visible = index + 1 === selectedPlot;
  });

  document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
    button.classList.toggle('is-selected', Number(button.dataset.plot) === selectedPlot);
    button.setAttribute('aria-pressed', String(Number(button.dataset.plot) === selectedPlot));
  });
}

function selectPlot(clientX: number, clientY: number): void {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(plots, false)[0];
  if (!hit) return;
  const plotIndex = Number(hit.object.userData.plotIndex);
  if (Number.isFinite(plotIndex)) setSelectedPlot(plotIndex);
}

function pointerDown(event: PointerEvent): void {
  dragging = true;
  moved = false;
  lastX = event.clientX;
  lastY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
}
function pointerMove(event: PointerEvent): void {
  if (!dragging || isPinching) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  if (moved) {
    // Convert screen-space mouse movement into the camera's ground-plane axes.
    // This keeps dragging aligned with the isometric view instead of world X/Z.
    camera.updateMatrixWorld();

    const cameraRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const cameraUpOnGround = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    cameraUpOnGround.y = 0;

    const worldUnitsPerPixel = (frustumSize / zoom) / Math.max(container.clientHeight, 1);

    // Move the camera opposite to the pointer so the world follows the drag.
    targetPan.addScaledVector(cameraRight, -dx * worldUnitsPerPixel);
    targetPan.addScaledVector(
      cameraUpOnGround,
      (dy * worldUnitsPerPixel) / Math.max(cameraUpOnGround.lengthSq(), 0.001),
    );
  }
  lastX = event.clientX;
  lastY = event.clientY;
}
function pointerUp(event: PointerEvent): void {
  if (!moved) selectPlot(event.clientX, event.clientY);
  dragging = false;
  if (renderer.domElement.hasPointerCapture(event.pointerId)) {
    renderer.domElement.releasePointerCapture(event.pointerId);
  }
}

renderer.domElement.addEventListener('pointerdown', pointerDown);
renderer.domElement.addEventListener('pointermove', pointerMove);
renderer.domElement.addEventListener('pointerup', pointerUp);
renderer.domElement.addEventListener('pointercancel', () => { dragging = false; });
renderer.domElement.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoom = THREE.MathUtils.clamp(zoom * (event.deltaY > 0 ? 0.92 : 1.08), WORLD_CONFIG.camera.minZoom, WORLD_CONFIG.camera.maxZoom);
}, { passive: false });

renderer.domElement.addEventListener('touchstart', (event) => {
  if (event.touches.length === 2) {
    isPinching = true;
    pinchDistance = Math.hypot(
      event.touches[0].clientX - event.touches[1].clientX,
      event.touches[0].clientY - event.touches[1].clientY,
    );
  }
}, { passive: true });
renderer.domElement.addEventListener('touchmove', (event) => {
  if (event.touches.length !== 2 || pinchDistance === 0) return;
  const nextDistance = Math.hypot(
    event.touches[0].clientX - event.touches[1].clientX,
    event.touches[0].clientY - event.touches[1].clientY,
  );
  zoom = THREE.MathUtils.clamp(zoom * (nextDistance / pinchDistance), WORLD_CONFIG.camera.minZoom, WORLD_CONFIG.camera.maxZoom);
  pinchDistance = nextDistance;
}, { passive: true });
renderer.domElement.addEventListener('touchend', (event) => {
  if (event.touches.length < 2) {
    pinchDistance = 0;
    isPinching = false;
  }
});

document.querySelectorAll<HTMLButtonElement>('.plot-button').forEach((button) => {
  button.addEventListener('click', () => {
    const plotIndex = Number(button.dataset.plot);
    if (Number.isFinite(plotIndex)) setSelectedPlot(plotIndex);
  });
});

function animate(): void {
  requestAnimationFrame(animate);
  // Keep the camera directly under pointer control; avoid visible drag lag.
  currentPan.copy(targetPan);
  updateCamera();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('beforeunload', () => {
  renderer.dispose();
});
