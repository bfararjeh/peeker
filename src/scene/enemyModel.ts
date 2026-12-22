import * as THREE from 'three';
import { EnemyHighlightColor, HitZone } from '../types';

const HIGHLIGHT_COLORS: Record<
  EnemyHighlightColor,
  { core: number; emissive: number; rim: number }
> = {
  red: { core: 0xff3b47, emissive: 0x6b0b12, rim: 0xff7079 },
  purple: { core: 0xc855ff, emissive: 0x470e6b, rim: 0xe3a1ff },
  yellow: { core: 0xffe033, emissive: 0x614f04, rim: 0xfff199 },
};

/**
 * Clean floating Valorant head-sized target orb (shadowless — no castShadow, no ground disk).
 * Sits at exact Valorant standing head center height (1.62m), drops to 1.18m on crouch.
 */
export class EnemyOrbModel {
  public readonly root = new THREE.Group();
  public readonly hitboxMesh: THREE.Mesh;

  private orbGroup = new THREE.Group();
  private coreMat: THREE.MeshStandardMaterial;
  private rimMat: THREE.MeshBasicMaterial;

  private dead = false;
  private deathTimer = 0;
  private flinchTimer = 0;
  private currentHighlight: EnemyHighlightColor;

  private readonly orbRadius = 0.142;

  constructor(highlight: EnemyHighlightColor = 'red', enemyIndex = 0) {
    this.currentHighlight = highlight;
    const palette = HIGHLIGHT_COLORS[highlight];

    const orbGeo = new THREE.SphereGeometry(this.orbRadius, 24, 24);
    this.coreMat = new THREE.MeshStandardMaterial({
      color: palette.core,
      emissive: palette.emissive,
      roughness: 0.32,
      metalness: 0.16,
    });
    this.hitboxMesh = new THREE.Mesh(orbGeo, this.coreMat);
    this.hitboxMesh.castShadow = false;
    this.hitboxMesh.receiveShadow = false;
    this.hitboxMesh.userData.hitZone = 'head' as HitZone;
    this.hitboxMesh.userData.enemyIndex = enemyIndex;
    this.orbGroup.add(this.hitboxMesh);

    const rimGeo = new THREE.SphereGeometry(this.orbRadius * 1.14, 20, 20);
    this.rimMat = new THREE.MeshBasicMaterial({
      color: palette.rim,
      side: THREE.BackSide,
    });
    const rimMesh = new THREE.Mesh(rimGeo, this.rimMat);
    this.orbGroup.add(rimMesh);

    this.orbGroup.position.set(0, 1.62, 0);
    this.root.add(this.orbGroup);
  }

  public setEnemyIndex(idx: number): void {
    this.hitboxMesh.userData.enemyIndex = idx;
  }

  public setHighlightColor(color: EnemyHighlightColor): void {
    this.currentHighlight = color;
    const p = HIGHLIGHT_COLORS[color];
    this.coreMat.color.setHex(p.core);
    this.coreMat.emissive.setHex(p.emissive);
    this.rimMat.color.setHex(p.rim);
  }

  public reset(): void {
    this.dead = false;
    this.deathTimer = 0;
    this.flinchTimer = 0;
    this.orbGroup.scale.setScalar(1);
    this.orbGroup.position.set(0, 1.62, 0);
    this.orbGroup.visible = true;
    this.setHighlightColor(this.currentHighlight);
    this.root.visible = true;
  }

  public triggerHitFlinch(): void {
    this.flinchTimer = 0.14;
    this.coreMat.color.setHex(0xffffff);
    this.coreMat.emissive.setHex(0x886622);
  }

  public triggerDeath(): void {
    this.dead = true;
    this.deathTimer = 0;
  }

  public updatePose(
    dt: number,
    worldPos: THREE.Vector3,
    velocity: number,
    strideDistance: number,
    crouch: number
  ): void {
    this.root.position.copy(worldPos);

    if (this.dead) {
      this.deathTimer += dt;
      const t = Math.min(1, this.deathTimer / 0.13);
      this.orbGroup.scale.setScalar(Math.max(0.01, 1 - t));
      if (t >= 1) {
        this.orbGroup.visible = false;
      }
      return;
    }

    const speedRatio = Math.min(1, Math.abs(velocity) / 4.65);
    const bob = Math.abs(Math.sin(strideDistance * 3.4)) * 0.018 * speedRatio;
    this.orbGroup.position.y = 1.62 - crouch * 0.44 + bob;

    if (this.flinchTimer > 0) {
      this.flinchTimer = Math.max(0, this.flinchTimer - dt);
      const pulse = 1 + (this.flinchTimer / 0.14) * 0.22;
      this.orbGroup.scale.setScalar(pulse);
      if (this.flinchTimer === 0) {
        this.setHighlightColor(this.currentHighlight);
        this.orbGroup.scale.setScalar(1);
      }
    }
  }

  public getVisibilityProbePoints(crouch: number): THREE.Vector3[] {
    this.root.updateMatrixWorld(true);
    const y = 1.62 - crouch * 0.44;
    const r = this.orbRadius * 0.85;
    return [
      new THREE.Vector3(0, y, 0),
      new THREE.Vector3(r, y, 0),
      new THREE.Vector3(-r, y, 0),
    ].map((p) => p.applyMatrix4(this.root.matrixWorld));
  }
}
