import * as THREE from 'three';
import { ANGLES, AngleDefinition, BuiltAngleScene, buildAngleScene } from '../data/angles';
import { getWeaponDamage, WEAPONS } from '../data/weapons';
import { EnemyAgentModel } from '../scene/enemyModel';
import { WeaponViewmodel } from '../scene/viewmodel';
import {
  AngleFilter,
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
import { EnemyMovementController, pickSwingType } from './movement';
import { computeSessionSummary } from './scoring';

/**
 * Exact Valorant vertical FOV corresponding to 103 deg horizontal FOV on 16:9:
 * 2 * atan(tan(103/2 deg) * 9/16) = 70.5328 deg
 */
const VALORANT_VFOV_DEG = 70.5328;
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

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onHitFeedback: (ev: HitFeedbackEvent) => void;
  onSessionComplete: (summary: SessionSummary) => void;
  onPauseChange: (paused: boolean) => void;
}

export class PeekerGameEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;

  private enemyModel: EnemyAgentModel;
  private viewmodel: WeaponViewmodel;
  private effects: EffectsManager;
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

  // Enemy HP & hit counters for current round
  private enemyHp = 150;
  private roundShotsFired = 0;
  private roundHits = 0;
  private roundHeadshots = 0;
  private roundBodyShots = 0;
  private roundLegShots = 0;
  private roundTotalDamage = 0;

  // FPS camera orientation (radians)
  private baseYaw = 0;
  private basePitch = 0;
  private recoilPitch = 0;
  private recoilYaw = 0;
  private recoilShotsCount = 0;
  private bloomDeg = 0;

  // Weapon state
  private ammo = 25;
  private fireCooldown = 0;
  private isReloading = false;
  private reloadTimer = 0;
  private zoomIndex = 0; // 0 = hip, 1..N = weapon.zoomLevels[zoomIndex - 1]
  private mouseDownLeft = false;
  private isPointerLocked = false;

  // Menu idle orbit time
  private menuOrbitTime = 0;

  // Raycaster reused per frame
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

    this.camera = new THREE.PerspectiveCamera(
      VALORANT_VFOV_DEG,
      window.innerWidth / window.innerHeight,
      0.05,
      160
    );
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

    this.enemyModel = new EnemyAgentModel(settings.enemyHighlight);
    this.scene.add(this.enemyModel.root);

    this.viewmodel = new WeaponViewmodel();
    this.camera.add(this.viewmodel.root);
    this.viewmodel.setWeapon(config.weaponId);

    this.effects = new EffectsManager();
    this.scene.add(this.effects.group);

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

  public updateSettings(next: UserSettings): void {
    this.settings = next;
    this.sound.setVolume(next.masterVolume);
    this.enemyModel.setHighlightColor(next.enemyHighlight);
  }

  public updateConfigPreview(next: SessionConfig): void {
    const angleChanged = next.angleFilter !== this.config.angleFilter;
    const weaponChanged = next.weaponId !== this.config.weaponId;
    this.config = next;
    if (weaponChanged) {
      this.viewmodel.setWeapon(next.weaponId);
    }
    if (angleChanged && this.phase === 'menu') {
      this.loadPreviewAngle(this.pickPreviewAngle(next.angleFilter));
    }
  }

  public startSession(config: SessionConfig): void {
    this.config = config;
    this.sound.unlock();
    this.viewmodel.setWeapon(config.weaponId);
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
    this.zoomIndex = 0;
    this.applyCameraFov();
    this.phase = 'menu';
    this.exitPointerLock();
    this.callbacks.onPauseChange(false);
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
      // Ignore pointer lock rejection in restricted contexts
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
    this.currentAngle = angle;
    this.builtAngle = buildAngleScene(angle);
    this.scene.add(this.builtAngle.group);

    // Update sky, fog, lighting
    const { theme } = angle;
    this.scene.background = new THREE.Color(theme.skyColor);
    this.scene.fog = new THREE.Fog(theme.fogColor, theme.fogNear, theme.fogFar);
    this.sunLight.color.setHex(theme.sunColor);
    this.sunLight.intensity = theme.sunIntensity;
    this.ambientLight.color.setHex(theme.ambientColor);
    this.ambientLight.intensity = theme.ambientIntensity;

    // Position player camera at fixed hold spot
    this.camera.position.copy(this.builtAngle.playerEyePos);

    // Point camera cleanly toward the angle corner at enemy head height
    const dir = this.builtAngle.initialLookTarget
      .clone()
      .sub(this.builtAngle.playerEyePos)
      .normalize();
    this.baseYaw = Math.atan2(-dir.x, -dir.z);
    this.basePitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilShotsCount = 0;
    this.bloomDeg = 0;
    this.applyCameraRotation();
  }

  private loadPreviewAngle(angle: AngleDefinition): void {
    this.loadAngleIntoScene(angle);
    this.enemyModel.reset();
    // Place enemy visibly holding the open lane during menu preview so the world looks alive
    if (this.builtAngle) {
      const pos = this.builtAngle.getEnemyWorldPos(1.05);
      this.enemyModel.updatePose(0.016, pos, this.builtAngle.playerEyePos, 0, 0, 0);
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
    this.applyCameraFov();

    this.enemyHp = this.settings.enemyHp;
    this.roundShotsFired = 0;
    this.roundHits = 0;
    this.roundHeadshots = 0;
    this.roundBodyShots = 0;
    this.roundLegShots = 0;
    this.roundTotalDamage = 0;

    this.enemyVisibleYet = false;
    this.visibleAtMs = 0;
    this.firstShotAtMs = null;

    const swingType = pickSwingType(this.config.swingPool);
    this.movement.reset(swingType, angle.maxWideDistance);
    this.enemyModel.reset();

    if (this.builtAngle) {
      const startPos = this.builtAngle.getEnemyWorldPos(this.movement.state.offset);
      this.enemyModel.updatePose(0.016, startPos, this.builtAngle.playerEyePos, 0, 0, 0);
    }

    // Randomized hold duration (1.1s to 3.4s) so the player genuinely reacts to the peek!
    this.holdDelaySeconds = 1.1 + Math.random() * 2.3;
    this.holdTimer = 0;
    this.phase = 'holding';
    this.emitHud();
  }

  private applyCameraRotation(): void {
    const totalPitch = THREE.MathUtils.clamp(
      this.basePitch + this.recoilPitch,
      -Math.PI * 0.47,
      Math.PI * 0.47
    );
    this.camera.rotation.y = this.baseYaw + this.recoilYaw;
    this.camera.rotation.x = totalPitch;
    this.camera.rotation.z = 0;
  }

  private applyCameraFov(): void {
    const zoom = this.getCurrentZoom();
    const baseHalfRad = THREE.MathUtils.degToRad(VALORANT_VFOV_DEG * 0.5);
    const zoomedVfovRad = 2 * Math.atan(Math.tan(baseHalfRad) / zoom);
    this.camera.fov = THREE.MathUtils.radToDeg(zoomedVfovRad);
    this.camera.updateProjectionMatrix();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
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

    // Exact Valorant yaw/pitch conversion with focal-length scoped scaling
    const zoom = this.getCurrentZoom();
    let sensScale = 1.0;
    if (zoom > 1.001) {
      const baseTan = Math.tan(THREE.MathUtils.degToRad(VALORANT_VFOV_DEG * 0.5));
      const curTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
      sensScale = (curTan / baseTan) * this.settings.scopedSensitivityMultiplier;
    }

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
      this.toggleZoom();
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseDownLeft = false;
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

  private toggleZoom(): void {
    const weapon = this.getWeapon();
    if (weapon.zoomLevels.length === 0 || this.isReloading) return;
    this.zoomIndex = (this.zoomIndex + 1) % (weapon.zoomLevels.length + 1);
    this.applyCameraFov();
    this.sound.playScopeToggle(this.zoomIndex > 0);
    this.emitHud();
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
    const effectiveRps = weapon.fireRate * (isZoomed ? weapon.adsFireRateMultiplier : 1.0);
    this.fireCooldown = 1 / effectiveRps;
    this.ammo--;

    if (this.phase === 'active' || this.phase === 'holding') {
      this.roundShotsFired++;
      if (this.enemyVisibleYet && this.firstShotAtMs === null) {
        this.firstShotAtMs = performance.now();
      }
    }

    // Play audio & trigger 3D viewmodel kick
    this.sound.playGunshot(weapon.id);
    const kickScale = weapon.id === 'operator' ? 1.8 : weapon.id === 'sheriff' ? 1.45 : weapon.id === 'phantom' ? 0.85 : 1.0;
    this.viewmodel.triggerShot(kickScale, weapon.id === 'phantom');

    // Compute shot ray direction with authentic spread + dynamic bloom
    const baseSpread = isZoomed ? weapon.adsSpreadDeg : weapon.hipSpreadDeg;
    const totalSpreadDeg = baseSpread + this.bloomDeg;
    const spreadRad = THREE.MathUtils.degToRad(totalSpreadDeg);

    // Random point inside spread cone (uniform disk in angle space)
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * spreadRad;
    const spreadX = Math.cos(angle) * radius;
    const spreadY = Math.sin(angle) * radius;

    this.camera.updateMatrixWorld(true);
    const shotDir = new THREE.Vector3(Math.tan(spreadX), Math.tan(spreadY), -1).normalize();
    shotDir.applyQuaternion(this.camera.quaternion);

    const origin = this.camera.position.clone();
    this.raycaster.set(origin, shotDir);
    this.raycaster.far = 120;

    // Resolve impact against wall occluders AND enemy hitboxes
    const occluders = this.builtAngle ? this.builtAngle.occluders : [];
    const wallHits = this.raycaster.intersectObjects(occluders, false);
    const closestWallDist = wallHits.length > 0 ? wallHits[0].distance : Infinity;

    let hitPoint = origin.clone().addScaledVector(shotDir, 60);
    let hitEnemy = false;

    if (this.phase === 'active' || this.phase === 'holding') {
      this.enemyModel.root.updateMatrixWorld(true);
      const enemyHits = this.raycaster.intersectObjects(this.enemyModel.hitboxMeshes, false);

      if (enemyHits.length > 0) {
        // Choose closest unoccluded hitbox; slight priority to head if within 0.05m of torso graze
        const validHits = enemyHits.filter((h) => h.distance < closestWallDist);
        if (validHits.length > 0) {
          let chosen = validHits[0];
          const headCandidate = validHits.find((h) => h.object.userData.hitZone === 'head');
          if (headCandidate && headCandidate.distance <= chosen.distance + 0.08) {
            chosen = headCandidate;
          }

          hitEnemy = true;
          hitPoint = chosen.point.clone();
          const zone = (chosen.object.userData.hitZone as HitZone) ?? 'body';
          const dist = origin.distanceTo(hitPoint);
          const damage = getWeaponDamage(weapon, dist, zone);

          this.registerEnemyHit(zone, damage, hitPoint);
        }
      }
    }

    if (!hitEnemy && wallHits.length > 0) {
      hitPoint = wallHits[0].point.clone();
      const normal = wallHits[0].face
        ? wallHits[0].face.normal.clone().transformDirection(wallHits[0].object.matrixWorld)
        : shotDir.clone().negate();
      this.effects.spawnWallImpact(hitPoint, normal);
    }

    // Spawn golden tracer (Phantom is suppressed — no visible tracer, just like Valorant!)
    if (weapon.id !== 'phantom') {
      const muzzleWorld = this.isSniperScoped()
        ? origin.clone().add(new THREE.Vector3(0, -0.06, 0))
        : this.viewmodel.getMuzzleWorldPosition();
      this.effects.spawnTracer(muzzleWorld, hitPoint);
    }

    // Apply recoil & bloom AFTER computing this shot's ray (first shot is pure first-shot accuracy!)
    this.recoilShotsCount++;
    const pitchKickRad = THREE.MathUtils.degToRad(weapon.recoilPitchDeg * (isZoomed ? 0.82 : 1.0));
    const maxPitchRad = THREE.MathUtils.degToRad(weapon.maxRecoilPitchDeg);
    this.recoilPitch = Math.min(maxPitchRad, this.recoilPitch + pitchKickRad);

    if (this.recoilShotsCount > weapon.verticalShots) {
      const yawAmp = THREE.MathUtils.degToRad(weapon.recoilYawDeg);
      const swayDir = Math.sin(this.recoilShotsCount * 0.95) >= 0 ? 1 : -1;
      this.recoilYaw = THREE.MathUtils.clamp(
        this.recoilYaw + swayDir * yawAmp * (0.4 + Math.random() * 0.6),
        -THREE.MathUtils.degToRad(2.8),
        THREE.MathUtils.degToRad(2.8)
      );
    }

    this.bloomDeg = Math.min(weapon.maxBloomDeg, this.bloomDeg + weapon.bloomPerShotDeg);
    this.applyCameraRotation();

    // Operator unscopes on bolt cycle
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
    if (zone === 'head') this.roundHeadshots++;
    else if (zone === 'body') this.roundBodyShots++;
    else this.roundLegShots++;

    this.roundTotalDamage += damage;
    this.enemyHp = Math.max(0, this.enemyHp - damage);

    const killed = this.enemyHp <= 0;
    this.effects.spawnHitSparks(hitPoint, isHeadshot);
    this.sound.playHit(isHeadshot);

    this.callbacks.onHitFeedback({ zone, damage, killed });

    if (killed) {
      const now = performance.now();
      const visStart = this.enemyVisibleYet ? this.visibleAtMs : now;
      const ttkMs = Math.max(1, Math.round(now - visStart));
      const firstShotMs =
        this.firstShotAtMs !== null
          ? Math.max(1, Math.round(this.firstShotAtMs - visStart))
          : ttkMs;

      this.sound.playKill(isHeadshot);
      this.enemyModel.triggerDeath(this.currentAngle.peekDir);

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
        bodyShots: this.roundBodyShots,
        legShots: this.roundLegShots,
        killedByHeadshot: isHeadshot,
        totalDamage: this.roundTotalDamage,
      };

      this.results.push(roundResult);
      this.lastResult = roundResult;
      this.phase = 'round_end';
      this.roundEndTimer = 1.15;
      this.mouseDownLeft = false;
      this.emitHud();
    } else {
      this.enemyModel.triggerHitFlinch();
    }
  }

  private checkEnemyVisibility(): void {
    if (this.enemyVisibleYet || !this.builtAngle) return;

    const origin = this.camera.position;
    const probes = this.enemyModel.getVisibilityProbePoints(this.movement.state.crouch);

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
    // Menu subtle living background pan
    if (this.phase === 'menu' || this.phase === 'summary') {
      this.menuOrbitTime += dt;
      if (this.builtAngle) {
        const swayYaw = Math.sin(this.menuOrbitTime * 0.25) * 0.055;
        const swayPitch = Math.cos(this.menuOrbitTime * 0.18) * 0.012;
        this.camera.rotation.y = this.baseYaw + swayYaw;
        this.camera.rotation.x = this.basePitch + swayPitch;
      }
      this.viewmodel.update(dt, false, false, false);
      this.effects.update(dt);
      return;
    }

    if (this.phase === 'paused') {
      return;
    }

    const weapon = this.getWeapon();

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
    if (this.mouseDownLeft && weapon.automatic && this.fireCooldown <= 0 && !this.isReloading) {
      if (this.phase === 'holding' || this.phase === 'active') {
        this.tryFire();
      }
    }

    // Smooth Valorant recoil & bloom recovery when not firing
    const recovering = !this.mouseDownLeft || !weapon.automatic || this.fireCooldown > 0.08;
    if (recovering) {
      const rate = 1 / Math.max(0.12, weapon.recoverySeconds);
      this.recoilPitch = Math.max(0, this.recoilPitch - this.recoilPitch * Math.min(1, dt * rate * 3.8));
      this.recoilYaw = this.recoilYaw * Math.max(0, 1 - dt * rate * 4.2);
      this.bloomDeg = Math.max(0, this.bloomDeg - weapon.maxBloomDeg * dt * rate * 1.45);
      if (this.recoilPitch < 0.0005 && this.bloomDeg < 0.02) {
        this.recoilPitch = 0;
        this.recoilYaw = 0;
        this.recoilShotsCount = 0;
      }
      this.applyCameraRotation();
    }

    // Phase updates
    if (this.phase === 'holding') {
      this.holdTimer += dt;
      if (this.holdTimer >= this.holdDelaySeconds) {
        this.phase = 'active';
        this.movement.startSwing();
        this.emitHud();
      }
    } else if (this.phase === 'active') {
      this.movement.update(dt);
      if (this.builtAngle) {
        const pos = this.builtAngle.getEnemyWorldPos(this.movement.state.offset);
        this.enemyModel.updatePose(
          dt,
          pos,
          this.builtAngle.playerEyePos,
          this.movement.state.velocity,
          this.movement.state.strideDistance,
          this.movement.state.crouch
        );
      }
      this.checkEnemyVisibility();
    } else if (this.phase === 'round_end') {
      if (this.builtAngle) {
        const pos = this.builtAngle.getEnemyWorldPos(this.movement.state.offset);
        this.enemyModel.updatePose(dt, pos, this.builtAngle.playerEyePos, 0, 0, 0);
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

    this.viewmodel.update(dt, this.zoomIndex > 0, this.isSniperScoped(), this.isReloading);
    this.effects.update(dt);

    // Emit HUD updates cleanly (~20Hz during active timer or reload)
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
    this.zoomIndex = 0;
    this.applyCameraFov();
    this.exitPointerLock();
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
