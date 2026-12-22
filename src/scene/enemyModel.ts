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
 * Floating Valorant head-sized target orb.
 * - Sits at exact Valorant standing head center height (1.62m), drops to 1.18m on crouch.
 * - Exact crisp head-sized sphere (0.142m radius) with high-contrast highlight rim and ground shadow
 *   for instant distance/depth readability from 9m to 38m.
 */
export class EnemyOrbModel {
  public readonly root = new THREE.Group();
  public readonly hitboxMeshes: THREE.Object3D[] = [];

  private orbGroup = new THREE.Group();
  private orbMesh: THREE.Mesh;
  private rimMesh: THREE.Mesh;
  private shadowMesh: THREE.Mesh;

  private coreMat: THREE.MeshStandardMaterial;
  private rimMat: THREE.MeshBasicMaterial;
  private shadowMat: THREE.MeshBasicMaterial;

  private dead = false;
  private deathTimer = 0;
  private flinchTimer = 0;
  private currentHighlight: EnemyHighlightColor;

  private readonly orbRadius = 0.142;

  constructor(highlight: EnemyHighlightColor = 'red') {
    this.currentHighlight = highlight;
    const palette = HIGHLIGHT_COLORS[highlight];

    // Main floating orb
    const orbGeo = new THREE.SphereGeometry(this.orbRadius, 24, 24);
    this.coreMat = new THREE.MeshStandardMaterial({
      color: palette.core,
      emissive: palette.emissive,
      roughness: 0.32,
      metalness: 0.18,
    });
    this.orbMesh = new THREE.Mesh(orbGeo, this.coreMat);
    this.orbMesh.castShadow = true;
    this.orbMesh.userData.hitZone = 'head' as HitZone;
    this.orbGroup.add(this.orbMesh);
    this.hitboxMeshes.push(this.orbMesh);

    // Crisp inverted-hull highlight rim so the orb reads sharply at 36m+
    const rimGeo = new THREE.SphereGeometry(this.orbRadius * 1.14, 20, 20);
    this.rimMat = new THREE.MeshBasicMaterial({
      color: palette.rim,
      side: THREE.BackSide,
    });
    this.rimMesh = new THREE.Mesh(rimGeo, this.rimMat);
    this.orbGroup.add(this.rimMesh);

    this.orbGroup.position.set(0, 1.62, 0);
    this.root.add(this.orbGroup);

    // Subtle ground contact shadow disk directly under the floating orb (essential for 3D depth!)
    const shadowGeo = new THREE.CircleGeometry(0.24, 18);
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x090d12,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.set(0, 0.015, 0);
    this.root.add(this.shadowMesh);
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
    this.shadowMesh.visible = true;
    this.shadowMat.opacity = 0.34;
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
      const t = Math.min(1, this.deathTimer / 0.14);
      // Instant crisp pop-collapse on kill
      this.orbGroup.scale.setScalar(Math.max(0.01, 1 - t));
      this.shadowMat.opacity = Math.max(0, 0.34 * (1 - t));
      if (t >= 1) {
        this.orbGroup.visible = false;
        this.shadowMesh.visible = false;
      }
      return;
    }

    // Exact Valorant head height: 1.62m standing, 1.18m crouched, subtle 1.5cm run bob
    const speedRatio = Math.min(1, Math.abs(velocity) / 5.4);
    const bob = Math.abs(Math.sin(strideDistance * 3.4)) * 0.018 * speedRatio;
    this.orbGroup.position.y = 1.62 - crouch * 0.44 + bob;

    // Dink flash recovery (non-lethal hit like Phantom 140 or Sheriff 145)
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

  /**
   * Returns world-space visibility probe points across the orb's horizontal width
   * so reaction timing starts on the exact frame the orb edge clears the corner wall.
   */
  public getVisibilityProbePoints(crouch: number): THREE.Vector3[] {
    this.root.updateMatrixWorld(true);
    const y = 1.62 - crouch * 0.44;
    const r = this.orbRadius * 0.85;
    const localPoints = [
      new THREE.Vector3(0, y, 0),
      new THREE.Vector3(r, y, 0),
      new THREE.Vector3(-r, y, 0),
    ];
    return localPoints.map((p) => p.applyMatrix4(this.root.matrixWorld));
  }

  public getCenterWorldPos(crouch: number): THREE.Vector3 {
    this.root.updateMatrixWorld(true);
    return new THREE.Vector3(0, 1.62 - crouch * 0.44, 0).applyMatrix4(this.root.matrixWorld);
  }
}
