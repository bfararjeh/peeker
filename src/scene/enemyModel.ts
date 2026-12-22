import * as THREE from 'three';
import { EnemyHighlightColor, HitZone } from '../types';

const HIGHLIGHT_HEX: Record<EnemyHighlightColor, number> = {
  red: 0xff3038,
  purple: 0xd154ff,
  yellow: 0xffe42e,
};

/**
 * Articulated Valorant-proportioned Tactical Agent (1.80m standing height, head center at 1.62m).
 * Includes:
 * - Accurate separated hitboxes (head sphere r=0.118m, torso/arms body, legs)
 * - Inverted-hull silhouette highlight outline (Red / Purple / Yellow)
 * - Stride animation synchronized to real m/s velocity + counter-strafe upright snap
 * - Crouch animation (head drops ~0.44m)
 * - Hit flinch & death collapse animation
 */
export class EnemyAgentModel {
  public readonly root = new THREE.Group();
  public readonly hitboxMeshes: THREE.Object3D[] = [];

  private bodyRig = new THREE.Group();
  private torsoGroup = new THREE.Group();
  private headGroup = new THREE.Group();
  private leftLeg = new THREE.Group();
  private rightLeg = new THREE.Group();
  private armsGroup = new THREE.Group();
  private outlineMaterials: THREE.MeshBasicMaterial[] = [];
  private visorMat: THREE.MeshBasicMaterial;
  private vestMat: THREE.MeshStandardMaterial;

  private dead = false;
  private deathTimer = 0;
  private deathFallDir = 1;
  private flinchTimer = 0;

  // Visibility probe points in local agent space (relative to root)
  private readonly probeOffsets = [
    new THREE.Vector3(0, 1.62, 0), // Head center
    new THREE.Vector3(0.18, 1.32, 0), // Right shoulder
    new THREE.Vector3(-0.18, 1.32, 0), // Left shoulder
    new THREE.Vector3(0, 1.15, 0), // Center torso
  ];

