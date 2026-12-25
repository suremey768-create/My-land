import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/WorldConfig';

export function createCameraController(
  container: HTMLDivElement,
  canvas: HTMLCanvasElement,
  selectPlot: (clientX: number, clientY: number) => void,
  canPan: () => boolean = () => true,
) {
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

let dragging = false;
let moved = false;
let lastX = 0;
let lastY = 0;
let pinchDistance = 0;
let isPinching = false;
let zoom = 1;
let rotationMode = false;
const sphericalOffset = new THREE.Spherical().setFromVector3(cameraOffset);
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
  const ratio = width / height;
  camera.left = (-frustumSize * ratio) / 2;
  camera.right = (frustumSize * ratio) / 2;
  camera.top = frustumSize / 2;
  camera.bottom = -frustumSize / 2;
  camera.updateProjectionMatrix();
}
function pointerDown(event: PointerEvent): void {
  dragging = true;
  moved = false;
  lastX = event.clientX;
  lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
}
function pointerMove(event: PointerEvent): void {
  if (!dragging || isPinching) return;
  if (!canPan()) {
    lastX = event.clientX;
    lastY = event.clientY;
    return;
  }
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  if (moved && rotationMode) {
    sphericalOffset.theta -= dx * 0.006;
    sphericalOffset.phi = THREE.MathUtils.clamp(sphericalOffset.phi + dy * 0.006, 0.12, Math.PI / 2 - 0.08);
    cameraOffset.setFromSpherical(sphericalOffset);
  } else if (moved) {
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
  if (!moved && !rotationMode) selectPlot(event.clientX, event.clientY);
  dragging = false;
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

canvas.addEventListener('pointerdown', pointerDown);
canvas.addEventListener('pointermove', pointerMove);
canvas.addEventListener('pointerup', pointerUp);
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoom = THREE.MathUtils.clamp(zoom * (event.deltaY > 0 ? 0.92 : 1.08), WORLD_CONFIG.camera.minZoom, WORLD_CONFIG.camera.maxZoom);
}, { passive: false });

canvas.addEventListener('touchstart', (event) => {
  if (event.touches.length === 2) {
    isPinching = true;
    pinchDistance = Math.hypot(
      event.touches[0].clientX - event.touches[1].clientX,
      event.touches[0].clientY - event.touches[1].clientY,
    );
  }
}, { passive: true });
canvas.addEventListener('touchmove', (event) => {
  if (event.touches.length !== 2 || pinchDistance === 0) return;
  const nextDistance = Math.hypot(
    event.touches[0].clientX - event.touches[1].clientX,
    event.touches[0].clientY - event.touches[1].clientY,
  );
  zoom = THREE.MathUtils.clamp(zoom * (nextDistance / pinchDistance), WORLD_CONFIG.camera.minZoom, WORLD_CONFIG.camera.maxZoom);
  pinchDistance = nextDistance;
}, { passive: true });
canvas.addEventListener('touchend', (event) => {
  if (event.touches.length < 2) {
    pinchDistance = 0;
    isPinching = false;
  }
});


  function update(): void {
    currentPan.copy(targetPan);
    updateCamera();
  }

  resize();
  update();
  function setRotationMode(enabled: boolean): void {
    rotationMode = enabled;
    if (enabled) sphericalOffset.setFromVector3(cameraOffset);
    dragging = false;
    moved = false;
  }

  return { camera, resize, update, setRotationMode, isRotationMode: () => rotationMode };
}
