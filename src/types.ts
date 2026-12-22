export type WeaponId = 'vandal' | 'phantom' | 'sheriff' | 'operator' | 'guardian';

export type AngleRangeCategory = 'close' | 'mid' | 'far' | 'elevated';

export type AngleFilter = 'all' | AngleRangeCategory | string;

export type SwingPool = 'wide-short' | 'wide' | 'short' | 'all-jiggle';

export type SwingType = 'wide' | 'short' | 'jiggle-wide' | 'jiggle-short';

export type EnemyHighlightColor = 'red' | 'purple' | 'yellow';

export type CrosshairPreset = 'classic' | 'dot' | 'plus';

export interface CrosshairSettings {
  preset: CrosshairPreset;
  color: string;
  size: number;
  thickness: number;
  gap: number;
  outline: boolean;
}

export interface UserSettings {
  sensitivity: number; // Exact Valorant sensitivity (0.07 deg/count * sens)
  scopedSensitivityMultiplier: number; // Focal-length scaled multiplier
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
  adsFireRateMultiplier: number;
  automatic: boolean;
  reloadSeconds: number;
  /** First-bullet spread in degrees */
  hipSpreadDeg: number;
  adsSpreadDeg: number;
  /** Zoom multipliers cycled by right-click. Empty for no zoom. */
  zoomLevels: number[];
  isSniperScope: boolean;
  /** Vertical recoil pitch kick per shot (degrees) */
  recoilPitchDeg: number;
  /** Max accumulated recoil pitch (degrees) */
  maxRecoilPitchDeg: number;
  /** Horizontal recoil yaw amplitude after initial vertical climb (degrees) */
  recoilYawDeg: number;
  /** Number of initial shots that climb mostly vertically */
  verticalShots: number;
  /** Time in seconds for full recoil & spread recovery */
  recoverySeconds: number;
  /** Dynamic bloom added per shot (degrees) */
  bloomPerShotDeg: number;
  maxBloomDeg: number;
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
}

export interface SessionSummary {
  config: SessionConfig;
  results: RoundResult[];
  avgTtkMs: number;
  medianTtkMs: number;
  bestTtkMs: number;
  avgFirstShotMs: number;
  headshotKillRate: number; // 0..100
  accuracy: number; // 0..100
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
