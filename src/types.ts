export type WeaponId = 'vandal' | 'sheriff' | 'operator';

export type MapRangeCategory = 'close' | 'mid' | 'far' | 'elevated';

export type MapFilter = 'all' | MapRangeCategory | string;

export type SwingPool = 'wide-short' | 'wide' | 'short';

export type SwingType = 'wide' | 'short' | 'jiggle-wide' | 'jiggle-short';

export type EnemyCountMode = '1' | '2' | '3' | '1-3';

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
  sensitivity: number;
  scopedSensitivityMultiplier: number;
  operatorZoom: 2.5 | 5.0;
  enemyHighlight: EnemyHighlightColor;
  enemyHp: number;
  masterVolume: number;
  crosshair: CrosshairSettings;
}

export interface SessionConfig {
  weaponId: WeaponId;
  rounds: number;
  mapFilter: MapFilter;
  swingPool: SwingPool;
  jiggleEnabled: boolean;
  enemyCountMode: EnemyCountMode;
  showAngleHint: boolean;
  flashMode: FlashMode;
}

export interface DamageFalloffBand {
  maxMeters: number;
  head: number;
  body: number;
  leg: number;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: 'Rifle' | 'Sidearm' | 'Sniper';
  magSize: number;
  fireRate: number;
  adsFireRate: number;
  automatic: boolean;
  reloadSeconds: number;
  hipSpreadDeg: number;
  adsSpreadDeg: number;
  zoomLevels: number[];
  isSniperScope: boolean;
  verticalBulletCurveDeg: number[];
  maxBulletPitchDeg: number;
  hipCameraPitchRatio: number;
  cameraPunchPitchDeg: number;
  sprayYawAmplitudeDeg: number;
  horizontalStartShot: number;
  recoveryDelaySec: number;
  recoverySeconds: number;
  bloomPerShotDeg: number;
  maxBloomDeg: number;
  fovPunchDeg: number;
  damageBands: DamageFalloffBand[];
  summary: string;
}

export type HitZone = 'head' | 'body' | 'leg';

export interface RoundResult {
  roundIndex: number;
  mapId: string;
  mapName: string;
  angleLabels: string[];
  rangeCategory: MapRangeCategory;
  distanceMeters: number;
  enemyCount: number;
  swingType: SwingType;
  weaponId: WeaponId;
  /** Total round clear time: first orb visible -> final kill (ms) */
  ttkMs: number;
  firstShotMs: number;
  shotsFired: number;
  hits: number;
  headshots: number;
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
  oneTapRate: number;
  accuracy: number;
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
