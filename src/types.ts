export type WeaponId = 'vandal' | 'sheriff' | 'operator';

export type AngleRangeCategory = 'close' | 'mid' | 'far' | 'elevated';

export type AngleFilter = 'all' | AngleRangeCategory | string;

export type SwingPool = 'wide-short' | 'wide' | 'short';

export type SwingType = 'wide' | 'short' | 'jiggle-wide' | 'jiggle-short';

export type FlashMode = 'off' | 'sometimes' | 'always';

export type FlashType = 'around' | 'over' | 'through';

export type EnemyHighlightColor = 'red' | 'purple' | 'yellow';

export type CrosshairPreset = 'classic' | 'dot' | 'plus';

export interface CrosshairSettings {
  preset: CrosshairPreset;
  color: string;
  size: number;
  thickness: number;
  gap: number;
  outline: boolean;
  firingError: boolean;
}

export interface UserSettings {
  sensitivity: number; // Exact Valorant sensitivity (0.07 deg/count * sens)
  scopedSensitivityMultiplier: number; // Focal-length scaled multiplier
  operatorZoom: 2.5 | 5.0; // Single hold-to-scope Operator zoom level
  enemyHighlight: EnemyHighlightColor;
  enemyHp: number; // Default 150 (Full Shields)
  masterVolume: number; // 0..1
  crosshair: CrosshairSettings;
}

export interface SessionConfig {
  weaponId: WeaponId;
  rounds: number;
  angleFilter: AngleFilter;
  swingPool: SwingPool;
  jiggleEnabled: boolean;
  flashMode: FlashMode;
}

export interface DamageFalloffBand {
  maxMeters: number; // Infinity for final band
  head: number;
  body: number;
  leg: number;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: 'Rifle' | 'Sidearm' | 'Sniper';
  magSize: number;
  fireRate: number; // Rounds per second
  adsFireRate: number; // Exact ADS rounds per second (e.g. Vandal 8.775)
  automatic: boolean;
  reloadSeconds: number;
  /** First-bullet spread std-dev in degrees (center-weighted Gaussian) */
  hipSpreadDeg: number;
  adsSpreadDeg: number;
  /** Zoom multipliers cycled by right-click. Empty for no zoom. */
  zoomLevels: number[];
  isSniperScope: boolean;
  /** Per-shot cumulative vertical bullet recoil curve in degrees (index = shotIndex 0..N) */
  verticalBulletCurveDeg: number[];
  /** Plateau vertical bullet recoil (degrees) once past verticalBulletCurveDeg */
  maxBulletPitchDeg: number;
  /** Fraction of bullet recoil shown as camera kick on hipfire (ADS tracks ~100%) */
  hipCameraPitchRatio: number;
  /** Instant visual punch added to camera pitch on each shot (degrees) */
  cameraPunchPitchDeg: number;
  /** Horizontal T-spray sway amplitude after vertical climb phase (degrees) */
  sprayYawAmplitudeDeg: number;
  /** Shot index where horizontal T-spray begins */
  horizontalStartShot: number;
  /** Delay before recoil starts recovering after last shot (seconds) */
  recoveryDelaySec: number;
  /** Time in seconds for full recoil & spread recovery */
  recoverySeconds: number;
  /** Dynamic bloom added per shot (degrees) */
  bloomPerShotDeg: number;
  maxBloomDeg: number;
  /** Brief FOV punch on shot (degrees) */
  fovPunchDeg: number;
  damageBands: DamageFalloffBand[];
  summary: string;
}

export type HitZone = 'head' | 'body' | 'leg';

export interface RoundResult {
  roundIndex: number;
  angleId: string;
  angleName: string;
  mapName: string;
  rangeCategory: AngleRangeCategory;
  distanceMeters: number;
  swingType: SwingType;
  weaponId: WeaponId;
  ttkMs: number;
  firstShotMs: number;
  shotsFired: number;
  hits: number;
  headshots: number;
  bodyShots: number;
  legShots: number;
  killedByHeadshot: boolean;
  totalDamage: number;
  flashType: FlashType | null;
  flashBlinded: boolean;
}

export interface SessionSummary {
  config: SessionConfig;
  results: RoundResult[];
  avgTtkMs: number;
  medianTtkMs: number;
  bestTtkMs: number;
  avgFirstShotMs: number;
  oneTapRate: number; // 0..100
  accuracy: number; // 0..100
  flashesTotal: number;
  flashesDodged: number;
  score: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  timestamp: number;
}

export interface PersonalBest {
  bestAvgTtkMs: number;
  bestSingleTtkMs: number;
  bestScore: number;
  sessionsPlayed: number;
}
