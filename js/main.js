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

  // ---- วางพาเลท Polimaxx 1 ตัว (เดโม) บนชั้นบนสุดของ Rack ขวา ----
  addDemoPallets(aisle1.group, { ...RACK_CONFIG, ...AISLE_CONFIG });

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
 * วางพาเลท Polimaxx (เดโม) บนชั้นวาง
 * พิกัดอ้างอิงเหมือน RackBank: ชั้น lvl ที่ความสูง y = 0.35 + lvl*levelHeight
 * รางตัว L อยู่ที่ระดับ y = beamHeight/2 (0.07) เหนือระดับชั้น -> ผิวรองรับ ≈ y + 0.07 + thickness
 * ฝั่งขวา (RackBank mirrorX=1) เริ่มที่ x=0 (เสาหน้า) ลึกเข้า +rackDepth
 */
function addDemoPallets(aisleGroup, cfg) {
  const { bayWidth, rackDepth, bays, aisleWidth, palletsPerBay, levels, levelHeight } = cfg;

  const palletW = PALLET_SIZE_M.w; // 1.1 m
  const palletD = PALLET_SIZE_M.d; // 1.1 m
  const palletH = PALLET_SIZE_M.h; // 0.15 m

  // ผิวรองรับด้านบนของรางตัว L = beamHeight/2 (0.07) + ความหนาแผ่นราบ (0.025) = 0.095
  const railTopY = 0.07 + 0.025;

  // ยกพาเลทขึ้นเหนือผิวรางเล็กน้อย (EPS ~3mm) เพื่อไม่ให้ face ฐานพาเลทกับผิวราง
  // อยู่ระนาบเดียวกัน -> กัน z-fighting ตอนกล้องหมุน
  const EPS = 0.003;

  // วางพาเลทบนชั้นบนสุด (lvl = levels-1) เหมือน RackBank: y = 0.35 + lvl*levelHeight
  const topLevel = levels - 1;
  const baseY = 0.35 + topLevel * levelHeight + railTopY + EPS;

  // วางพาเลทบน Rack ขวา (RackBank mirrorX=1 เลื่อน x = +aisleWidth/2)
  const rightRackOffsetX = aisleWidth / 2;

  const pallet = new PolimaxxPallet({
    width: palletW,
    depth: palletD,
    height: palletH,
    color: 0x0ea5e9
  });

  // ความลึก: กลางชั้นวาง (x = rackDepth/2) + offset ของ Rack ขวา
  const palletX = rightRackOffsetX + rackDepth / 2;

  // ตำแหน่ง Z: ต้องอยู่ "ระหว่างราง L คู่" ของช่องพาเลทจริง (ไม่ใช่ Z=0 กลาง rack)
  // คำนวณเหมือน RackBank.createBayLevel():
  //   spanZ = bayWidth - 0.12, slotZ = spanZ / palletsPerBay
  //   slotCenterZ ของ bay b, ช่อง p = startZ + b*bayWidth + spanZ/2 ... (p+0.5)*slotZ
  // เลือก bay กลาง (bay ที่ใกล้ Z=0 ที่สุด) และช่องกลางของ bay นั้น
  const totalLength = bays * bayWidth;
  const startZ = -totalLength / 2;
  const spanZ = bayWidth - 0.12;
  const slotZ = spanZ / palletsPerBay;

  // bay กลางสุด (ให้พาเลทอยู่ใกล้กลางจอ) + ช่องแรกของ bay นั้น
  const midBay = Math.floor(bays / 2);
  const bayCenterZ = startZ + midBay * bayWidth + bayWidth / 2;
  // ช่องพาเลทแรกของ bay กลาง (ตรงกับ slotCenterZ ที่รางถูกวาง)
  const palletZ = bayCenterZ - spanZ / 2 + slotZ / 2;

  pallet.position.set(palletX, baseY, palletZ);
  pallet.castShadow = true;

  aisleGroup.add(pallet);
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
