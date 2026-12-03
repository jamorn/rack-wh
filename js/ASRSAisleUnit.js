/**
 * ASRSAisleUnit.js — ประกอบ 1 เลนของ AS/RS Aisle
 * (Rack ซ้าย + รางเครนกลาง + Rack ขวา)
 */
import * as THREE from 'three';
import RackBank from './RackBank.js';
import CenterCraneTrack from './CenterCraneTrack.js';

export default class ASRSAisleUnit {
  constructor(config = {}) {
    this.levels = config.levels ?? 5;
    this.bays = config.bays ?? 10;
    this.bayWidth = config.bayWidth ?? 2.6;
    this.levelHeight = config.levelHeight ?? 2.2;
    this.rackDepth = config.rackDepth ?? 1.6;
    this.aisleWidth = config.aisleWidth ?? 2.2;
    this.palletsPerBay = config.palletsPerBay ?? 2;

    this.group = new THREE.Group();
    this.build();
  }

  build() {
    const halfAisle = this.aisleWidth / 2;
    const totalLength = this.bays * this.bayWidth;
    const totalHeight = this.levels * this.levelHeight + 0.6;

    const rackCommon = {
      levels: this.levels,
      bays: this.bays,
      bayWidth: this.bayWidth,
      levelHeight: this.levelHeight,
      rackDepth: this.rackDepth,
      palletsPerBay: this.palletsPerBay
    };

    // 1. Rack ฝั่งขวา (ต้นแบบ mirrorX = 1)
    const rightRack = new RackBank({ ...rackCommon, mirrorX: 1 });
    rightRack.group.position.x = halfAisle;
    this.group.add(rightRack.group);

    // 2. Rack ฝั่งซ้าย (Mirror จากต้นแบบ mirrorX = -1)
    const leftRack = new RackBank({ ...rackCommon, mirrorX: -1 });
    leftRack.group.position.x = -halfAisle;
    this.group.add(leftRack.group);

    // 3. รางเครนตรงกลางทางเดิน
    const centerTrack = new CenterCraneTrack({
      length: totalLength + 2.4,
      height: totalHeight,
      aisleWidth: this.aisleWidth
    });
    this.group.add(centerTrack.group);
  }

  getTotalWidth() {
    return this.aisleWidth + this.rackDepth * 2;
  }
}
