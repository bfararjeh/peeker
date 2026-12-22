import * as THREE from 'three';
import { ANGLES, AngleDefinition, BuiltAngleScene, buildAngleScene } from '../data/angles';
import { getWeaponDamage, WEAPONS } from '../data/weapons';
import { EnemyOrbModel } from '../scene/enemyModel';
import {
  AngleFilter,
  FlashType,
  HitZone,
  RoundResult,
  SessionConfig,
  SessionSummary,
  SwingType,
  UserSettings,
  WeaponSpec,
} from '../types';
import { SoundEngine } from './audio';
import { EffectsManager } from './effects';
import { FLASH_POP_SECONDS, FlashController, FlashPopResult } from './flash';
import { EnemyMovementController, pickSwingType } from './movement';
import { computeSessionSummary } from './scoring';

/**
 * Exact Valorant Horizontal FOV = 103 deg.
 * Computing vertical FOV dynamically from aspect ensures 103 deg horizontal FOV on both
 * 16:9 desktops (vfov = 70.53 deg) and 16:10 MacBooks (vfov = 76.2 deg), keeping angular
 * character movement speed 1:1 identical to Valorant across monitors.
 */
const VALORANT_HFOV_DEG = 103.0;
const VALORANT_DEG_PER_COUNT = 0.07;

export type GamePhase = 'menu' | 'holding' | 'active' | 'round_end' | 'paused' | 'summary';

export interface HudSnapshot {
  phase: GamePhase;
  roundNumber: number;
  totalRounds: number;
  angle: AngleDefinition;
  weapon: WeaponSpec;
  ammo: number;
  isReloading: boolean;
  reloadProgress: number;
  zoomLevel: number;
  isSniperScoped: boolean;
  enemyHp: number;
  enemyMaxHp: number;
  currentSwingType: SwingType;
  liveTtkMs: number | null;
  lastResult: RoundResult | null;
  isPointerLocked: boolean;
}

export interface HitFeedbackEvent {
  zone: HitZone;
  damage: number;
  killed: boolean;
}

export interface FrameVisualsEvent {
  blindOpacity: number;
  dodgeGlintOpacity: number;
  firingErrorPx: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onHitFeedback: (ev: HitFeedbackEvent) => void;
  onFlashPop: (ev: FlashPopResult) => void;
  onFrameVisuals: (ev: FrameVisualsEvent) => void;
  onSessionComplete: (summary: SessionSummary) => void;
  onPauseChange: (paused: boolean) => void;
}

/** Center-weighted Gaussian random sample clamped cleanly to [-2.2, 2.2] */
function gaussianRand(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return Math.max(-2.2, Math.min(2.2, z));
}

