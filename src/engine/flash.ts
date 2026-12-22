import * as THREE from 'three';
import { BuiltPeekSlot } from '../data/maps';
import { FlashMode, FlashType } from '../types';

export interface FlashPopResult {
  flashType: FlashType;
  blinded: boolean;
}

/** Fixed pop delay synced to the exact 0.57s pop peak of the real Valorant flash audio clip */
export const FLASH_POP_SECONDS = 0.57;

/**
 * Clean stationary Valorant Flash System (all blue):
 * - Appears in place around, over, or through the active peek slot's corner wall
 * - Pops after exact FLASH_POP_SECONDS (0.57s)
 * - Blinds player if the pop point is anywhere on screen and unoccluded
 */
export class FlashController {
  public readonly group = new THREE.Group();

  private active = false;
  private popped = false;
  private flashType: FlashType = 'around';
  private elapsed = 0;

  private popPos = new THREE.Vector3();

  private coreMesh: THREE.Mesh;
  private coreMat: THREE.MeshBasicMaterial;
  private ringMesh: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private burstMesh: THREE.Mesh;
  private burstMat: THREE.MeshBasicMaterial;
  private flashLight: THREE.PointLight;
  private burstTimer = 0;

  public blindOpacity = 0;
  public dodgeGlintOpacity = 0;
  private blindHoldTimer = 0;
  private blindFadeTimer = 0;

  private raycaster = new THREE.Raycaster();

