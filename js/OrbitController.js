/**
 * OrbitController.js — ระบบควบคุมมุมกล้อง (Custom Orbit / Pan / Zoom)
 * ลากซ้าย = หมุน, ลากขวา = เลื่อน (pan), สกรอลล์ = ซูม
 * รองรับทั้งเมาส์และทัชบนมือถือ
 */
import * as THREE from 'three';
import { SCENE_CONFIG } from './config.js';

export default class SimpleOrbitController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.target = new THREE.Vector3(0, SCENE_CONFIG.targetY, 0);
    this.spherical = new THREE.Spherical(
      SCENE_CONFIG.cameraRadius,
      SCENE_CONFIG.cameraPhi,
      SCENE_CONFIG.cameraTheta
    );
    this.isDragging = false;
    this.dragMode = 'rotate';
    this.prevPos = { x: 0, y: 0 };

    this.initEvents();
    this.updateCamera();
  }

  initEvents() {
    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    this.domElement.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.dragMode = e.button === 2 ? 'pan' : 'rotate';
      this.prevPos = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.prevPos.x;
      const dy = e.clientY - this.prevPos.y;
      this.prevPos = { x: e.clientX, y: e.clientY };

      if (this.dragMode === 'rotate') {
        this.spherical.theta -= dx * 0.007;
        this.spherical.phi = Math.max(
          0.15,
          Math.min(Math.PI / 2 - 0.02, this.spherical.phi - dy * 0.007)
        );
      } else {
        const panSpeed = this.spherical.radius * 0.0012;
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        const right = new THREE.Vector3()
          .crossVectors(forward, new THREE.Vector3(0, 1, 0))
          .normalize();
        this.target.addScaledVector(right, -dx * panSpeed);
        this.target.y += dy * panSpeed;
      }
      this.updateCamera();
    });

    this.domElement.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.spherical.radius = Math.max(
          SCENE_CONFIG.minZoom,
          Math.min(SCENE_CONFIG.maxZoom, this.spherical.radius + e.deltaY * 0.02)
        );
        this.updateCamera();
      },
      { passive: false }
    );

    // รองรับ Touch บนมือถือ/แท็บเล็ต
    this.domElement.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          this.isDragging = true;
          this.dragMode = 'rotate';
          this.prevPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
      },
      { passive: true }
    );

    this.domElement.addEventListener(
      'touchmove',
      (e) => {
        if (!this.isDragging || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - this.prevPos.x;
        const dy = e.touches[0].clientY - this.prevPos.y;
        this.prevPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        this.spherical.theta -= dx * 0.008;
        this.spherical.phi = Math.max(
          0.15,
          Math.min(Math.PI / 2 - 0.02, this.spherical.phi - dy * 0.008)
        );
        this.updateCamera();
      },
      { passive: true }
    );

    this.domElement.addEventListener('touchend', () => {
      this.isDragging = false;
    });
  }

  updateCamera() {
    const offset = new THREE.Vector3().setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(offset);
    this.camera.lookAt(this.target);
  }
}
