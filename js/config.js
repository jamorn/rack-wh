/**
 * config.js — ศูนย์รวมค่าคอนฟิกูเรชันทั้งหมดของ AS/RS Warehouse
 * ปรับขนาด/สี/จำนวนชั้นได้ที่ไฟล์เดียว โดยไม่ต้องแก้โค้ดส่วนอื่น
 */

/** มิติและมาตรฐานของพาเลท (Asia Standard) */
export const PALLET_SPEC = {
  name: 'Asia 1100',
  widthMm: 1100, // กว้าง (มม.)
  depthMm: 1100, // ลึก (มม.)
  heightMm: 150, // สูง (มม.)
  loadKg: 2000 // รับน้ำหนัก (กก.)
};

/** ขนาดพาเลทเป็นเมตร (ใช้คำนวณมิติ Rack ให้พอดี) */
export const PALLET_SIZE_M = {
  w: PALLET_SPEC.widthMm / 1000, // 1.1
  d: PALLET_SPEC.depthMm / 1000, // 1.1
  h: PALLET_SPEC.heightMm / 1000 // 0.15
};

/**
 * ค่ามิติหลักของ Rack แต่ละฝั่ง (หน่วยเมตร)
 * ออกแบบให้รองรับพาเลท Asia 1100 (1.1 × 1.1) พอดี โดย "โครงสร้างใหญ่กว่าพาเลท" เพื่อให้ใส่ลงได้จริง
 *
 * bayWidth (แกน Z) — 2 พาเลท/เบย์:
 *   2 × 1.1 (พาเลท) + 0.12 (ช่องกลางงาเครน) + 2 × 0.29 (rim ข้าง/ระยะคีบ) ≈ 2.9
 * rackDepth (แกน X) — ต้องลึกกว่าพาเลท + rim หน้า/หลัง + ความหนาเสา:
 *   1.1 (พาเลท) + 2 × 0.25 (rim หน้า/หลัง) + 0.1 (เผื่อเสา) ≈ 1.7
 */
export const RACK_CONFIG = {
  levels: 5, // จำนวนชั้น
  bays: 10, // จำนวนเบย์ต่อฝั่ง
  bayWidth: 2.9, // ความกว้างช่อง (แกน Z) — ขยายให้รับพาเลท Asia 1100 พอดี
  levelHeight: 2.2, // ความสูงต่อชั้น (แกน Y)
  rackDepth: 1.7, // ความลึกชั้นวาง (แกน X) — ลึกกว่าพาเลทลึก 1.1 + rim หน้า/หลัง
  palletsPerBay: 2 // จำนวนพาเลทต่อเบย์
};

/** ค่ามิติทางเดิน/รางเครนกลาง (หน่วยเมตร) */
export const AISLE_CONFIG = {
  aisleWidth: 2.2 // ความกว้างทางเดินเครน
};

/** สีวัสดุของโครงสร้าง (hex) */
export const COLORS = {
  upright: 0x1d4ed8, // เสาหลักน้ำเงินอุตสาหกรรม
  beam: 0xea580c, // คานรับน้ำหนักส้ม
  lRail: 0xf59e0b, // รางตัว L สีอำพัน
  bracing: 0x94a3b8, // เหล็กค้ำยันกัลวาไนซ์
  floorRail: 0xe2e8f0, // รางเหล็ก
  trackBase: 0x334155, // หมอนรองราง/ฐาน
  trackTop: 0xfacc15, // คานยึดรางบนเหลืองเซฟตี้
  bg: 0x0b0f19, // สีพื้นหลังโหมดปกติ
  bgLightsOut: 0x030508, // สีพื้นหลังโหมดไฟมืด
  floor: 0x111827, // สีพื้นโรงงาน
  grid: 0x1e293b, // เส้นกริด
  gridSub: 0x172033
};

/** ค่าแสงสว่างโหมดปกติ / โหมด Lights-Out */
export const LIGHTING = {
  normal: { ambient: 0.65, directional: 1.4, dirColor: 0xe0f2fe },
  lightsOut: { ambient: 0.12, directional: 0.15 }
};

/** ค่าตั้งต้นของกล้องและฉาก */
export const SCENE_CONFIG = {
  cameraRadius: 28,
  cameraPhi: Math.PI / 3,
  cameraTheta: 0.55,
  targetY: 5,
  minZoom: 6,
  maxZoom: 80,
  floorSize: 90,
  gridSize: 60,
  aisle2Gap: 0.3 // ระยะห่างระหว่าง Aisle 1 และ 2
};