  constructor() {
    this.coreMat = new THREE.MeshBasicMaterial({
      color: 0xe6f9ff,
      transparent: true,
      opacity: 1,
    });
    this.coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 18), this.coreMat);
    this.coreMesh.visible = false;
    this.group.add(this.coreMesh);

    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0x38b6ff,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    this.ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 28), this.ringMat);
    this.ringMesh.visible = false;
    this.group.add(this.ringMesh);

    this.burstMat = new THREE.MeshBasicMaterial({
      color: 0xd9f5ff,
      transparent: true,
      opacity: 0,
    });
    this.burstMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), this.burstMat);
    this.burstMesh.visible = false;
    this.group.add(this.burstMesh);

    this.flashLight = new THREE.PointLight(0x4cc9ff, 0, 14);
    this.group.add(this.flashLight);
  }

  public shouldTriggerFlash(mode: FlashMode): boolean {
    if (mode === 'off') return false;
    if (mode === 'always') return true;
    return Math.random() < 0.45;
  }

  public pickFlashType(builtSlot: BuiltPeekSlot): FlashType {
    const choices: FlashType[] = builtSlot.slot.openSkyChoke
      ? ['around', 'over', 'through']
      : ['around', 'through', 'around', 'through', 'over'];
    return choices[Math.floor(Math.random() * choices.length)];
  }

  public reset(): void {
    this.active = false;
    this.popped = false;
    this.elapsed = 0;
    this.burstTimer = 0;
    this.blindOpacity = 0;
    this.dodgeGlintOpacity = 0;
    this.blindHoldTimer = 0;
    this.blindFadeTimer = 0;
    this.coreMesh.visible = false;
    this.ringMesh.visible = false;
    this.burstMesh.visible = false;
    this.flashLight.intensity = 0;
  }

  public launch(builtSlot: BuiltPeekSlot, type: FlashType): void {
    this.active = true;
    this.popped = false;
    this.flashType = type;
    this.elapsed = 0;

    const { slot, grazeX } = builtSlot;
    const wallFrontZ = -(slot.cornerWallZ - slot.wallDepth);
    const enemyY = slot.enemyFloorY;

    this.coreMat.color.setHex(0xe6f9ff);
    this.ringMat.color.setHex(0x38b6ff);

    if (type === 'around') {
      this.popPos.set(
        grazeX + slot.peekDir * (0.55 + Math.random() * 0.65),
        enemyY + 1.65 + Math.random() * 0.55,
        wallFrontZ + 0.45
      );
    } else if (type === 'over') {
      const wallTopY = enemyY + slot.wallHeight;
      this.popPos.set(
        slot.cornerWallX - slot.peekDir * (0.2 + Math.random() * 0.9) + slot.peekDir * 0.5,
        wallTopY + 0.55 + Math.random() * 0.45,
        wallFrontZ + 0.7
      );
    } else {
      this.popPos.set(
        slot.cornerWallX - slot.peekDir * (0.65 + Math.random() * 0.95),
        enemyY + 1.55 + Math.random() * 0.65,
        wallFrontZ + 0.08
      );
    }

    this.coreMesh.position.copy(this.popPos);
    this.ringMesh.position.copy(this.popPos);
    this.coreMesh.scale.setScalar(1);
    this.ringMesh.scale.setScalar(2.2);
    this.coreMesh.visible = true;
    this.ringMesh.visible = true;
    this.flashLight.position.copy(this.popPos);
    this.flashLight.intensity = 2.8;
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    occluders: THREE.Object3D[]
  ): FlashPopResult | null {
    let popResult: FlashPopResult | null = null;

    if (this.blindHoldTimer > 0) {
      this.blindHoldTimer -= dt;
      this.blindOpacity = 1.0;
    } else if (this.blindFadeTimer > 0) {
      this.blindFadeTimer = Math.max(0, this.blindFadeTimer - dt);
      this.blindOpacity = Math.pow(this.blindFadeTimer / 0.72, 1.35);
    } else {
      this.blindOpacity = 0;
    }

    if (this.dodgeGlintOpacity > 0) {
      this.dodgeGlintOpacity = Math.max(0, this.dodgeGlintOpacity - dt * 1.15);
    }

    if (this.burstTimer > 0) {
      this.burstTimer = Math.max(0, this.burstTimer - dt);
      const k = 1 - this.burstTimer / 0.16;
      this.burstMesh.scale.setScalar(1 + k * 2.5);
      this.burstMat.opacity = (1 - k) * 0.85;
      this.flashLight.intensity = (1 - k) * 8.0;
      if (this.burstTimer === 0) {
        this.burstMesh.visible = false;
        this.flashLight.intensity = 0;
      }
    }

    if (!this.active || this.popped) return null;

    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / FLASH_POP_SECONDS);

    if (this.flashType === 'through') {
      this.ringMesh.rotation.set(0, 0, this.elapsed * 8.0);
    } else {
      this.ringMesh.lookAt(camera.position);
    }

    const corePulse = 0.9 + t * 0.55 + Math.sin(this.elapsed * 48) * 0.08;
    this.coreMesh.scale.setScalar(corePulse);
    this.ringMesh.scale.setScalar(Math.max(0.55, 2.3 * (1 - t) + 0.55));
    this.flashLight.intensity = 2.4 + t * 4.2;

    if (t >= 1) {
      this.popped = true;
      this.active = false;
      this.coreMesh.visible = false;
      this.ringMesh.visible = false;

      this.burstMesh.position.copy(this.popPos);
      this.burstMesh.scale.setScalar(0.95);
      this.burstMat.opacity = 0.9;
      this.burstMesh.visible = true;
      this.burstTimer = 0.16;

      const blinded = this.isFlashOnPlayerScreen(camera, occluders);
      if (blinded) {
        this.blindHoldTimer = 1.25;
        this.blindFadeTimer = 0.72;
        this.blindOpacity = 1.0;
      } else {
        this.dodgeGlintOpacity = 0.2;
      }

      popResult = { flashType: this.flashType, blinded };
    }

    return popResult;
  }

  private isFlashOnPlayerScreen(
    camera: THREE.PerspectiveCamera,
    occluders: THREE.Object3D[]
  ): boolean {
    camera.updateMatrixWorld(true);
    const camPos = camera.position;
    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const toFlash = this.popPos.clone().sub(camPos);
    const dist = toFlash.length();

    if (dist < 0.05) return true;
    const dir = toFlash.clone().divideScalar(dist);

    if (camForward.dot(dir) <= 0.01) return false;

    const ndc = this.popPos.clone().project(camera);
    if (ndc.z < -1 || ndc.z > 1) return false;
    if (Math.abs(ndc.x) > 1.02 || Math.abs(ndc.y) > 1.02) return false;

    if (this.flashType === 'through') return true;

    this.raycaster.set(camPos, dir);
    this.raycaster.far = Math.max(0.05, dist - 0.14);
    const hits = this.raycaster.intersectObjects(occluders, false);
    return hits.length === 0;
  }
}
