/**
 * RackBank.js — ชั้นวางสินค้า 1 ฝั่ง (ระดับ levels x bays)
 * รองรับการทำ Mirror ซ้าย-ขวา (mirrorX = -1 หรือ 1) โดยไม่ต้องคำนวณตำแหน่งโครงสร้างใหม่
 */
import * as THREE from 'three';
import { COLORS } from './config.js';

export default class RackBank {
  constructor(config = {}) {
    this.levels = config.levels ?? 5;
    this.bays = config.bays ?? 10;
    this.bayWidth = config.bayWidth ?? 2.6; // ความกว้างช่องตามแนวแกน Z (เมตร)
    this.levelHeight = config.levelHeight ?? 2.2; // ความสูงแต่ละชั้นตามแนวแกน Y (เมตร)
    this.rackDepth = config.rackDepth ?? 1.6; // ความลึกชั้นวางตามแนวแกน X (เมตร)
    this.mirrorX = config.mirrorX ?? 1; // 1 = ฝั่งขวา (+X), -1 = ฝั่งซ้าย (-X)
    this.palletsPerBay = config.palletsPerBay ?? 2;

    this.group = new THREE.Group();
    this.materials = this.createMaterials();
    this.build();
  }

  createMaterials() {
    return {
      upright: new THREE.MeshStandardMaterial({
        color: COLORS.upright,
        metalness: 0.6,
        roughness: 0.4
      }),
      beam: new THREE.MeshStandardMaterial({
        color: COLORS.beam,
        metalness: 0.5,
        roughness: 0.4
      }),
      lRail: new THREE.MeshStandardMaterial({
        color: COLORS.lRail,
        metalness: 0.65,
        roughness: 0.35
      }),
      bracing: new THREE.MeshStandardMaterial({
        color: COLORS.bracing,
        metalness: 0.7,
        roughness: 0.3
      })
    };
  }

  build() {
    const totalLength = this.bays * this.bayWidth;
    const totalHeight = this.levels * this.levelHeight + 0.6;
    const startZ = -totalLength / 2;

    // 1. เสาหลักแนวตั้ง (Uprights) + โครงถักด้านข้าง (Bracing)
    for (let b = 0; b <= this.bays; b++) {
      const z = startZ + b * this.bayWidth;
      const frame = this.createUprightFrame(totalHeight);
      frame.position.set(0, 0, z);
      this.group.add(frame);
    }

    // 2. คานแนวนอน (Load Beams) + คานรองรับพาเลททุกชั้น
    for (let lvl = 0; lvl < this.levels; lvl++) {
      const y = 0.35 + lvl * this.levelHeight;
      for (let b = 0; b < this.bays; b++) {
        const zCenter = startZ + b * this.bayWidth + this.bayWidth / 2;
        const bayLevel = this.createBayLevel();
        bayLevel.position.set(0, y, zCenter);
        this.group.add(bayLevel);
      }
    }

    // 3. Mirror แกน X หากกำหนด mirrorX = -1
    this.group.scale.x = this.mirrorX;
  }

  createUprightFrame(height) {
    const frameGroup = new THREE.Group();
    const postSize = 0.12;
    const frontX = 0; // หน้าชั้นวางฝั่งติดทางเดินเครน
    const backX = this.rackDepth;

    // เสาหน้าและเสาหลัง
    const postGeo = new THREE.BoxGeometry(postSize, height, postSize);
    const frontPost = new THREE.Mesh(postGeo, this.materials.upright);
    frontPost.position.set(frontX, height / 2, 0);
    frontPost.castShadow = true;

    const backPost = new THREE.Mesh(postGeo, this.materials.upright);
    backPost.position.set(backX, height / 2, 0);
    backPost.castShadow = true;

    // แผ่นฐานเสา (Baseplate)
    const baseGeo = new THREE.BoxGeometry(0.24, 0.04, 0.24);
    const baseFront = new THREE.Mesh(baseGeo, this.materials.bracing);
    baseFront.position.set(frontX, 0.02, 0);
    const baseBack = new THREE.Mesh(baseGeo, this.materials.bracing);
    baseBack.position.set(backX, 0.02, 0);

    frameGroup.add(frontPost, backPost, baseFront, baseBack);

    // เหล็กค้ำยันทแยง (Diagonal Bracing)
    const stepY = 1.1;
    const steps = Math.floor((height - 0.4) / stepY);
    const diagLen = Math.hypot(this.rackDepth, stepY);
    const diagAngle = Math.atan2(stepY, this.rackDepth);
    const braceGeo = new THREE.BoxGeometry(diagLen, 0.04, 0.04);

    for (let i = 0; i < steps; i++) {
      const brace = new THREE.Mesh(braceGeo, this.materials.bracing);
      const dir = i % 2 === 0 ? 1 : -1;
      brace.position.set(this.rackDepth / 2, 0.3 + i * stepY + stepY / 2, 0);
      brace.rotation.z = dir * diagAngle;
      frameGroup.add(brace);
    }

    return frameGroup;
  }

