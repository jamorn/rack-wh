/**
 * main.js — bootstrap ฉาก 3D, ประกอบ Aisle, ผูกปุ่มควบคุม และเริ่ม render loop
 */
import * as THREE from 'three';
import {
  PALLET_SPEC,
  PALLET_SIZE_M,
  RACK_CONFIG,
  AISLE_CONFIG,
  COLORS,
  LIGHTING,
  SCENE_CONFIG
} from './config.js';
import ASRSAisleUnit from './ASRSAisleUnit.js';
import SimpleOrbitController from './OrbitController.js';
import { PolimaxxPallet } from './pallet.js';

function init() {
  const container = document.getElementById('canvas-container');

  // ---- Scene / Camera / Renderer ----
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.bg);
  scene.fog = new THREE.FogExp2(COLORS.bg, 0.012);

  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.1,
    200
  );
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const controller = new SimpleOrbitController(camera, renderer.domElement);

  // ---- Lighting ----
  const ambientLight = new THREE.AmbientLight(0xffffff, LIGHTING.normal.ambient);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(
    LIGHTING.normal.dirColor,
    LIGHTING.normal.directional
  );
  dirLight.position.set(15, 28, 20);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // ---- Floor & Grid ----
  const floorGeo = new THREE.PlaneGeometry(SCENE_CONFIG.floorSize, SCENE_CONFIG.floorSize);
  const floorMat = new THREE.MeshStandardMaterial({
    color: COLORS.floor,
    roughness: 0.85,
    metalness: 0.1
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const gridHelper = new THREE.GridHelper(
    SCENE_CONFIG.gridSize,
    SCENE_CONFIG.gridSize,
    COLORS.grid,
    COLORS.gridSub
  );
  gridHelper.position.y = 0.005;
  scene.add(gridHelper);

  // ---- Aisle 1 (หลัก) ----
  const aisle1 = new ASRSAisleUnit({ ...RACK_CONFIG, ...AISLE_CONFIG });
  scene.add(aisle1.group);

  // ---- วางพาเลทตามโหมดที่เลือก (PALLET_RENDER_MODE) ----
  renderPallets(aisle1.group, { ...RACK_CONFIG, ...AISLE_CONFIG }, PALLET_RENDER_MODE);

  // ---- Aisle 2 (Mirror ขนาน) ----
  const aisle2 = new ASRSAisleUnit({ ...RACK_CONFIG, ...AISLE_CONFIG });
  aisle2.group.position.x = aisle1.getTotalWidth() + SCENE_CONFIG.aisle2Gap;
  aisle2.group.scale.z = -1;
  aisle2.group.visible = false;
  scene.add(aisle2.group);

  // ---- HUD & Buttons ----
  initHUD({ scene, ambientLight, dirLight, aisle2 });

  // ---- Resize ----
  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  // ---- Render loop ----
  (function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
  })();
}

/**
 * ---------------------------------------------------------------
 * PALLET RENDER — เลือกโหมดการวางพาเลทได้
 * ---------------------------------------------------------------
 * mode:
 *   'none'  -> ไม่วางพาเลทเลย (โครง rack เปล่า)
 *   'demo'  -> วาง 1 ตัวบนชั้นบนสุด bay กลาง (เดิม)
 *   'full'  -> วางเต็มทุกชั้น ทุกเบย์ ทุกช่อง (ทั้ง 2 rack ของ aisle)
 *
 * เปลี่ยนโหมดได้ผ่าน:
 *   - ค่าคงที่ PALLET_RENDER_MODE ด้านล่าง
 *   - renderPallets(aisleGroup, cfg, mode) เรียกตรงๆ
 *   - ปุ่มใน HUD (ถ้าเพิ่ม)
 */
export const PALLET_RENDER_MODE = 'full'; // 'none' | 'demo' | 'full'

/** พิกัดผิวรองรับ (Y) ของราง L บนชั้น lvl — ใช้ร่วมกันทุกโหมด */
function railSupportY(lvl, levelHeight) {
  const railTop = 0.07 + 0.025; // beamHeight/2 + thickness
  const EPS = 0.003;            // ยกขึ้นกัน z-fighting
  return 0.35 + lvl * levelHeight + railTop + EPS;
}

/** คำนวณตำแหน่ง Z กึ่งกลางช่องพาเลท ทั้งหมดของ bay (สำหรับวางแบบเต็ม) */
function slotCentersZ(bays, bayWidth, palletsPerBay) {
  const totalLength = bays * bayWidth;
  const startZ = -totalLength / 2;
  const spanZ = bayWidth - 0.12;
  const slotZ = spanZ / palletsPerBay;
  const centers = [];
  for (let b = 0; b < bays; b++) {
    const bayCenterZ = startZ + b * bayWidth + bayWidth / 2;
    for (let p = 0; p < palletsPerBay; p++) {
      centers.push(bayCenterZ - spanZ / 2 + (p + 0.5) * slotZ);
    }
  }
  return centers;
}

