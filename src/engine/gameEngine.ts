import * as THREE from 'three';
import {
  buildMapScene,
  BuiltMapScene,
  BuiltPeekSlot,
  MapDefinition,
  MAPS,
} from '../data/maps';
import { getWeaponDamage, WEAPONS } from '../data/weapons';
import { EnemyOrbModel } from '../scene/enemyModel';
import {
  EnemyCountMode,
  FlashType,
  HitZone,
  MapFilter,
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

const VALORANT_HFOV_DEG = 103.0;
const VALORANT_DEG_PER_COUNT = 0.07;
const HINT_WALL_RED = new THREE.Color(0xe63946);
const INITIAL_WALL_FADE_DELAY_SEC = 0.5;
const WALL_FADE_DURATION_SEC = 0.62;
const WALL_STAGGER_INTERVAL_SEC = 0.52;
const SAME_WALL_REFLASH_GAP_SEC = 0.66;
const MIN_ENEMY_SEPARATION_M = 0.46;

export type GamePhase = 'menu' | 'holding' | 'active' | 'round_end' | 'paused' | 'summary';

export interface HudSnapshot {
  phase: GamePhase;
  roundNumber: number;
  totalRounds: number;
  map: MapDefinition;
  enemiesRemaining: number;
  enemiesTotal: number;
  weapon: WeaponSpec;
  ammo: number;
  isReloading: boolean;
  reloadProgress: number;
  zoomLevel: number;
  isSniperScoped: boolean;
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

interface WallFadeEvent {
  builtSlot: BuiltPeekSlot;
  startSec: number;
  durationSec: number;
}

interface ActiveEnemy {
  model: EnemyOrbModel;
  movement: EnemyMovementController;
  builtSlot: BuiltPeekSlot;
  hp: number;
  swingDelaySec: number;
  started: boolean;
  dead: boolean;
}

function gaussianRand(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return Math.max(-2.2, Math.min(2.2, z));
}

function resolveEnemyCount(mode: EnemyCountMode): number {
  if (mode === '1') return 1;
  if (mode === '2') return 2;
  if (mode === '3') return 3;
  const r = Math.random();
  return r < 0.34 ? 1 : r < 0.72 ? 2 : 3;
}

export class PeekerGameEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;

  private enemiesGroup = new THREE.Group();
  private activeEnemies: ActiveEnemy[] = [];
  private wallFadeEvents: WallFadeEvent[] = [];

  private effects: EffectsManager;
  private flash: FlashController;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;

  private settings: UserSettings;
  private config: SessionConfig;
  private phase: GamePhase = 'menu';
  private phaseBeforePause: GamePhase = 'holding';

  // Map & Round state
  private currentMap: MapDefinition = MAPS[1];
  private builtMap: BuiltMapScene | null = null;
  private roundQueue: MapDefinition[] = [];
  private roundIndex = 0;
  private results: RoundResult[] = [];
  private lastResult: RoundResult | null = null;

  // Timing inside a round (total round clear time: first orb visible -> final kill)
  private holdDelaySeconds = 2.0;
  private holdTimer = 0;
  private activeElapsedSec = 0;
  private roundEndTimer = 0;
  private anyEnemyVisibleYet = false;
  private visibleAtMs = 0;
  private firstShotAtMs: number | null = null;

  // Flash scheduling
  private roundPlannedFlashType: FlashType | null = null;
  private roundFlashSlot: BuiltPeekSlot | null = null;
  private flashLaunchAtSec = 0;
  private flashLaunched = false;
  private roundFlashBlinded = false;

  // Round counters
  private roundPrimarySwingType: SwingType = 'wide';
  private roundShotsFired = 0;
  private roundHits = 0;
  private roundHeadshots = 0;
  private roundKillsCount = 0;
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
    this.camera = new THREE.PerspectiveCamera(this.computeBaseVfovDeg(aspect), aspect, 0.15, 180);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.78);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xdbe9f8, 0x5d564e, 0.45);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.3);
    this.sunLight.position.set(18, 32, 14);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.sound = new SoundEngine();
    this.sound.setVolume(settings.masterVolume);

    this.scene.add(this.enemiesGroup);

    this.effects = new EffectsManager();
    this.scene.add(this.effects.group);

    this.flash = new FlashController();
    this.scene.add(this.flash.group);

    this.loadPreviewMap(this.pickPreviewMap(config.mapFilter));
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
    for (const enemy of this.activeEnemies) {
      enemy.model.setHighlightColor(next.enemyHighlight);
    }
  }

  public updateConfigPreview(next: SessionConfig): void {
    const mapChanged = next.mapFilter !== this.config.mapFilter;
    this.config = next;
    if (mapChanged && this.phase === 'menu') {
      this.loadPreviewMap(this.pickPreviewMap(next.mapFilter));
    }
  }

  public startSession(config: SessionConfig): void {
    this.config = config;
    this.sound.unlock();
    this.results = [];
    this.lastResult = null;
    this.roundIndex = 0;
    this.roundQueue = this.buildRoundQueue(config.rounds, config.mapFilter);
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
    this.resetWallColors();
    this.applyCameraFov();
    this.phase = 'menu';
    this.exitPointerLock();
    this.callbacks.onPauseChange(false);
    this.callbacks.onFrameVisuals({ blindOpacity: 0, dodgeGlintOpacity: 0, firingErrorPx: 0 });
    this.loadPreviewMap(this.pickPreviewMap(this.config.mapFilter));
    this.emitHud();
  }

  public requestPointerLock(): void {
    try {
      if (document.pointerLockElement !== this.canvas) {
        const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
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

  private pickPreviewMap(filter: MapFilter): MapDefinition {
    const matching = this.filterMaps(filter);
    if (filter === 'all') return MAPS.find((m) => m.id === 'courtyard') ?? MAPS[0];
    return matching[0] ?? MAPS[0];
  }

  private filterMaps(filter: MapFilter): MapDefinition[] {
    if (filter === 'all') return MAPS;
    if (filter === 'close' || filter === 'mid' || filter === 'far' || filter === 'elevated') {
      return MAPS.filter((m) => m.rangeCategory === filter);
    }
    const exact = MAPS.find((m) => m.id === filter);
    return exact ? [exact] : MAPS;
  }

  private buildRoundQueue(rounds: number, filter: MapFilter): MapDefinition[] {
    const pool = this.filterMaps(filter);
    const queue: MapDefinition[] = [];
    let lastId = '';

    for (let i = 0; i < rounds; i++) {
      let candidates = pool;
      if (pool.length > 1) {
        candidates = pool.filter((m) => m.id !== lastId);
      }
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      queue.push(chosen);
      lastId = chosen.id;
    }
    return queue;
  }

  private clearActiveEnemies(): void {
    for (const e of this.activeEnemies) {
      this.enemiesGroup.remove(e.model.root);
    }
    this.activeEnemies = [];
  }

  private resetWallColors(): void {
    this.wallFadeEvents = [];
    if (!this.builtMap) return;
    for (const s of this.builtMap.slots) {
      s.wallMat.color.copy(s.baseWallColor);
    }
  }

  /**
   * Schedules staggered red-to-grey wall fades on stage load to indicate incoming enemies.
   * Re-flashes red after a brief clear gap when another enemy swings the exact same wall.
   * Returns the exact elapsed time when ALL wall fades have completely returned to grey.
   */
  private scheduleWallFadeHints(chosenSlots: BuiltPeekSlot[]): number {
    this.resetWallColors();
    if (!this.config.showAngleHint || chosenSlots.length === 0) {
      return 0;
    }

    let cursorSec = INITIAL_WALL_FADE_DELAY_SEC;
    const lastEndBySlot = new Map<string, number>();

    for (let i = 0; i < chosenSlots.length; i++) {
      const s = chosenSlots[i];
      if (i > 0) {
        const prevSlotEnd = lastEndBySlot.get(s.slot.id);
        if (prevSlotEnd !== undefined) {
          cursorSec = Math.max(cursorSec + WALL_STAGGER_INTERVAL_SEC, prevSlotEnd + 0.08);
        } else {
          cursorSec += WALL_STAGGER_INTERVAL_SEC;
        }
      }

      this.wallFadeEvents.push({
        builtSlot: s,
        startSec: cursorSec,
        durationSec: WALL_FADE_DURATION_SEC,
      });
      lastEndBySlot.set(s.slot.id, cursorSec + SAME_WALL_REFLASH_GAP_SEC);
    }

    // Walls stay neutral grey during the initial 0.5s orienting delay, then flash red on schedule
    this.updateWallFadeColors(0);

    const last = this.wallFadeEvents[this.wallFadeEvents.length - 1];
    return last.startSec + last.durationSec;
  }

  private updateWallFadeColors(elapsedSec: number): void {
    if (!this.builtMap || this.wallFadeEvents.length === 0) return;

    const maxRedBySlot = new Map<BuiltPeekSlot, number>();
    for (const s of this.builtMap.slots) {
      maxRedBySlot.set(s, 0);
    }

    for (const ev of this.wallFadeEvents) {
      const localT = elapsedSec - ev.startSec;
      if (localT >= 0 && localT <= ev.durationSec) {
        const progress = localT / ev.durationSec;
        const redAmount = Math.pow(1 - progress, 1.8);
        const prev = maxRedBySlot.get(ev.builtSlot) ?? 0;
        if (redAmount > prev) {
          maxRedBySlot.set(ev.builtSlot, redAmount);
        }
      }
    }

    for (const [slot, redAmount] of maxRedBySlot.entries()) {
      slot.wallMat.color.copy(slot.baseWallColor).lerp(HINT_WALL_RED, redAmount);
    }
  }

  private loadMapIntoScene(map: MapDefinition, lookTarget?: THREE.Vector3): void {
    if (this.builtMap) {
      this.scene.remove(this.builtMap.group);
    }
    this.effects.clear();
    this.flash.reset();
    this.resetWallColors();

    this.currentMap = map;
    this.builtMap = buildMapScene(map);
    this.scene.add(this.builtMap.group);

    const { theme } = map;
    this.scene.background = new THREE.Color(theme.skyColor);
    this.scene.fog = new THREE.Fog(theme.fogColor, theme.fogNear, theme.fogFar);
    this.sunLight.color.setHex(theme.sunColor);
    this.sunLight.intensity = theme.sunIntensity;
    this.ambientLight.color.setHex(theme.ambientColor);
    this.ambientLight.intensity = theme.ambientIntensity;

    this.camera.position.copy(this.builtMap.playerEyePos);

    const target = lookTarget ?? this.builtMap.centerLookTarget;
    const dir = target.clone().sub(this.builtMap.playerEyePos).normalize();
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

  private loadPreviewMap(map: MapDefinition): void {
    this.clearActiveEnemies();
    this.loadMapIntoScene(map);
    if (!this.builtMap) return;

    // Place a preview orb at each of the map's 3 peek lanes so the multi-angle layout reads immediately
    this.builtMap.slots.forEach((builtSlot, idx) => {
      const model = new EnemyOrbModel(this.settings.enemyHighlight, idx);
      const movement = new EnemyMovementController();
      this.enemiesGroup.add(model.root);
      const pos = builtSlot.getEnemyWorldPos(0.75);
      model.updatePose(0.016, pos, 0, 0, 0);
      this.activeEnemies.push({
        model,
        movement,
        builtSlot,
        hp: this.settings.enemyHp,
        swingDelaySec: 0,
        started: false,
        dead: false,
      });
    });
  }

  private startRound(index: number): void {
    const map = this.roundQueue[index] ?? MAPS[0];
    this.roundIndex = index;
    this.clearActiveEnemies();
    this.loadMapIntoScene(map);

    if (!this.builtMap) return;

    const weapon = this.getWeapon();
    this.ammo = weapon.magSize;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.zoomIndex = 0;
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.applyCameraFov();

    this.roundShotsFired = 0;
    this.roundHits = 0;
    this.roundHeadshots = 0;
    this.roundKillsCount = 0;
    this.roundTotalDamage = 0;

    this.anyEnemyVisibleYet = false;
    this.visibleAtMs = 0;
    this.firstShotAtMs = null;
    this.activeElapsedSec = 0;

    // Pick enemy count and assign peek slots (staggered / trade swings across same or different angles!)
    const enemyCount = resolveEnemyCount(this.config.enemyCountMode);
    const availableSlots = [...this.builtMap.slots];
    const chosenSlots: BuiltPeekSlot[] = [];

    for (let i = 0; i < enemyCount; i++) {
      if (i === 0) {
        const first = availableSlots[Math.floor(Math.random() * availableSlots.length)];
        chosenSlots.push(first);
      } else {
        // 35% chance to trade-swing the same corner, 65% chance to split from another angle!
        const tradeSame = Math.random() < 0.35;
        if (tradeSame) {
          chosenSlots.push(chosenSlots[0]);
        } else {
          const unused = availableSlots.filter((s) => !chosenSlots.includes(s));
          const pool = unused.length > 0 ? unused : availableSlots;
          chosenSlots.push(pool[Math.floor(Math.random() * pool.length)]);
        }
      }
    }

    // Build each staggered enemy (tracking reserved offsets per slot so same-wall enemies never stop on top of each other)
    let cumulativeDelay = 0;
    const reservedBySlot = new Map<string, number[]>();

    chosenSlots.forEach((builtSlot, idx) => {
      if (idx > 0) {
        cumulativeDelay += 0.34 + Math.random() * 0.82;
      }

      const swingType = pickSwingType(this.config.swingPool, this.config.jiggleEnabled);
      if (idx === 0) this.roundPrimarySwingType = swingType;

      const model = new EnemyOrbModel(this.settings.enemyHighlight, idx);
      const movement = new EnemyMovementController(() => {
        if (this.phase === 'active') {
          this.sound.playFootstep(builtSlot.slot.distanceMeters);
        }
      });
      const slotReserved = reservedBySlot.get(builtSlot.slot.id) ?? [];
      movement.reset(swingType, builtSlot.slot.maxWideDistance, slotReserved);
      slotReserved.push(movement.getPrimaryTargetOffset());
      reservedBySlot.set(builtSlot.slot.id, slotReserved);

      model.reset();
      model.updatePose(0.016, builtSlot.getEnemyWorldPos(movement.state.offset), 0, 0, 0);
      this.enemiesGroup.add(model.root);

      this.activeEnemies.push({
        model,
        movement,
        builtSlot,
        hp: this.settings.enemyHp,
        swingDelaySec: cumulativeDelay,
        started: false,
        dead: false,
      });
    });

    // Angle Hint: stagger red-to-grey wall fades on stage load (reflashes same wall for multiple enemies)
    // Enemies & flashes ONLY start after ALL wall fades finish returning to grey
    const allFadesDoneSec = this.scheduleWallFadeHints(chosenSlots);

    const uniqueSlots = Array.from(new Set(chosenSlots));
    if (this.config.showAngleHint && uniqueSlots.length === 1) {
      const dir = uniqueSlots[0].lookTarget.clone().sub(this.builtMap.playerEyePos).normalize();
      this.baseYaw = Math.atan2(-dir.x, -dir.z);
      this.basePitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
      this.applyCameraRotation();
    }

    // Flash scheduling (strictly AFTER all red wall fades complete)
    this.flashLaunched = false;
    this.roundFlashBlinded = false;
    const primarySlot = chosenSlots[0];
    const minWaitAfterFades = allFadesDoneSec > 0 ? allFadesDoneSec + 0.25 : 0.75;

    if (this.flash.shouldTriggerFlash(this.config.flashMode)) {
      this.roundPlannedFlashType = this.flash.pickFlashType(primarySlot);
      this.roundFlashSlot = primarySlot;
      this.flashLaunchAtSec = minWaitAfterFades + Math.random() * 0.85;
      this.holdDelaySeconds = this.flashLaunchAtSec + FLASH_POP_SECONDS + 0.08 + Math.random() * 0.16;
    } else {
      this.roundPlannedFlashType = null;
      this.roundFlashSlot = null;
      this.flashLaunchAtSec = 999;
      this.holdDelaySeconds = minWaitAfterFades + 0.3 + Math.random() * 1.45;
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
      if (this.anyEnemyVisibleYet && this.firstShotAtMs === null) {
        this.firstShotAtMs = performance.now();
      }
    }

    this.sound.playGunshot(weapon.id);
    this.fovPunchDeg = Math.min(2.2, this.fovPunchDeg + weapon.fovPunchDeg);
    this.applyCameraFov();

    const baseSpread = isZoomed ? weapon.adsSpreadDeg : weapon.hipSpreadDeg;
    const totalSpreadDeg = baseSpread + this.bloomDeg;
    const sigmaRad = THREE.MathUtils.degToRad(totalSpreadDeg * 0.55);

    const spreadX = gaussianRand() * sigmaRad;
    const spreadY = gaussianRand() * sigmaRad;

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
    this.raycaster.far = 140;

    const occluders = this.builtMap ? this.builtMap.occluders : [];
    const wallHits = this.raycaster.intersectObjects(occluders, false);
    const closestWallDist = wallHits.length > 0 ? wallHits[0].distance : Infinity;

    let hitPoint = origin.clone().addScaledVector(shotDir, 60);
    let hitEnemy = false;

    if (this.phase === 'active' || this.phase === 'holding') {
      const livingHitboxes: THREE.Object3D[] = [];
      for (const e of this.activeEnemies) {
        if (!e.dead) {
          e.model.root.updateMatrixWorld(true);
          livingHitboxes.push(e.model.hitboxMesh);
        }
      }

      if (livingHitboxes.length > 0) {
        const enemyHits = this.raycaster.intersectObjects(livingHitboxes, false);
        if (enemyHits.length > 0 && enemyHits[0].distance < closestWallDist) {
          const chosen = enemyHits[0];
          const enemyIdx = chosen.object.userData.enemyIndex as number;
          const targetEnemy = this.activeEnemies[enemyIdx];
          if (targetEnemy && !targetEnemy.dead) {
            hitEnemy = true;
            hitPoint = chosen.point.clone();
            const zone = (chosen.object.userData.hitZone as HitZone) ?? 'head';
            const dist = origin.distanceTo(hitPoint);
            const damage = getWeaponDamage(weapon, dist, zone);
            this.registerEnemyHit(targetEnemy, zone, damage, hitPoint);
          }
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

    const tracerOrigin = new THREE.Vector3(0.08, -0.07, -0.35)
      .applyQuaternion(this.camera.quaternion)
      .add(origin);
    this.effects.spawnTracer(tracerOrigin, hitPoint);

    // Advance Valorant dual-curve recoil
    if (this.recoilShotsCount === 0) {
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

    if (this.recoilShotsCount >= weapon.horizontalStartShot) {
      const over = this.recoilShotsCount - weapon.horizontalStartShot;
      const sway =
        weapon.id === 'vandal'
          ? Math.sin(over * 0.62 + 0.55) * this.sprayPhaseSign
          : Math.random() * 2 - 1;
      const yawDeg = sway * weapon.sprayYawAmplitudeDeg * adsRecoilScale;
      this.bulletRecoilYaw = THREE.MathUtils.degToRad(yawDeg);
    } else {
      this.bulletRecoilYaw = THREE.MathUtils.degToRad((Math.random() - 0.5) * 0.22);
    }

    const camRatio = isZoomed && !weapon.isSniperScope ? 1.0 : weapon.hipCameraPitchRatio;
    this.cameraRecoilPitch = this.bulletRecoilPitch * camRatio;
    this.cameraRecoilYaw = this.bulletRecoilYaw * (isZoomed && !weapon.isSniperScope ? 1.0 : 0.45);
    this.cameraPunchPitch = Math.min(
      THREE.MathUtils.degToRad(3.2),
      this.cameraPunchPitch + THREE.MathUtils.degToRad(weapon.cameraPunchPitchDeg)
    );

    this.bloomDeg = Math.min(weapon.maxBloomDeg, this.bloomDeg + weapon.bloomPerShotDeg * adsRecoilScale);
    this.applyCameraRotation();

    if (weapon.isSniperScope && this.zoomIndex > 0) {
      this.zoomIndex = 0;
      this.applyCameraFov();
    }

    if (this.ammo === 0 && this.phase !== 'round_end') {
      this.startReload();
    }

    this.emitHud();
  }

  private registerEnemyHit(
    enemy: ActiveEnemy,
    zone: HitZone,
    damage: number,
    hitPoint: THREE.Vector3
  ): void {
    const isHeadshot = zone === 'head';
    this.roundHits++;
    if (isHeadshot) this.roundHeadshots++;

    this.roundTotalDamage += damage;
    enemy.hp = Math.max(0, enemy.hp - damage);

    const killed = enemy.hp <= 0;
    this.effects.spawnHitSparks(hitPoint, isHeadshot);
    this.sound.playHit(isHeadshot, killed);
    this.callbacks.onHitFeedback({ zone, damage, killed });

    if (killed) {
      enemy.dead = true;
      enemy.model.triggerDeath();
      this.roundKillsCount++;
      this.sound.playKill(this.roundKillsCount);

      const remaining = this.activeEnemies.filter((e) => !e.dead).length;
      if (remaining === 0) {
        const now = performance.now();
        const visStart = this.anyEnemyVisibleYet ? this.visibleAtMs : now;
        const ttkMs = Math.max(1, Math.round(now - visStart));
        const firstShotMs =
          this.firstShotAtMs !== null
            ? Math.max(1, Math.round(this.firstShotAtMs - visStart))
            : ttkMs;

        const uniqueLabels = Array.from(
          new Set(this.activeEnemies.map((e) => e.builtSlot.slot.label))
        );
        const avgDist = Math.round(
          this.activeEnemies.reduce((sum, e) => sum + e.builtSlot.slot.distanceMeters, 0) /
            this.activeEnemies.length
        );

        const roundResult: RoundResult = {
          roundIndex: this.roundIndex,
          mapId: this.currentMap.id,
          mapName: this.currentMap.name,
          angleLabels: uniqueLabels,
          rangeCategory: this.currentMap.rangeCategory,
          distanceMeters: avgDist,
          enemyCount: this.activeEnemies.length,
          swingType: this.roundPrimarySwingType,
          weaponId: this.config.weaponId,
          ttkMs,
          firstShotMs,
          shotsFired: this.roundShotsFired,
          hits: this.roundHits,
          headshots: this.roundHeadshots,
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
        this.emitHud();
      }
    } else {
      enemy.model.triggerHitFlinch();
    }
  }

  private checkAnyEnemyVisibility(): void {
    if (this.anyEnemyVisibleYet || !this.builtMap) return;

    const origin = this.camera.position;
    for (const enemy of this.activeEnemies) {
      if (enemy.dead || !enemy.started) continue;
      const probes = enemy.model.getVisibilityProbePoints(enemy.movement.state.crouch);

      for (const point of probes) {
        const toProbe = point.clone().sub(origin);
        const dist = toProbe.length();
        toProbe.divideScalar(dist);

        this.raycaster.set(origin, toProbe);
        this.raycaster.far = dist - 0.04;
        const hits = this.raycaster.intersectObjects(this.builtMap.occluders, false);
        if (hits.length === 0) {
          this.anyEnemyVisibleYet = true;
          this.visibleAtMs = performance.now();
          return;
        }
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
      if (this.builtMap) {
        const swayYaw = Math.sin(this.menuOrbitTime * 0.25) * 0.06;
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

    if (this.fovPunchDeg > 0.005) {
      this.fovPunchDeg = Math.max(0, this.fovPunchDeg - this.fovPunchDeg * Math.min(1, dt * 24));
      if (this.fovPunchDeg < 0.01) this.fovPunchDeg = 0;
      this.applyCameraFov();
    }

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammo = weapon.magSize;
        this.emitHud();
      }
    }

    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }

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

    if (this.cameraPunchPitch > 0.0002) {
      this.cameraPunchPitch = Math.max(
        0,
        this.cameraPunchPitch - this.cameraPunchPitch * Math.min(1, dt * 16)
      );
      if (this.cameraPunchPitch < 0.0004) this.cameraPunchPitch = 0;
      this.applyCameraRotation();
    }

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

    if (this.builtMap) {
      const pop = this.flash.update(dt, this.camera, this.builtMap.occluders);
      if (pop) {
        this.roundFlashBlinded = pop.blinded;
        this.sound.playFlashPop(pop.blinded);
        this.callbacks.onFlashPop(pop);
      }
    }

    if (this.phase === 'holding') {
      this.holdTimer += dt;
      this.updateWallFadeColors(this.holdTimer);

      if (
        this.roundPlannedFlashType &&
        this.roundFlashSlot &&
        this.builtMap &&
        !this.flashLaunched &&
        this.holdTimer >= this.flashLaunchAtSec
      ) {
        this.flashLaunched = true;
        this.roundPlannedFlashType = this.flash.launch(
          this.roundFlashSlot,
          this.roundPlannedFlashType,
          this.builtMap.playerEyePos,
          this.builtMap.occluders
        );
        this.sound.playFlashTelegraph(this.roundPlannedFlashType);
      }

      if (this.holdTimer >= this.holdDelaySeconds) {
        this.phase = 'active';
        this.activeElapsedSec = 0;
        this.resetWallColors();
        this.emitHud();
      }
    } else if (this.phase === 'active') {
      this.activeElapsedSec += dt;

      for (const enemy of this.activeEnemies) {
        if (!enemy.started && this.activeElapsedSec >= enemy.swingDelaySec) {
          enemy.started = true;
          enemy.movement.startSwing();
        }
        if (enemy.started && !enemy.dead) {
          enemy.movement.update(dt);
        }
      }

      // Prevent living enemies sharing the same peek wall from colliding or overlapping
      this.resolveEnemyCollisions();

      for (const enemy of this.activeEnemies) {
        const pos = enemy.builtSlot.getEnemyWorldPos(enemy.movement.state.offset);
        enemy.model.updatePose(
          dt,
          pos,
          enemy.movement.state.velocity,
          enemy.movement.state.strideDistance,
          enemy.movement.state.crouch
        );
      }

      this.checkAnyEnemyVisibility();
    } else if (this.phase === 'round_end') {
      for (const enemy of this.activeEnemies) {
        const pos = enemy.builtSlot.getEnemyWorldPos(enemy.movement.state.offset);
        enemy.model.updatePose(dt, pos, 0, 0, 0);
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
      if (this.anyEnemyVisibleYet || this.isReloading) {
        this.emitHud();
      }
    }
  }

  /**
   * Enforces minimum horizontal separation between living enemies sharing the same peek wall
   * so orbs never clip through or overlap each other.
   */
  private resolveEnemyCollisions(): void {
    const living = this.activeEnemies.filter((e) => !e.dead && e.started);
    for (let i = 0; i < living.length; i++) {
      for (let j = i + 1; j < living.length; j++) {
        const a = living[i];
        const b = living[j];
        if (a.builtSlot.slot.id !== b.builtSlot.slot.id) continue;

        const diff = b.movement.state.offset - a.movement.state.offset;
        const absDiff = Math.abs(diff);
        if (absDiff < MIN_ENEMY_SEPARATION_M) {
          const pushDir = diff >= 0 ? 1 : -1;
          const overlap = MIN_ENEMY_SEPARATION_M - absDiff;
          const maxOff = b.builtSlot.slot.maxWideDistance;
          const nextB = Math.min(maxOff, b.movement.state.offset + pushDir * overlap);
          const actualMoved = Math.abs(nextB - b.movement.state.offset);
          b.movement.state.offset = nextB;
          if (actualMoved < overlap) {
            a.movement.state.offset -= pushDir * (overlap - actualMoved);
          }
          if (Math.sign(b.movement.state.velocity) === -pushDir) {
            b.movement.state.velocity = 0;
          }
          if (Math.sign(a.movement.state.velocity) === pushDir) {
            a.movement.state.velocity = 0;
          }
        }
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
    this.resetWallColors();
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
      this.phase === 'active' && this.anyEnemyVisibleYet
        ? Math.max(0, Math.round(performance.now() - this.visibleAtMs))
        : null;

    const enemiesTotal = this.activeEnemies.length;
    const enemiesRemaining = this.activeEnemies.filter((e) => !e.dead).length;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      roundNumber: this.roundIndex + 1,
      totalRounds: this.config.rounds,
      map: this.currentMap,
      enemiesRemaining,
      enemiesTotal,
      weapon,
      ammo: this.ammo,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading
        ? 1 - Math.max(0, this.reloadTimer) / weapon.reloadSeconds
        : 0,
      zoomLevel: this.getCurrentZoom(),
      isSniperScoped: this.isSniperScoped(),
      liveTtkMs,
      lastResult: this.lastResult,
      isPointerLocked: this.isPointerLocked,
    });
  }
}
