import * as THREE from 'three';
import { AngleDefinition, BuiltAngleScene } from '../data/angles';
import { FlashMode, FlashType } from '../types';

export interface FlashPopResult {
  flashType: FlashType;
  blinded: boolean;
}

/**
 * Authentic Valorant Flash System:
 * - Around Wall (Phoenix Curveball / Skye Guiding Light): curves tightly around the corner edge
 * - Over Wall (KAY/O / Yoru pop-flash): arcs high over the top of the occluding wall
 * - Through Wall (Breach Flashpoint): drills a glowing fissure onto the front wall face then pops through
 *
 * Blind rule: if the flash pops ANYWHERE on the player's screen (inside camera frustum & unoccluded),
 * the player gets full Valorant white-gold blind (~2.0s). Flicking away before pop dodges it cleanly!
 */
export class FlashController {
  public readonly group = new THREE.Group();

  private active = false;
  private popped = false;
  private flashType: FlashType = 'around';
  private elapsed = 0;
  private popDuration = 0.62;

  private startPos = new THREE.Vector3();
  private controlPos = new THREE.Vector3();
  private popPos = new THREE.Vector3();

  // Visuals
  private coreMesh: THREE.Mesh;
  private coreMat: THREE.MeshBasicMaterial;
  private ringMesh: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private burstMesh: THREE.Mesh;
  private burstMat: THREE.MeshBasicMaterial;
  private flashLight: THREE.PointLight;
  private burstTimer = 0;

  // Screen blind / dodge state
  public blindOpacity = 0;
  public dodgeGlintOpacity = 0;
  private blindHoldTimer = 0;
  private blindFadeTimer = 0;

  private raycaster = new THREE.Raycaster();