/**
 * สร้างพาเลท 1 ตัวที่ตำแหน่งที่กำหนด
 * @returns {PolimaxxPallet}
 */
function createPalletAt(x, y, z, color = 0x0ea5e9) {
  const pallet = new PolimaxxPallet({
    width: PALLET_SIZE_M.w,
    depth: PALLET_SIZE_M.d,
    height: PALLET_SIZE_M.h,
    color
  });
  pallet.position.set(x, y, z);
  pallet.castShadow = true;
  return pallet;
}

/**
 * วางพาเลทตามโหมดที่เลือก
 * @param {THREE.Group} aisleGroup - group ของ aisle (โหนดแม่)
 * @param {object} cfg - RACK_CONFIG + AISLE_CONFIG
 * @param {'none'|'demo'|'full'} mode
 * @returns {THREE.Group|null} group ที่บรรจุพาเลท (เพื่อลบ/ซ่อนภายหลังได้)
 */
export function renderPallets(aisleGroup, cfg, mode = PALLET_RENDER_MODE) {
  if (mode === 'none') return null;

  const { bayWidth, rackDepth, bays, aisleWidth, palletsPerBay, levels, levelHeight } = cfg;

  const group = new THREE.Group();
  group.name = 'pallets';

  // ความลึก (X): กลางชั้นวาง + offset Rack ขวา (mirrorX=1)
  const rightRackOffsetX = aisleWidth / 2;
  // Rack ขวา: +aisleWidth/2 , Rack ซ้าย (mirrorX=-1): -aisleWidth/2 - rackDepth
  // (ตำแหน่งกลางความลึกของแต่ละ rack)
  const rightPalletX = rightRackOffsetX + rackDepth / 2;
  const leftPalletX = -rightRackOffsetX - rackDepth / 2;

  const allZ = slotCentersZ(bays, bayWidth, palletsPerBay);

  if (mode === 'demo') {
    // 1 ตัวบนชั้นบนสุด ช่องกลางสุด (rack ขวา)
    const topY = railSupportY(levels - 1, levelHeight);
    const midZ = allZ[Math.floor(allZ.length / 2)];
    group.add(createPalletAt(rightPalletX, topY, midZ));
  } else if (mode === 'full') {
    // เต็มทุกชั้น x ทุกเบย์ x ทุกช่อง (ทั้ง Rack ซ้าย + ขวา)
    for (let lvl = 0; lvl < levels; lvl++) {
      const y = railSupportY(lvl, levelHeight);
      for (const z of allZ) {
        group.add(createPalletAt(rightPalletX, y, z));
        group.add(createPalletAt(leftPalletX, y, z));
      }
    }
  }

  aisleGroup.add(group);
  return group;
}

/**
 * ผูก logic ของ HUD: ปุ่มพับ/กางแผง, ไฟมืด, Aisle 2
 * และเติมข้อมูล spec พาเลท Asian Standard ลงในแผงโดยอัตโนมัติจาก config
 */
function initHUD({ scene, ambientLight, dirLight, aisle2 }) {
  // เติม spec พาเลท (Asian Standard) ลงใน element ที่ markup เตรียมไว้
  const specEl = document.getElementById('palletSpec');
  if (specEl) {
    const { name, widthMm, depthMm, heightMm, loadKg } = PALLET_SPEC;
    specEl.textContent = `${name} · ${widthMm}×${depthMm}×${heightMm} mm · ${loadKg / 1000} ตัน`;
  }

  // ปุ่มพับ/กางแผง
  const toggleHudBtn = document.getElementById('toggleHud');
  const hudBody = document.getElementById('hudBody');
  let isHudCollapsed = true;

  toggleHudBtn?.addEventListener('click', () => {
    isHudCollapsed = !isHudCollapsed;
    hudBody.classList.toggle('hidden', isHudCollapsed);
    toggleHudBtn.textContent = isHudCollapsed ? 'กางแผง' : 'พับแผง';
  });

  // สลับโหมด Lights-Out
  let isLightsOut = false;
  document.getElementById('toggleLight')?.addEventListener('click', () => {
    isLightsOut = !isLightsOut;
    ambientLight.intensity = isLightsOut
      ? LIGHTING.lightsOut.ambient
      : LIGHTING.normal.ambient;
    dirLight.intensity = isLightsOut
      ? LIGHTING.lightsOut.directional
      : LIGHTING.normal.directional;
    scene.background.setHex(isLightsOut ? COLORS.bgLightsOut : COLORS.bg);
    scene.fog.color.setHex(isLightsOut ? COLORS.bgLightsOut : COLORS.bg);
  });

  // เพิ่ม/ซ่อน Aisle 2
  document.getElementById('toggleAisle2')?.addEventListener('click', () => {
    aisle2.group.visible = !aisle2.group.visible;
  });
}

window.addEventListener('load', init);
