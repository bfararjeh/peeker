import * as THREE from 'three';
import { WeaponId } from '../types';

/**
 * Sleek 3D first-person weapon viewmodel attached to the FPS camera.
 * Renders distinct silhouettes for Vandal, Phantom, Sheriff, Operator, and Guardian,
 * with crisp recoil kick, muzzle flash, ADS positioning, and reload tilt.
 */
export class WeaponViewmodel {
  public readonly root = new THREE.Group();
  private gunContainer = new THREE.Group();
  private currentGunMesh: THREE.Group | null = null;
  private muzzleFlash: THREE.Mesh;
  private muzzleLight: THREE.PointLight;
  private muzzlePos = new THREE.Vector3(0, 0.03, -0.55);

  private recoilKickZ = 0;
  private recoilKickPitch = 0;
  private flashTimer = 0;
  private adsBlend = 0;
  private reloadBlend = 0;
  private swayTime = 0;

  private readonly hipBasePos = new THREE.Vector3(0.24, -0.22, -0.44);
  private readonly adsBasePos = new THREE.Vector3(0.0, -0.155, -0.36);

  constructor() {
    this.root.add(this.gunContainer);

    const flashGeo = new THREE.OctahedronGeometry(0.055, 0);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.92,
    });
    this.muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleFlash.visible = false;
    this.gunContainer.add(this.muzzleFlash);

    this.muzzleLight = new THREE.PointLight(0xffb85c, 0, 3.5);
    this.gunContainer.add(this.muzzleLight);

    this.setWeapon('vandal');
  }

  public setWeapon(weaponId: WeaponId): void {
    if (this.currentGunMesh) {
      this.gunContainer.remove(this.currentGunMesh);
    }

    const g = new THREE.Group();
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x2d3542,
      emissive: 0x0b0e14,
      roughness: 0.4,
      metalness: 0.52,
    });
    const midMetal = new THREE.MeshStandardMaterial({
      color: 0x4b5668,
      emissive: 0x10141c,
      roughness: 0.44,
      metalness: 0.42,
    });
    const accentRed = new THREE.MeshStandardMaterial({
      color: 0xff4655,
      emissive: 0x2a080c,
      roughness: 0.45,
      metalness: 0.2,
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x1f242d,
      emissive: 0x080a0e,
      roughness: 0.82,
    });

    const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };

    if (weaponId === 'vandal') {
      // Iconic angular Vandal receiver + curved mag + exposed barrel
      box(0.062, 0.09, 0.36, 0, 0, 0, darkMetal);
      box(0.056, 0.055, 0.22, 0, 0.015, -0.26, midMetal);
      box(0.022, 0.022, 0.22, 0, 0.018, -0.45, darkMetal);
      box(0.064, 0.018, 0.14, 0, 0.052, -0.02, accentRed); // Top sight rail accent
      const mag = box(0.036, 0.14, 0.065, 0, -0.1, -0.09, gripMat);
      mag.rotation.x = 0.22;
      const grip = box(0.038, 0.11, 0.05, 0, -0.09, 0.11, gripMat);
      grip.rotation.x = -0.28;
      this.muzzlePos.set(0, 0.018, -0.58);
    } else if (weaponId === 'phantom') {
      // Sleek Phantom body + long suppressor cylinder
      box(0.058, 0.085, 0.38, 0, 0, 0, darkMetal);
      box(0.052, 0.065, 0.2, 0, 0.008, -0.24, midMetal);
      const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.26, 12), gripMat);
      suppressor.rotation.x = Math.PI / 2;
      suppressor.position.set(0, 0.012, -0.46);
      g.add(suppressor);
      box(0.044, 0.024, 0.11, 0, 0.052, 0.01, midMetal);
      box(0.034, 0.125, 0.055, 0, -0.095, -0.08, gripMat);
      this.muzzlePos.set(0, 0.012, -0.6);
    } else if (weaponId === 'sheriff') {
      // Heavy revolver cylinder + long squared barrel
      box(0.048, 0.072, 0.28, 0, 0.02, -0.16, midMetal);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.075, 10), darkMetal);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(0, 0.01, -0.03);
      g.add(cyl);
      box(0.042, 0.06, 0.12, 0, 0.005, 0.05, darkMetal);
      const grip = box(0.038, 0.12, 0.052, 0, -0.075, 0.09, gripMat);
      grip.rotation.x = -0.35;
      box(0.012, 0.016, 0.03, 0, 0.062, -0.27, accentRed);
      this.muzzlePos.set(0, 0.025, -0.33);
    } else if (weaponId === 'operator') {
      // Heavy sniper chassis + long barrel + prominent scope tube
      box(0.068, 0.095, 0.44, 0, -0.01, -0.02, darkMetal);
      box(0.03, 0.03, 0.44, 0, 0.01, -0.42, midMetal);
      box(0.05, 0.042, 0.07, 0, 0.01, -0.65, darkMetal); // Muzzle brake
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.26, 12), gripMat);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.078, -0.05);
      g.add(scope);
      box(0.07, 0.018, 0.16, 0, 0.032, -0.18, accentRed);
      this.muzzlePos.set(0, 0.01, -0.7);
    } else {
      // Guardian: slim, long-barreled precision DMR
      box(0.052, 0.076, 0.42, 0, 0, -0.04, midMetal);
      box(0.02, 0.02, 0.34, 0, 0.015, -0.4, darkMetal);
      box(0.042, 0.024, 0.12, 0, 0.048, -0.02, darkMetal);
      box(0.054, 0.012, 0.18, 0, 0.022, -0.18, accentRed);
      box(0.032, 0.1, 0.05, 0, -0.08, -0.06, gripMat);
      this.muzzlePos.set(0, 0.015, -0.58);
    }

    this.currentGunMesh = g;
    this.gunContainer.add(g);
    this.muzzleFlash.position.copy(this.muzzlePos);
    this.muzzleLight.position.copy(this.muzzlePos);
  }

  public triggerShot(kickStrength: number, suppressed: boolean): void {
    this.recoilKickZ = Math.min(0.11, this.recoilKickZ + 0.048 * kickStrength);
    this.recoilKickPitch = Math.min(0.24, this.recoilKickPitch + 0.085 * kickStrength);
    this.flashTimer = suppressed ? 0.022 : 0.042;
    this.muzzleFlash.scale.setScalar(suppressed ? 0.45 : 1.0 + Math.random() * 0.35);
    this.muzzleFlash.rotation.z = Math.random() * Math.PI;
    this.muzzleFlash.visible = true;
    this.muzzleLight.intensity = suppressed ? 0.8 : 2.6;
  }

  public getMuzzleWorldPosition(): THREE.Vector3 {
    this.gunContainer.updateMatrixWorld(true);
    return this.muzzlePos.clone().applyMatrix4(this.gunContainer.matrixWorld);
  }

  public update(dt: number, isAds: boolean, isSniperScoped: boolean, isReloading: boolean): void {
    this.root.visible = !isSniperScoped;

    this.swayTime += dt;
    this.adsBlend = THREE.MathUtils.lerp(this.adsBlend, isAds ? 1 : 0, Math.min(1, dt * 16));
    this.reloadBlend = THREE.MathUtils.lerp(this.reloadBlend, isReloading ? 1 : 0, Math.min(1, dt * 10));

    // Recover recoil kick
    this.recoilKickZ = THREE.MathUtils.lerp(this.recoilKickZ, 0, Math.min(1, dt * 18));
    this.recoilKickPitch = THREE.MathUtils.lerp(this.recoilKickPitch, 0, Math.min(1, dt * 16));

    // Muzzle flash decay
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.muzzleFlash.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    // Subtle idle breathing sway
    const swayAmp = (1 - this.adsBlend * 0.7) * 0.0022;
    const swayX = Math.sin(this.swayTime * 1.4) * swayAmp;
    const swayY = Math.cos(this.swayTime * 2.8) * swayAmp * 0.7;

    this.gunContainer.position.lerpVectors(this.hipBasePos, this.adsBasePos, this.adsBlend);
    this.gunContainer.position.x += swayX;
    this.gunContainer.position.y += swayY - this.reloadBlend * 0.14;
    this.gunContainer.position.z += this.recoilKickZ;

    this.gunContainer.rotation.x = this.recoilKickPitch - this.reloadBlend * 0.45;
    this.gunContainer.rotation.z = this.reloadBlend * 0.55;
  }
}