  constructor(highlight: EnemyHighlightColor = 'red') {
    const highlightHex = HIGHLIGHT_HEX[highlight];

    const suitMat = new THREE.MeshStandardMaterial({
      color: 0x3e4756,
      emissive: 0x11151d,
      roughness: 0.68,
      metalness: 0.12,
    });

    this.vestMat = new THREE.MeshStandardMaterial({
      color: 0x556275,
      emissive: 0x161c26,
      roughness: 0.58,
      metalness: 0.18,
    });

    const headMat = new THREE.MeshStandardMaterial({
      color: 0xe2c3a8,
      emissive: 0x1c140e,
      roughness: 0.62,
    });

    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1c2028,
      roughness: 0.75,
    });

    this.visorMat = new THREE.MeshBasicMaterial({
      color: highlightHex,
    });

    const gunMat = new THREE.MeshStandardMaterial({
      color: 0x16191f,
      roughness: 0.45,
      metalness: 0.4,
    });

    const makeOutlineMat = (): THREE.MeshBasicMaterial => {
      const m = new THREE.MeshBasicMaterial({
        color: highlightHex,
        side: THREE.BackSide,
      });
      this.outlineMaterials.push(m);
      return m;
    };

    const addPartWithOutline = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      outlineScale = 1.12,
      hitZone?: HitZone
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);

      // Crisp Valorant-style enemy highlight silhouette
      const outline = new THREE.Mesh(geo, makeOutlineMat());
      outline.scale.setScalar(outlineScale);
      mesh.add(outline);

      if (hitZone) {
        mesh.userData.hitZone = hitZone;
        this.hitboxMeshes.push(mesh);
      }
      return mesh;
    };

    // === LEGS (0.0m to 0.88m) ===
    const hipY = 0.88;
    this.leftLeg.position.set(-0.115, hipY, 0);
    this.rightLeg.position.set(0.115, hipY, 0);
    this.bodyRig.add(this.leftLeg, this.rightLeg);

    const legGeo = new THREE.CapsuleGeometry(0.088, 0.66, 6, 10);
    addPartWithOutline(this.leftLeg, legGeo, suitMat, [0, -0.44, 0], 1.12, 'leg');
    addPartWithOutline(this.rightLeg, legGeo, suitMat, [0, -0.44, 0], 1.12, 'leg');

    // Boots
    const bootGeo = new THREE.BoxGeometry(0.14, 0.12, 0.24);
    addPartWithOutline(this.leftLeg, bootGeo, hairMat, [0, -0.82, 0.04], 1.1, 'leg');
    addPartWithOutline(this.rightLeg, bootGeo, hairMat, [0, -0.82, 0.04], 1.1, 'leg');

    // === TORSO (0.88m to 1.48m) ===
    this.torsoGroup.position.set(0, hipY, 0);
    this.bodyRig.add(this.torsoGroup);

    // Tactical chest/vest
    const chestGeo = new THREE.BoxGeometry(0.38, 0.56, 0.23);
    addPartWithOutline(this.torsoGroup, chestGeo, this.vestMat, [0, 0.31, 0], 1.09, 'body');

    // Shoulders
    const shoulderGeo = new THREE.SphereGeometry(0.105, 10, 10);
    addPartWithOutline(this.torsoGroup, shoulderGeo, suitMat, [-0.22, 0.51, 0], 1.12, 'body');
    addPartWithOutline(this.torsoGroup, shoulderGeo, suitMat, [0.22, 0.51, 0], 1.12, 'body');

    // Neck
    const neckGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.1, 8);
    addPartWithOutline(this.torsoGroup, neckGeo, headMat, [0, 0.62, 0], 1.08, 'body');

    // === HEAD (center at 1.62m standing!) ===
    this.headGroup.position.set(0, 0.74, 0); // 0.88 + 0.74 = 1.62m!
    this.torsoGroup.add(this.headGroup);

    // Visual head
    const headGeo = new THREE.SphereGeometry(0.112, 14, 14);
    addPartWithOutline(this.headGroup, headGeo, headMat, [0, 0, 0], 1.15);

    // Tactical helmet / hair cap
    const capGeo = new THREE.SphereGeometry(0.117, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.set(0, 0.012, -0.006);
    this.headGroup.add(cap);

    // Glowing tactical visor band (immediately tells you where the face/head is even at 37m!)
    const visorGeo = new THREE.BoxGeometry(0.175, 0.04, 0.05);
    const visor = new THREE.Mesh(visorGeo, this.visorMat);
    visor.position.set(0, 0.01, 0.095);
    this.headGroup.add(visor);

    // Dedicated slightly forgiving head hitbox sphere (matches Valorant's crisp 0.118m head sphere)
    const headHitboxMat = new THREE.MeshBasicMaterial({ visible: false });
    const headHitbox = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 12), headHitboxMat);
    headHitbox.userData.hitZone = 'head' as HitZone;
    this.headGroup.add(headHitbox);
    this.hitboxMeshes.push(headHitbox);

    // === ARMS & RIFLE (Aimed forward at +Z toward player) ===
    this.armsGroup.position.set(0, 0.48, 0.06);
    this.torsoGroup.add(this.armsGroup);

    const armGeo = new THREE.CapsuleGeometry(0.055, 0.34, 6, 8);
    const rightArm = addPartWithOutline(this.armsGroup, armGeo, suitMat, [0.18, -0.08, 0.16], 1.12, 'body');
    rightArm.rotation.x = Math.PI * 0.44;
    rightArm.rotation.z = 0.25;

    const leftArm = addPartWithOutline(this.armsGroup, armGeo, suitMat, [-0.15, -0.09, 0.2], 1.12, 'body');
    leftArm.rotation.x = Math.PI * 0.46;
    leftArm.rotation.z = -0.35;

    // Enemy's rifle (dark silhouette pointing toward player)
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.72), gunMat);
    rifle.position.set(0.05, -0.06, 0.36);
    this.armsGroup.add(rifle);

    this.root.add(this.bodyRig);
  }

  public setHighlightColor(color: EnemyHighlightColor): void {
    const hex = HIGHLIGHT_HEX[color];
    for (const mat of this.outlineMaterials) {
      mat.color.setHex(hex);
    }
    this.visorMat.color.setHex(hex);
  }

  public reset(): void {
    this.dead = false;
    this.deathTimer = 0;
    this.flinchTimer = 0;
    this.bodyRig.position.set(0, 0, 0);
    this.bodyRig.rotation.set(0, 0, 0);
    this.torsoGroup.rotation.set(0, 0, 0);
    this.torsoGroup.position.set(0, 0.88, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    this.root.visible = true;
  }

  public triggerHitFlinch(): void {
    this.flinchTimer = 0.11;
  }

  public triggerDeath(fallDir: number): void {
    this.dead = true;
    this.deathTimer = 0;
    this.deathFallDir = fallDir >= 0 ? 1 : -1;
  }

  public updatePose(
    dt: number,
    worldPos: THREE.Vector3,
    playerEyePos: THREE.Vector3,
    velocity: number,
    strideDistance: number,
    crouch: number
  ): void {
    this.root.position.copy(worldPos);

    // Face horizontally toward player (just like a real player pre-aiming the angle!)
    const dx = playerEyePos.x - worldPos.x;
    const dz = playerEyePos.z - worldPos.z;
    this.root.rotation.y = Math.atan2(dx, dz);

    if (this.dead) {
      this.deathTimer += dt;
      const t = Math.min(1, this.deathTimer / 0.28);
      const ease = 1 - Math.pow(1 - t, 3);
      // Crisp tactical collapse backward/sideways
      this.bodyRig.rotation.x = -ease * (Math.PI * 0.48);
      this.bodyRig.rotation.z = ease * 0.24 * this.deathFallDir;
      this.bodyRig.position.y = ease * 0.12;
      return;
    }

    // Crouch offset (Valorant crouch drops head ~0.44m)
    const crouchDrop = crouch * 0.44;
    this.torsoGroup.position.y = 0.88 - crouchDrop;
    this.leftLeg.position.y = 0.88 - crouchDrop * 0.55;
    this.rightLeg.position.y = 0.88 - crouchDrop * 0.55;

    // Velocity-synced running stride animation
    const speedRatio = Math.min(1, Math.abs(velocity) / 5.4);
    const phase = strideDistance * 3.4;
    const legSwing = Math.sin(phase) * 0.62 * speedRatio;
    this.leftLeg.rotation.x = legSwing + crouch * 0.45;
    this.rightLeg.rotation.x = -legSwing + crouch * 0.45;

    // Subtle vertical bob while running
    this.bodyRig.position.y = Math.abs(Math.sin(phase)) * 0.045 * speedRatio;

    // Authentic Valorant sideways strafe lean (snaps cleanly upright when counter-strafed!)
    const leanTarget = -Math.sign(velocity) * 0.08 * speedRatio;
    this.torsoGroup.rotation.z = THREE.MathUtils.lerp(this.torsoGroup.rotation.z, leanTarget, Math.min(1, dt * 18));

    // Hit flinch kickback
    if (this.flinchTimer > 0) {
      this.flinchTimer = Math.max(0, this.flinchTimer - dt);
      const f = this.flinchTimer / 0.11;
      this.torsoGroup.rotation.x = -f * 0.14;
    } else {
      this.torsoGroup.rotation.x = crouch * 0.1;
    }
  }

  /**
   * Returns world-space probe points on the enemy (head + shoulders + torso)
   * used to determine the exact frame the enemy clears the corner wall.
   */
  public getVisibilityProbePoints(crouch: number): THREE.Vector3[] {
    this.root.updateMatrixWorld(true);
    const crouchDrop = crouch * 0.44;
    return this.probeOffsets.map((p) => {
      const world = new THREE.Vector3(p.x, p.y - crouchDrop, p.z);
      return world.applyMatrix4(this.root.matrixWorld);
    });
  }

  public getHeadWorldPos(crouch: number): THREE.Vector3 {
    this.root.updateMatrixWorld(true);
    return new THREE.Vector3(0, 1.62 - crouch * 0.44, 0).applyMatrix4(this.root.matrixWorld);
  }
}