export class PeekerGameEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;

  private enemyOrb: EnemyOrbModel;
  private effects: EffectsManager;
  private flash: FlashController;
  private movement: EnemyMovementController;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;

  private settings: UserSettings;
  private config: SessionConfig;
  private phase: GamePhase = 'menu';
  private phaseBeforePause: GamePhase = 'holding';

  // Angle & Round state
  private currentAngle: AngleDefinition = ANGLES[0];
  private builtAngle: BuiltAngleScene | null = null;
  private roundQueue: AngleDefinition[] = [];
  private roundIndex = 0;
  private results: RoundResult[] = [];
  private lastResult: RoundResult | null = null;

  // Timing inside a round
  private holdDelaySeconds = 2.0;
  private holdTimer = 0;
  private roundEndTimer = 0;
  private enemyVisibleYet = false;
  private visibleAtMs = 0;
  private firstShotAtMs: number | null = null;

  // Flash scheduling for current round
  private roundPlannedFlashType: FlashType | null = null;
  private flashLaunchAtSec = 0;
  private flashLaunched = false;
  private roundFlashBlinded = false;

  // Enemy HP & hit counters for current round
  private enemyHp = 150;
  private roundShotsFired = 0;
  private roundHits = 0;
  private roundHeadshots = 0;
  private roundTotalDamage = 0;

  // FPS camera orientation & dual-curve Valorant recoil state
  private baseYaw = 0;
  private basePitch = 0;
  private cameraRecoilPitch = 0;
  private cameraRecoilYaw = 0;
  private cameraPunchPitch = 0;
  private bulletRecoilPitch = 0;
  private bulletRecoilYaw = 0;
  private sprayPhaseSign = 1;
  private recoilShotsCount = 0;
  private bloomDeg = 0;
  private timeSinceLastShot = 99;
  private fovPunchDeg = 0;

  // Weapon state
  private ammo = 25;
  private fireCooldown = 0;
  private isReloading = false;
  private reloadTimer = 0;
  private zoomIndex = 0;
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private isPointerLocked = false;

  private menuOrbitTime = 0;
  private raycaster = new THREE.Raycaster();
  private rafId = 0;
  private lastFrameTime = 0;
  private hudEmitAccum = 0;

  constructor(
    canvas: HTMLCanvasElement,
    settings: UserSettings,
    config: SessionConfig,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.settings = settings;
    this.config = config;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(this.computeBaseVfovDeg(aspect), aspect, 0.15, 160);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Lighting
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xdbe9f8, 0x5d564e, 0.45);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.5);
    this.sunLight.position.set(16, 28, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.sound = new SoundEngine();
    this.sound.setVolume(settings.masterVolume);

    this.enemyOrb = new EnemyOrbModel(settings.enemyHighlight);
    this.scene.add(this.enemyOrb.root);

    this.effects = new EffectsManager();
    this.scene.add(this.effects.group);

    this.flash = new FlashController();
    this.scene.add(this.flash.group);

    this.movement = new EnemyMovementController(() => {
      if (this.phase === 'active') {
        this.sound.playFootstep(this.currentAngle.distanceMeters);
      }
    });

    this.loadPreviewAngle(this.pickPreviewAngle(config.angleFilter));
    this.bindEvents();

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  private computeBaseVfovDeg(aspect: number): number {
    const clampedAspect = Math.max(1.2, Math.min(2.1, aspect));
    const halfHfovRad = THREE.MathUtils.degToRad(VALORANT_HFOV_DEG * 0.5);
    return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfHfovRad) / clampedAspect));
  }

  public updateSettings(next: UserSettings): void {
    this.settings = next;
    this.sound.setVolume(next.masterVolume);
    this.enemyOrb.setHighlightColor(next.enemyHighlight);
  }

  public updateConfigPreview(next: SessionConfig): void {
    const angleChanged = next.angleFilter !== this.config.angleFilter;
    this.config = next;
    if (angleChanged && this.phase === 'menu') {
      this.loadPreviewAngle(this.pickPreviewAngle(next.angleFilter));
    }
  }

  public startSession(config: SessionConfig): void {
    this.config = config;
    this.sound.unlock();
    this.results = [];
    this.lastResult = null;
    this.roundIndex = 0;
    this.roundQueue = this.buildRoundQueue(config.rounds, config.angleFilter);
    this.startRound(0);
    this.requestPointerLock();
  }

  public resumeSession(): void {
    if (this.phase !== 'paused') return;
    this.sound.unlock();
    this.phase = this.phaseBeforePause;
    this.callbacks.onPauseChange(false);
    this.requestPointerLock();
    this.emitHud();
  }

  public returnToMenu(): void {
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.zoomIndex = 0;
    this.fovPunchDeg = 0;
    this.flash.reset();
    this.applyCameraFov();
    this.phase = 'menu';
    this.exitPointerLock();
    this.callbacks.onPauseChange(false);
    this.callbacks.onFrameVisuals({ blindOpacity: 0, dodgeGlintOpacity: 0, firingErrorPx: 0 });
    this.loadPreviewAngle(this.pickPreviewAngle(this.config.angleFilter));
    this.emitHud();
  }

  public requestPointerLock(): void {
    try {
      if (document.pointerLockElement !== this.canvas) {
        const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Ignore pointer lock rejection in restricted/unfocused contexts
          });
        }
      }
    } catch {
      // Ignore pointer lock rejection
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.dispose();
  }

  private getWeapon(): WeaponSpec {
    return WEAPONS[this.config.weaponId];
  }

  private getCurrentZoom(): number {
    const w = this.getWeapon();
    if (this.zoomIndex === 0 || w.zoomLevels.length === 0) return 1.0;
    if (w.isSniperScope) return this.settings.operatorZoom;
    return w.zoomLevels[Math.min(this.zoomIndex - 1, w.zoomLevels.length - 1)];
  }

  private isSniperScoped(): boolean {
    return this.getWeapon().isSniperScope && this.zoomIndex > 0;
  }

  private pickPreviewAngle(filter: AngleFilter): AngleDefinition {
    const matching = this.filterAngles(filter);
    return matching[0] ?? ANGLES[0];
  }

  private filterAngles(filter: AngleFilter): AngleDefinition[] {
    if (filter === 'all') return ANGLES;
    if (filter === 'close' || filter === 'mid' || filter === 'far' || filter === 'elevated') {
      return ANGLES.filter((a) => a.rangeCategory === filter);
    }
    if (filter.startsWith('map:')) {
      const mapName = filter.slice(4);
      const byMap = ANGLES.filter((a) => a.mapName === mapName);
      return byMap.length > 0 ? byMap : ANGLES;
    }
    const exact = ANGLES.find((a) => a.id === filter);
    return exact ? [exact] : ANGLES;
  }

  private buildRoundQueue(rounds: number, filter: AngleFilter): AngleDefinition[] {
    const pool = this.filterAngles(filter);
    const queue: AngleDefinition[] = [];
    let lastId = '';

    for (let i = 0; i < rounds; i++) {
      let candidates = pool;
      if (pool.length > 1) {
        candidates = pool.filter((a) => a.id !== lastId);
      }
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      queue.push(chosen);
      lastId = chosen.id;
    }
    return queue;
  }

  private loadAngleIntoScene(angle: AngleDefinition): void {
    if (this.builtAngle) {
      this.scene.remove(this.builtAngle.group);
    }
    this.effects.clear();
    this.flash.reset();
    this.currentAngle = angle;
    this.builtAngle = buildAngleScene(angle);
    this.scene.add(this.builtAngle.group);

    const { theme } = angle;
    this.scene.background = new THREE.Color(theme.skyColor);
    this.scene.fog = new THREE.Fog(theme.fogColor, theme.fogNear, theme.fogFar);
    this.sunLight.color.setHex(theme.sunColor);
    this.sunLight.intensity = theme.sunIntensity;
    this.ambientLight.color.setHex(theme.ambientColor);
    this.ambientLight.intensity = theme.ambientIntensity;

    this.camera.position.copy(this.builtAngle.playerEyePos);

    const dir = this.builtAngle.initialLookTarget
      .clone()
      .sub(this.builtAngle.playerEyePos)
      .normalize();
    this.baseYaw = Math.atan2(-dir.x, -dir.z);
    this.basePitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    this.cameraRecoilPitch = 0;
    this.cameraRecoilYaw = 0;
    this.cameraPunchPitch = 0;
    this.bulletRecoilPitch = 0;
    this.bulletRecoilYaw = 0;
    this.recoilShotsCount = 0;
    this.bloomDeg = 0;
    this.timeSinceLastShot = 99;
    this.fovPunchDeg = 0;
    this.applyCameraRotation();
  }

  private loadPreviewAngle(angle: AngleDefinition): void {
    this.loadAngleIntoScene(angle);
    this.enemyOrb.reset();
    if (this.builtAngle) {
      const pos = this.builtAngle.getEnemyWorldPos(1.0);
      this.enemyOrb.updatePose(0.016, pos, 0, 0, 0);
    }
  }

  private startRound(index: number): void {
    const angle = this.roundQueue[index] ?? ANGLES[0];
    this.roundIndex = index;
    this.loadAngleIntoScene(angle);

    const weapon = this.getWeapon();
    this.ammo = weapon.magSize;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.zoomIndex = 0;
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.applyCameraFov();

    this.enemyHp = this.settings.enemyHp;
    this.roundShotsFired = 0;
    this.roundHits = 0;
    this.roundHeadshots = 0;
    this.roundTotalDamage = 0;

    this.enemyVisibleYet = false;
    this.visibleAtMs = 0;
    this.firstShotAtMs = null;

    // Decide whether an enemy flash precedes this swing!
    this.flashLaunched = false;
    this.roundFlashBlinded = false;
    if (this.flash.shouldTriggerFlash(this.config.flashMode)) {
      this.roundPlannedFlashType = this.flash.pickFlashType(angle);
      // Flash appears after 0.85..2.0s hold, pops after exact FLASH_POP_SECONDS (0.52s), then orb swings right behind it
      this.flashLaunchAtSec = 0.85 + Math.random() * 1.15;
      this.holdDelaySeconds = this.flashLaunchAtSec + FLASH_POP_SECONDS + 0.08 + Math.random() * 0.16;
    } else {
      this.roundPlannedFlashType = null;
      this.flashLaunchAtSec = 999;
      this.holdDelaySeconds = 1.05 + Math.random() * 2.25;
    }

    const swingType = pickSwingType(this.config.swingPool, this.config.jiggleEnabled);
    this.movement.reset(swingType, angle.maxWideDistance);
    this.enemyOrb.reset();

    if (this.builtAngle) {
      const startPos = this.builtAngle.getEnemyWorldPos(this.movement.state.offset);
      this.enemyOrb.updatePose(0.016, startPos, 0, 0, 0);
    }

    this.holdTimer = 0;
    this.phase = 'holding';
    this.emitHud();
  }

  private applyCameraRotation(): void {
    const totalPitch = THREE.MathUtils.clamp(
      this.basePitch + this.cameraRecoilPitch + this.cameraPunchPitch,
      -Math.PI * 0.47,
      Math.PI * 0.47
    );
    this.camera.rotation.y = this.baseYaw + this.cameraRecoilYaw;
    this.camera.rotation.x = totalPitch;
    this.camera.rotation.z = 0;
  }

  private applyCameraFov(): void {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const baseVfovDeg = this.computeBaseVfovDeg(aspect);
    const zoom = this.getCurrentZoom();
    const baseHalfRad = THREE.MathUtils.degToRad(baseVfovDeg * 0.5);
    const zoomedVfovDeg = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(baseHalfRad) / zoom));
    this.camera.fov = Math.max(8, zoomedVfovDeg - this.fovPunchDeg);
    this.camera.updateProjectionMatrix();
  }

  private bindEvents(): void {
    window.addEventListener('pointerdown', () => this.sound.unlock(), { once: true });
    window.addEventListener('resize', this.onResize);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.applyCameraFov();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.phase !== 'menu' && this.phase !== 'summary') {
      e.preventDefault();
    }
  };

  private onPointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.canvas;
    if (
      !this.isPointerLocked &&
      (this.phase === 'holding' || this.phase === 'active' || this.phase === 'round_end')
    ) {
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      if (this.zoomIndex > 0) {
        this.zoomIndex = 0;
        this.applyCameraFov();
      }
      this.phaseBeforePause = this.phase;
      this.phase = 'paused';
      this.callbacks.onPauseChange(true);
    }
    this.emitHud();
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.isPointerLocked) return;
    if (this.phase !== 'holding' && this.phase !== 'active' && this.phase !== 'round_end') {
      return;
    }

    // Exact Valorant yaw/pitch conversion: 0.07 deg/count * sens, scoped scaled strictly by 1 / zoom
    // (invariant to momentary shot FOV punch!)
    const zoom = this.getCurrentZoom();
    const sensScale = zoom > 1.001 ? (1 / zoom) * this.settings.scopedSensitivityMultiplier : 1.0;

    const degPerCount = VALORANT_DEG_PER_COUNT * this.settings.sensitivity * sensScale;
    const radPerCount = THREE.MathUtils.degToRad(degPerCount);

    this.baseYaw -= e.movementX * radPerCount;
    this.basePitch = THREE.MathUtils.clamp(
      this.basePitch - e.movementY * radPerCount,
      -Math.PI * 0.46,
      Math.PI * 0.46
    );
    this.applyCameraRotation();
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'holding' && this.phase !== 'active' && this.phase !== 'round_end') {
      return;
    }
    if (!this.isPointerLocked) {
      this.requestPointerLock();
      return;
    }

    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.tryFire();
    } else if (e.button === 2) {
      this.mouseDownRight = true;
      this.setZoom(true);
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseDownLeft = false;
    } else if (e.button === 2) {
      this.mouseDownRight = false;
      this.setZoom(false);
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.phase !== 'holding' && this.phase !== 'active' && this.phase !== 'round_end') {
      return;
    }
    if (e.code === 'KeyR') {
      this.startReload();
    }
  };

  private setZoom(active: boolean): void {
    const weapon = this.getWeapon();
    if (weapon.zoomLevels.length === 0) return;

    if (active) {
      if (this.isReloading) return;
      if (weapon.isSniperScope && this.fireCooldown > 0) return;
      if (this.zoomIndex === 1) return;
      this.zoomIndex = 1;
      this.applyCameraFov();
      this.sound.playScopeToggle(true);
      this.emitHud();
    } else {
      if (this.zoomIndex === 0) return;
      this.zoomIndex = 0;
      this.applyCameraFov();
      this.sound.playScopeToggle(false);
      this.emitHud();
    }
  }

  private startReload(): void {
    const weapon = this.getWeapon();
    if (this.isReloading || this.ammo >= weapon.magSize) return;
    this.isReloading = true;
    this.reloadTimer = weapon.reloadSeconds;
    if (this.zoomIndex > 0) {
      this.zoomIndex = 0;
      this.applyCameraFov();
    }
    this.sound.playReload();
    this.emitHud();
  }

  private tryFire(): void {
    if (this.fireCooldown > 0 || this.isReloading) return;
    if (this.ammo <= 0) {
      this.startReload();
      return;
    }

    const weapon = this.getWeapon();
    const isZoomed = this.zoomIndex > 0;
    const effectiveRps = isZoomed ? weapon.adsFireRate : weapon.fireRate;
    this.fireCooldown = 1 / effectiveRps;
    this.timeSinceLastShot = 0;
    this.ammo--;

    if (this.phase === 'active' || this.phase === 'holding') {
      this.roundShotsFired++;
      if (this.enemyVisibleYet && this.firstShotAtMs === null) {
        this.firstShotAtMs = performance.now();
      }
    }

    this.sound.playGunshot(weapon.id);
    this.fovPunchDeg = Math.min(2.2, this.fovPunchDeg + weapon.fovPunchDeg);
    this.applyCameraFov();

    // Compute exact Valorant shot direction:
    // Shot 0 uses pure first-shot accuracy; subsequent shots before full reset follow the
    // weapon's dual-curve bullet recoil (rising above crosshair on hipfire, tracking crosshair in ADS!)
    const baseSpread = isZoomed ? weapon.adsSpreadDeg : weapon.hipSpreadDeg;
    const totalSpreadDeg = baseSpread + this.bloomDeg;
    const sigmaRad = THREE.MathUtils.degToRad(totalSpreadDeg * 0.55);

    const spreadX = gaussianRand() * sigmaRad;
    const spreadY = gaussianRand() * sigmaRad;

    // Extra bullet offset above/beside the camera's current visual crosshair
    const extraBulletPitch = Math.max(0, this.bulletRecoilPitch - this.cameraRecoilPitch);
    const extraBulletYaw = this.bulletRecoilYaw - this.cameraRecoilYaw;

    this.camera.updateMatrixWorld(true);
    const shotDir = new THREE.Vector3(
      Math.tan(spreadX - extraBulletYaw),
      Math.tan(spreadY + extraBulletPitch),
      -1
    ).normalize();
    shotDir.applyQuaternion(this.camera.quaternion);

    const origin = this.camera.position.clone();
    this.raycaster.set(origin, shotDir);
    this.raycaster.far = 120;

    const occluders = this.builtAngle ? this.builtAngle.occluders : [];
    const wallHits = this.raycaster.intersectObjects(occluders, false);
    const closestWallDist = wallHits.length > 0 ? wallHits[0].distance : Infinity;

    let hitPoint = origin.clone().addScaledVector(shotDir, 60);
    let hitEnemy = false;

    if (this.phase === 'active' || this.phase === 'holding') {
      this.enemyOrb.root.updateMatrixWorld(true);
      const enemyHits = this.raycaster.intersectObjects(this.enemyOrb.hitboxMeshes, false);

      if (enemyHits.length > 0 && enemyHits[0].distance < closestWallDist) {
        const chosen = enemyHits[0];
        hitEnemy = true;
        hitPoint = chosen.point.clone();
        const zone = (chosen.object.userData.hitZone as HitZone) ?? 'head';
        const dist = origin.distanceTo(hitPoint);
        const damage = getWeaponDamage(weapon, dist, zone);

        this.registerEnemyHit(zone, damage, hitPoint);
      }
    }

    if (!hitEnemy && wallHits.length > 0) {
      hitPoint = wallHits[0].point.clone();
      const normal = wallHits[0].face
        ? wallHits[0].face.normal.clone().transformDirection(wallHits[0].object.matrixWorld)
        : shotDir.clone().negate();
      this.effects.spawnWallImpact(hitPoint, normal);
    }

    const tracerOrigin = new THREE.Vector3(0.08, -0.07, -0.35)
      .applyQuaternion(this.camera.quaternion)
      .add(origin);
    this.effects.spawnTracer(tracerOrigin, hitPoint);

    // Advance Valorant dual-curve recoil AFTER firing this shot
    if (this.recoilShotsCount === 0) {
      // Randomize initial T-spray horizontal sweep side per spray (just like Valorant!)
      this.sprayPhaseSign = Math.random() < 0.5 ? 1 : -1;
    }
    this.recoilShotsCount++;

    const adsRecoilScale = isZoomed ? 0.85 : 1.0;
    const curve = weapon.verticalBulletCurveDeg;
    const nextIdx = Math.min(this.recoilShotsCount, curve.length - 1);
    const targetBulletPitchDeg =
      this.recoilShotsCount < curve.length
        ? curve[nextIdx]
        : weapon.maxBulletPitchDeg + Math.sin(this.recoilShotsCount * 0.7) * 0.25;

    this.bulletRecoilPitch = THREE.MathUtils.degToRad(targetBulletPitchDeg * adsRecoilScale);

    // Horizontal T-pattern sweep after vertical climb shots
    if (this.recoilShotsCount >= weapon.horizontalStartShot) {
      const over = this.recoilShotsCount - weapon.horizontalStartShot;
      // Smooth back-and-forth T-spray (Left -> Right -> Left) like the 10m Vandal Range video
      const sway =
        weapon.id === 'vandal'
          ? Math.sin(over * 0.62 + 0.55) * this.sprayPhaseSign
          : (Math.random() * 2 - 1);
      const yawDeg = sway * weapon.sprayYawAmplitudeDeg * adsRecoilScale;
      this.bulletRecoilYaw = THREE.MathUtils.degToRad(yawDeg);
    } else {
      const microYaw = (Math.random() - 0.5) * 0.22;
      this.bulletRecoilYaw = THREE.MathUtils.degToRad(microYaw);
    }

    // Camera follows ~54% of bullet climb on hipfire, 100% on ADS (Valorant crosshair-follows-recoil!)
    const camRatio = isZoomed && !weapon.isSniperScope ? 1.0 : weapon.hipCameraPitchRatio;
    this.cameraRecoilPitch = this.bulletRecoilPitch * camRatio;
    this.cameraRecoilYaw = this.bulletRecoilYaw * (isZoomed && !weapon.isSniperScope ? 1.0 : 0.45);
    this.cameraPunchPitch = Math.min(
      THREE.MathUtils.degToRad(3.2),
      this.cameraPunchPitch + THREE.MathUtils.degToRad(weapon.cameraPunchPitchDeg)
    );

    this.bloomDeg = Math.min(weapon.maxBloomDeg, this.bloomDeg + weapon.bloomPerShotDeg * adsRecoilScale);
    this.applyCameraRotation();

    // Operator auto-unscopes on bolt cycle
    if (weapon.isSniperScope && this.zoomIndex > 0) {
      this.zoomIndex = 0;
      this.applyCameraFov();
    }

    if (this.ammo === 0 && this.phase !== 'round_end') {
      this.startReload();
    }

    this.emitHud();
  }

  private registerEnemyHit(zone: HitZone, damage: number, hitPoint: THREE.Vector3): void {
    const isHeadshot = zone === 'head';
    this.roundHits++;
    if (isHeadshot) this.roundHeadshots++;

    this.roundTotalDamage += damage;
    this.enemyHp = Math.max(0, this.enemyHp - damage);

    const killed = this.enemyHp <= 0;
    this.effects.spawnHitSparks(hitPoint, isHeadshot);
    this.sound.playHit(isHeadshot, killed);
    this.callbacks.onHitFeedback({ zone, damage, killed });

    if (killed) {
      const now = performance.now();
      const visStart = this.enemyVisibleYet ? this.visibleAtMs : now;
      const ttkMs = Math.max(1, Math.round(now - visStart));
      const firstShotMs =
        this.firstShotAtMs !== null
          ? Math.max(1, Math.round(this.firstShotAtMs - visStart))
          : ttkMs;

      this.sound.playKill();
      this.enemyOrb.triggerDeath();

      const roundResult: RoundResult = {
        roundIndex: this.roundIndex,
        angleId: this.currentAngle.id,
        angleName: this.currentAngle.name,
        mapName: this.currentAngle.mapName,
        rangeCategory: this.currentAngle.rangeCategory,
        distanceMeters: this.currentAngle.distanceMeters,
        swingType: this.movement.state.swingType,
        weaponId: this.config.weaponId,
        ttkMs,
        firstShotMs,
        shotsFired: this.roundShotsFired,
        hits: this.roundHits,
        headshots: this.roundHeadshots,
        bodyShots: 0,
        legShots: 0,
        killedByHeadshot: isHeadshot,
        totalDamage: this.roundTotalDamage,
        flashType: this.flashLaunched ? this.roundPlannedFlashType : null,
        flashBlinded: this.roundFlashBlinded,
      };

      this.results.push(roundResult);
      this.lastResult = roundResult;
      this.phase = 'round_end';
      this.roundEndTimer = 1.1;
      this.mouseDownLeft = false;
      this.emitHud();
    } else {
      this.enemyOrb.triggerHitFlinch();
    }
  }

  private checkEnemyVisibility(): void {
    if (this.enemyVisibleYet || !this.builtAngle) return;

    const origin = this.camera.position;
    const probes = this.enemyOrb.getVisibilityProbePoints(this.movement.state.crouch);

    for (const point of probes) {
      const toProbe = point.clone().sub(origin);
      const dist = toProbe.length();
      toProbe.divideScalar(dist);

      this.raycaster.set(origin, toProbe);
      this.raycaster.far = dist - 0.04;
      const hits = this.raycaster.intersectObjects(this.builtAngle.occluders, false);
      if (hits.length === 0) {
        this.enemyVisibleYet = true;
        this.visibleAtMs = performance.now();
        return;
      }
    }
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.0001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private step(dt: number): void {
    if (this.phase === 'menu' || this.phase === 'summary') {
      this.menuOrbitTime += dt;
      if (this.builtAngle) {
        const swayYaw = Math.sin(this.menuOrbitTime * 0.25) * 0.055;
        const swayPitch = Math.cos(this.menuOrbitTime * 0.18) * 0.012;
        this.camera.rotation.y = this.baseYaw + swayYaw;
        this.camera.rotation.x = this.basePitch + swayPitch;
      }
      this.effects.update(dt);
      return;
    }

    if (this.phase === 'paused') {
      return;
    }

    const weapon = this.getWeapon();
    this.timeSinceLastShot += dt;

    // Smooth FOV punch decay
    if (this.fovPunchDeg > 0.005) {
      this.fovPunchDeg = Math.max(0, this.fovPunchDeg - this.fovPunchDeg * Math.min(1, dt * 24));
      if (this.fovPunchDeg < 0.01) this.fovPunchDeg = 0;
      this.applyCameraFov();
    }

    // Reload timer
    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammo = weapon.magSize;
        this.emitHud();
      }
    }

    // Fire cooldown & automatic weapon spray
    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }
    // Hold-to-ADS: auto re-scope once Operator bolt cycle or reload finishes while RMB is held
    if (
      this.mouseDownRight &&
      this.zoomIndex === 0 &&
      !this.isReloading &&
      (!weapon.isSniperScope || this.fireCooldown <= 0) &&
      weapon.zoomLevels.length > 0
    ) {
      this.setZoom(true);
    }
    if (this.mouseDownLeft && weapon.automatic && this.fireCooldown <= 0 && !this.isReloading) {
      if (this.phase === 'holding' || this.phase === 'active') {
        this.tryFire();
      }
    }

    // Fast visual camera punch snap-back (keeps Sheriff/Op crisp like the Range videos!)
    if (this.cameraPunchPitch > 0.0002) {
      this.cameraPunchPitch = Math.max(
        0,
        this.cameraPunchPitch - this.cameraPunchPitch * Math.min(1, dt * 16)
      );
      if (this.cameraPunchPitch < 0.0004) this.cameraPunchPitch = 0;
      this.applyCameraRotation();
    }

    // Authentic Valorant recoil recovery: resets smoothly after recoveryDelaySec
    if (
      this.timeSinceLastShot >= weapon.recoveryDelaySec &&
      (this.bulletRecoilPitch > 0 || this.cameraRecoilPitch > 0 || this.bloomDeg > 0)
    ) {
      const rate = 1 / Math.max(0.14, weapon.recoverySeconds);
      const decay = Math.min(1, dt * rate * 5.0);
      this.bulletRecoilPitch = Math.max(0, this.bulletRecoilPitch - this.bulletRecoilPitch * decay);
      this.bulletRecoilYaw = this.bulletRecoilYaw * Math.max(0, 1 - decay * 1.15);
      this.cameraRecoilPitch = Math.max(0, this.cameraRecoilPitch - this.cameraRecoilPitch * decay);
      this.cameraRecoilYaw = this.cameraRecoilYaw * Math.max(0, 1 - decay * 1.15);
      this.bloomDeg = Math.max(0, this.bloomDeg - weapon.maxBloomDeg * dt * rate * 1.8);

      if (this.bulletRecoilPitch < 0.0006 && this.bloomDeg < 0.02) {
        this.bulletRecoilPitch = 0;
        this.bulletRecoilYaw = 0;
        this.cameraRecoilPitch = 0;
        this.cameraRecoilYaw = 0;
        this.bloomDeg = 0;
        this.recoilShotsCount = 0;
      }
      this.applyCameraRotation();
    }

    // Update active flash & blind screen check
    if (this.builtAngle) {
      const pop = this.flash.update(dt, this.camera, this.builtAngle.occluders);
      if (pop) {
        this.roundFlashBlinded = pop.blinded;
        this.sound.playFlashPop(pop.blinded);
        this.callbacks.onFlashPop(pop);
      }
    }

    // Phase updates
    if (this.phase === 'holding') {
      this.holdTimer += dt;

      if (
        this.roundPlannedFlashType &&
        !this.flashLaunched &&
        this.builtAngle &&
        this.holdTimer >= this.flashLaunchAtSec
      ) {
        this.flashLaunched = true;
        this.flash.launch(this.currentAngle, this.builtAngle, this.roundPlannedFlashType);
        this.sound.playFlashTelegraph(this.roundPlannedFlashType);
      }

      if (this.holdTimer >= this.holdDelaySeconds) {
        this.phase = 'active';
        this.movement.startSwing();
        this.emitHud();
      }
    } else if (this.phase === 'active') {
      this.movement.update(dt);
      if (this.builtAngle) {
        const pos = this.builtAngle.getEnemyWorldPos(this.movement.state.offset);
        this.enemyOrb.updatePose(
          dt,
          pos,
          this.movement.state.velocity,
          this.movement.state.strideDistance,
          this.movement.state.crouch
        );
      }
      this.checkEnemyVisibility();
    } else if (this.phase === 'round_end') {
      if (this.builtAngle) {
        const pos = this.builtAngle.getEnemyWorldPos(this.movement.state.offset);
        this.enemyOrb.updatePose(dt, pos, 0, 0, 0);
      }
      this.roundEndTimer -= dt;
      if (this.roundEndTimer <= 0) {
        if (this.roundIndex + 1 < this.roundQueue.length) {
          this.startRound(this.roundIndex + 1);
        } else {
          this.finishSession();
        }
      }
    }

    this.effects.update(dt);

    // 60fps smooth blind overlay + dynamic firing-error crosshair spread
    const firingErrorPx = this.settings.crosshair.firingError
      ? Math.min(22, this.bloomDeg * 7.5)
      : 0;
    this.callbacks.onFrameVisuals({
      blindOpacity: this.flash.blindOpacity,
      dodgeGlintOpacity: this.flash.dodgeGlintOpacity,
      firingErrorPx,
    });

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.045) {
      this.hudEmitAccum = 0;
      if (this.enemyVisibleYet || this.isReloading) {
        this.emitHud();
      }
    }
  }

  private finishSession(): void {
    this.phase = 'summary';
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.zoomIndex = 0;
    this.fovPunchDeg = 0;
    this.flash.reset();
    this.applyCameraFov();
    this.exitPointerLock();
    this.callbacks.onFrameVisuals({ blindOpacity: 0, dodgeGlintOpacity: 0, firingErrorPx: 0 });
    const summary = computeSessionSummary(this.config, this.results);
    this.callbacks.onSessionComplete(summary);
    this.emitHud();
  }

  private emitHud(): void {
    const weapon = this.getWeapon();
    const liveTtkMs =
      this.phase === 'active' && this.enemyVisibleYet
        ? Math.max(0, Math.round(performance.now() - this.visibleAtMs))
        : null;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      roundNumber: this.roundIndex + 1,
      totalRounds: this.config.rounds,
      angle: this.currentAngle,
      weapon,
      ammo: this.ammo,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading
        ? 1 - Math.max(0, this.reloadTimer) / weapon.reloadSeconds
        : 0,
      zoomLevel: this.getCurrentZoom(),
      isSniperScoped: this.isSniperScoped(),
      enemyHp: this.enemyHp,
      enemyMaxHp: this.settings.enemyHp,
      currentSwingType: this.movement.state.swingType,
      liveTtkMs,
      lastResult: this.lastResult,
      isPointerLocked: this.isPointerLocked,
    });
  }
}