  /**
   * สร้างคานรับน้ำหนักรูปตัว L (L-Profile Rail) ตามแนวลึกของชั้นวาง (แกน X)
   * ประกอบด้วยฐานแนวนอนรับใต้ขอบพาเลท และปีกตั้งด้านข้างรูปตัว L ที่พับบานออกเป็นปากแตรนำร่อง
   * ตรงปลายทางเข้า (x = 0) เป็นชิ้นเดียวกันแบบต่อเนื่องด้วย ExtrudeGeometry
   */
  createLShapedRail(length, lipHeight = 0.12, flangeWidth = 0.14, thickness = 0.025) {
    const railGroup = new THREE.Group();

    // 1. แผ่นแนวนอนรับน้ำหนักใต้ขอบพาเลท (Horizontal Flange)
    const horizGeo = new THREE.BoxGeometry(length, thickness, flangeWidth);
    const horizMesh = new THREE.Mesh(horizGeo, this.materials.lRail);
    horizMesh.position.set(length / 2, thickness / 2, 0);
    horizMesh.castShadow = true;
    horizMesh.receiveShadow = true;
    railGroup.add(horizMesh);

    // 2. ปีกแนวตั้งด้านข้างรูปตัว L + ปากแตรนำร่องตรงปลายทางเข้า (x = 0) เป็นชิ้นเดียวกันแบบต่อเนื่อง
    // สร้างรูปทรงบนระนาบ (x, z) ในมุมมองด้านบน แล้ว Extrude ตามแนวความสูง (แกน Y)
    const innerZ = -flangeWidth / 2 + thickness / 2; // แนวขอบด้านในของปีกตัว L
    const flareLength = 0.24;                      // ความยาวช่วงปากแตรนำร่องด้านหน้า
    const flareOutZ = innerZ - 0.085;               // ระยะที่ปากแตรบานออกด้านนอกเพื่อรับพาเลท

    const wallShape = new THREE.Shape();
    // เริ่มจากปลายด้านในสุดของราง (x = length)
    wallShape.moveTo(length, innerZ);
    // ลากตรงมาจนถึงจุดเริ่มบานปากแตรใกล้ปากทางเข้า
    wallShape.lineTo(flareLength, innerZ);
    // บานออกด้านนอกเป็นปากแตรนำร่องที่ปลายทางเข้า (x = 0)
    wallShape.lineTo(0, flareOutZ);
    // ความหนาของแผ่นเหล็กด้านนอกปากแตร
    wallShape.lineTo(0, flareOutZ - thickness);
    // หักมุมกลับเข้าแนวความหนาของปีกตัว L
    wallShape.lineTo(flareLength, innerZ - thickness);
    // ลากกลับไปด้านในสุดของรางตามความหนาของแผ่นเหล็ก
    wallShape.lineTo(length, innerZ - thickness);
    wallShape.closePath();

    const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
      depth: lipHeight,
      bevelEnabled: false,
      curveSegments: 1
    });

    // ExtrudeGeometry ดึงตามแกน +Z จึงหมุน -90 องศาบนแกน X เพื่อให้ความสูงชี้ขึ้นตามแกน +Y
    // และรูปทรง (x, z) อยู่ในระนาบแนวนอนตรงกับฐานรับพาเลท
    wallGeo.rotateX(-Math.PI / 2);

    const wallMesh = new THREE.Mesh(wallGeo, this.materials.lRail);
    wallMesh.position.set(0, thickness, 0);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    railGroup.add(wallMesh);

    return railGroup;
  }

  createBayLevel() {
    const levelGroup = new THREE.Group();
    const beamHeight = 0.14;
    const beamThick = 0.08;
    const spanZ = this.bayWidth - 0.12;

    // คานรับน้ำหนักหลักด้านหน้า (ติดทางเดินเครน) และด้านหลัง เชื่อมโครงเสา
    const beamGeo = new THREE.BoxGeometry(beamThick, beamHeight, spanZ);
    const frontBeam = new THREE.Mesh(beamGeo, this.materials.beam);
    frontBeam.position.set(0, 0, 0);
    frontBeam.castShadow = true;

    const backBeam = new THREE.Mesh(beamGeo, this.materials.beam);
    backBeam.position.set(this.rackDepth, 0, 0);
    backBeam.castShadow = true;

    levelGroup.add(frontBeam, backBeam);

    // สร้างคานรูปตัว L คู่ (ซ้าย-ขวา) ต่อช่อง/ตำแหน่งวางพาเลทตามแนวลึก
    // เว้นช่องว่างตรงกลางไว้ให้งาเครน (Telescopic Forks) เลื่อนเข้าไปหยิบ/วางได้สะดวก
    // สลับฝั่งซ้าย-ขวาเพื่อให้ปีกตั้งหันเข้าด้านในรับขอบพาเลทและปีกแนวนอนยื่นรับใต้ขอบพาเลทได้ถูกข้าง
    const slotZ = spanZ / this.palletsPerBay;
    const railPairSpan = Math.min(slotZ * 0.72, 1.15); // ระยะห่างรางตัว L ซ้าย-ขวาต่อ 1 ตำแหน่งพาเลท

    for (let p = 0; p < this.palletsPerBay; p++) {
      const slotCenterZ = -spanZ / 2 + (p + 0.5) * slotZ;

      // รางตัว L ฝั่งซ้ายของช่องพาเลท (Mirror แกน Z เพื่อหันปีกตั้งเข้าหาขอบซ้ายของพาเลท)
      const leftLRail = this.createLShapedRail(this.rackDepth, 0.13, 0.14, 0.025);
      leftLRail.scale.z = -1;
      leftLRail.position.set(0, beamHeight / 2, slotCenterZ - railPairSpan / 2);
      levelGroup.add(leftLRail);

      // รางตัว L ฝั่งขวาของช่องพาเลท (หันปีกตั้งเข้าหาขอบขวาของพาเลท)
      const rightLRail = this.createLShapedRail(this.rackDepth, 0.13, 0.14, 0.025);
      rightLRail.position.set(0, beamHeight / 2, slotCenterZ + railPairSpan / 2);
      levelGroup.add(rightLRail);
    }

    return levelGroup;
  }
}