  constructor() {
    this.coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff6cc,
      transparent: true,
      opacity: 1,
    });
    this.coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), this.coreMat);
    this.coreMesh.visible = false;
    this.group.add(this.coreMesh);

    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xffb838,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    this.ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.28, 24), this.ringMat);
    this.ringMesh.visible = false;
    this.group.add(this.ringMesh);

    this.burstMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    this.burstMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), this.burstMat);
    this.burstMesh.visible = false;
    this.group.add(this.burstMesh);

    this.flashLight = new THREE.PointLight(0xffe08a, 0, 14);
    this.group.add(this.flashLight);
  }

  public shouldTriggerFlash(mode: FlashMode): boolean {
    if (mode === 'off') return false;
    if (mode === 'always') return true;
    return Math.random() < 0.45; // 'sometimes'
  }

  public pickFlashType(angle: AngleDefinition): FlashType {
    // Allow all 3 types; favor over-wall slightly more on open-sky chokes
    const choices: FlashType[] = angle.openSkyChoke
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

  public launch(angle: AngleDefinition, built: BuiltAngleScene, type: FlashType): void {
    this.active = true;
    this.popped = false;
    this.flashType = type;
    this.elapsed = 0;

    const wallFrontZ = -(angle.cornerWallZ - built.wallDepth);
    const enemyY = angle.enemyFloorY;

    if (type === 'around') {
      // Phoenix curveball / Skye bird curving tightly around the corner
      this.popDuration = 0.56 + Math.random() * 0.14;
      this.startPos.set(
        built.grazeX - angle.peekDir * 1.1,
        enemyY + 1.85,
        -angle.enemyPathZ
      );
      this.controlPos.set(
        angle.cornerWallX + angle.peekDir * 0.55,
        enemyY + 2.05,
        wallFrontZ + 0.55
      );
      this.popPos.set(
        built.grazeX + angle.peekDir * (0.7 + Math.random() * 0.65),
        enemyY + 1.75 + Math.random() * 0.5,
        wallFrontZ + 0.65
      );
      this.coreMat.color.setHex(0xfff1a8);
      this.ringMat.color.setHex(0xff9f2e);
    } else if (type === 'over') {
      // KAY/O / Yoru pop-flash soaring over the occluding wall top!
      this.popDuration = 0.68 + Math.random() * 0.14;
      const wallTopY = enemyY + angle.wallHeight;
      this.startPos.set(
        angle.cornerWallX - angle.peekDir * 2.1,
        enemyY + 2.4,
        -(angle.enemyPathZ + 1.2)
      );
      this.controlPos.set(
        angle.cornerWallX - angle.peekDir * 0.6,
        wallTopY + 1.25,
        -angle.cornerWallZ
      );
      this.popPos.set(
        built.grazeX + angle.peekDir * (0.35 + Math.random() * 0.9),
        Math.min(wallTopY + 0.5, enemyY + 2.65 + Math.random() * 0.75),
        wallFrontZ + 1.2
      );
      this.coreMat.color.setHex(0xd4f7ff);
      this.ringMat.color.setHex(0x52d6ff);
    } else {
      // Breach Flashpoint drilling straight through the front face of the occluding wall!
      this.popDuration = 0.6 + Math.random() * 0.12;
      const wallX = angle.cornerWallX - angle.peekDir * (0.65 + Math.random() * 0.85);
      const wallY = enemyY + 1.55 + Math.random() * 0.65;
      const surfaceZ = wallFrontZ + 0.08;
      this.startPos.set(wallX, wallY, surfaceZ);
      this.controlPos.set(wallX, wallY, surfaceZ);
      this.popPos.set(wallX, wallY, surfaceZ + 0.18);
      this.coreMat.color.setHex(0xffb84d);
      this.ringMat.color.setHex(0xff5e1a);
    }

    this.coreMesh.position.copy(this.startPos);
    this.ringMesh.position.copy(this.startPos);
    this.coreMesh.visible = true;
    this.ringMesh.visible = true;
    this.flashLight.position.copy(this.startPos);
    this.flashLight.intensity = 2.2;
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    occluders: THREE.Object3D[]
  ): FlashPopResult | null {
    let popResult: FlashPopResult | null = null;

    // Update blind overlay decay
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
      this.dodgeGlintOpacity = Math.max(0, this.dodgeGlintOpacity - dt * 1.1);
    }

    // Burst sphere fade after pop
    if (this.burstTimer > 0) {
      this.burstTimer = Math.max(0, this.burstTimer - dt);
      const k = 1 - this.burstTimer / 0.18;
      this.burstMesh.scale.setScalar(1 + k * 2.6);
      this.burstMat.opacity = (1 - k) * 0.85;
      this.flashLight.intensity = (1 - k) * 8.0;
      if (this.burstTimer === 0) {
        this.burstMesh.visible = false;
        this.flashLight.intensity = 0;
      }
    }

    if (!this.active || this.popped) return null;

    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / this.popDuration);

    if (this.flashType === 'through') {
      // Growing sizzling charge ring flat on the wall face facing the player
      this.coreMesh.position.copy(this.startPos);
      this.ringMesh.position.copy(this.startPos);
      this.ringMesh.rotation.set(0, 0, this.elapsed * 7.5);
      const pulse = 0.65 + t * 1.35 + Math.sin(this.elapsed * 42) * 0.12;
      this.coreMesh.scale.setScalar(0.55 + t * 0.85);
      this.ringMesh.scale.setScalar(pulse);
      this.flashLight.position.copy(this.startPos);
      this.flashLight.intensity = 1.8 + t * 4.5;
    } else {
      // Smooth quadratic Bezier trajectory (curves around corner or arcs over wall!)
      const inv = 1 - t;
      const pos = new THREE.Vector3()
        .addScaledVector(this.startPos, inv * inv)
        .addScaledVector(this.controlPos, 2 * inv * t)
        .addScaledVector(this.popPos, t * t);

      this.coreMesh.position.copy(pos);
      this.ringMesh.position.copy(pos);
      this.ringMesh.lookAt(camera.position);
      this.coreMesh.scale.setScalar(0.85 + t * 0.55);
      this.ringMesh.scale.setScalar(0.75 + t * 1.15);
      this.flashLight.position.copy(pos);
      this.flashLight.intensity = 2.0 + t * 3.5;
    }

    if (t >= 1) {
      this.popped = true;
      this.active = false;
      this.coreMesh.visible = false;
      this.ringMesh.visible = false;

      // Visual 3D pop burst
      this.burstMesh.position.copy(this.popPos);
      this.burstMesh.scale.setScalar(0.9);
      this.burstMat.opacity = 0.9;
      this.burstMesh.visible = true;
      this.burstTimer = 0.18;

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

  /**
   * Checks if the flash pop point is on the player's screen IN ANY WAY:
   * - In front of the camera
   * - Anywhere inside the viewport frustum (|ndc.x| <= 1.02 && |ndc.y| <= 1.02)
   * - Unoccluded by solid walls
   */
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

    // Must be in front of the player camera plane
    if (camForward.dot(dir) <= 0.01) return false;

    // Project into screen NDC space: anywhere inside [-1, 1] x [-1, 1] is on-screen!
    const ndc = this.popPos.clone().project(camera);
    if (ndc.z < -1 || ndc.z > 1) return false;
    if (Math.abs(ndc.x) > 1.02 || Math.abs(ndc.y) > 1.02) return false;

    // Through-wall Breach flash pops directly out of the front wall face, always unoccluded if on screen
    if (this.flashType === 'through') return true;

    // Verify no solid wall blocks line-of-sight to the pop point
    this.raycaster.set(camPos, dir);
    this.raycaster.far = Math.max(0.05, dist - 0.14);
    const hits = this.raycaster.intersectObjects(occluders, false);
    return hits.length === 0;
  }
}
