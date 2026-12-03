/**
 * CenterCraneTrack.js — ชุดรางวิ่งเครนตรงกลางทางเดิน
 * ประกอบด้วยรางเหล็กบนพื้น (Floor Rail) และรางประคองด้านบน (Top Guide Rail)
 */
import * as THREE from 'three';
import { COLORS } from './config.js';

export default class CenterCraneTrack {
  constructor(config = {}) {
    this.length = config.length ?? 28;
    this.height = config.height ?? 11.8;
    this.aisleWidth = config.aisleWidth ?? 2.2;
    this.group = new THREE.Group();
    this.build();
  }

  build() {
    const railMat = new THREE.MeshStandardMaterial({
      color: COLORS.floorRail,
      metalness: 0.9,
      roughness: 0.2
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: COLORS.trackBase,
      metalness: 0.6,
      roughness: 0.6
    });
    const topBeamMat = new THREE.MeshStandardMaterial({
      color: COLORS.trackTop,
      metalness: 0.4,
      roughness: 0.5
    });

    // 1. หมอนรองรางและรางรถไฟบนพื้น (Floor Rail)
    const sleeperCount = Math.floor(this.length / 0.6);
    const sleeperGeo = new THREE.BoxGeometry(0.6, 0.05, 0.2);
    for (let i = 0; i < sleeperCount; i++) {
      const z = -this.length / 2 + i * 0.6 + 0.3;
      const sleeper = new THREE.Mesh(sleeperGeo, baseMat);
      sleeper.position.set(0, 0.025, z);
      this.group.add(sleeper);
    }

    const floorRailGeo = new THREE.BoxGeometry(0.1, 0.14, this.length);
    const floorRail = new THREE.Mesh(floorRailGeo, railMat);
    floorRail.position.set(0, 0.12, 0);
    this.group.add(floorRail);

    // 2. คานขวางยึดหัวเสา Rack ซ้าย-ขวา + รางประคองด้านบน (Top Guide Rail)
    const tieInterval = 5.2;
    const tieCount = Math.floor(this.length / tieInterval) + 1;
    const tieGeo = new THREE.BoxGeometry(this.aisleWidth + 0.4, 0.16, 0.16);

    for (let i = 0; i < tieCount; i++) {
      const z = -this.length / 2 + i * tieInterval;
      const tieBeam = new THREE.Mesh(tieGeo, topBeamMat);
      tieBeam.position.set(0, this.height, z);
      this.group.add(tieBeam);
    }

    const topGuideGeo = new THREE.BoxGeometry(0.14, 0.18, this.length);
    const topGuideRail = new THREE.Mesh(topGuideGeo, railMat);
    topGuideRail.position.set(0, this.height - 0.15, 0);
    this.group.add(topGuideRail);

    // 3. กันชนปลายราง (End Buffers) หัว-ท้าย
    const bufferGeo = new THREE.BoxGeometry(0.4, 0.45, 0.35);
    const frontBuffer = new THREE.Mesh(bufferGeo, topBeamMat);
    frontBuffer.position.set(0, 0.25, this.length / 2 - 0.2);
    const backBuffer = new THREE.Mesh(bufferGeo, topBeamMat);
    backBuffer.position.set(0, 0.25, -this.length / 2 + 0.2);
    this.group.add(frontBuffer, backBuffer);
  }
}
