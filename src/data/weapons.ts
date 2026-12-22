import { WeaponId, WeaponSpec } from '../types';

/**
 * Weapon specs calibrated directly from official Valorant stat cards and
 * 10m Practice Range firing videos:
 *
 * - Vandal: 9.75 rps primary / 8.775 rps ADS (1.25x), 25 mag, 160 HS all ranges.
 *   Shots 1-7 climb cleanly vertically (0 -> 5.5°), shots 8-25 plateau ~5.8° and
 *   sway horizontally in Valorant's T-pattern (±2.6°). Camera tracks ~54% on hipfire
 *   (bullets rise over crosshair) and 100% on ADS. Full reset in 0.375s.
 *
 * - Sheriff: 4.0 rps semi-auto, 6 mag, 159 HS (0-30m) / 145 HS (30-50m).
 *   Shot 1 is laser-accurate; spamming faster than 0.42s jumps bullets steeply up
 *   (+3.0° on shot 2, 4.5-5.3° on shots 3-6) with heavy bloom while camera snaps
 *   sharply back onto aim.
 *
 * - Operator: 0.6 rps (1.667s bolt), 5 mag, 2.5x / 5.0x dual-zoom, 255 HS / 150 Body.
 *   Pinpoint 0.0° spread scoped, wide 4.8° hipfire scatter, auto-unscopes on shot.
 */
export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  vandal: {
    id: 'vandal',
    name: 'Vandal',
    category: 'Rifle',
    magSize: 25,
    fireRate: 9.75,
    adsFireRate: 8.775,
    automatic: true,
    reloadSeconds: 2.5,
    hipSpreadDeg: 0.11,
    adsSpreadDeg: 0.055,
    zoomLevels: [1.25],
    isSniperScope: false,
    verticalBulletCurveDeg: [0.0, 0.46, 1.35, 2.38, 3.55, 4.6, 5.45],
    maxBulletPitchDeg: 5.9,
    hipCameraPitchRatio: 0.54,
    cameraPunchPitchDeg: 0.28,
    sprayYawAmplitudeDeg: 2.65,
    horizontalStartShot: 7,
    recoveryDelaySec: 0.105,
    recoverySeconds: 0.375,
    bloomPerShotDeg: 0.22,
    maxBloomDeg: 1.75,
    fovPunchDeg: 0.42,
    damageBands: [{ maxMeters: Infinity, head: 160, body: 40, leg: 34 }],
    summary: '160 HS · 9.75 rps · 1.25x ADS',
  },
  sheriff: {
    id: 'sheriff',
    name: 'Sheriff',
    category: 'Sidearm',
    magSize: 6,
    fireRate: 4.0,
    adsFireRate: 4.0,
    automatic: false,
    reloadSeconds: 2.25,
    hipSpreadDeg: 0.11,
    adsSpreadDeg: 0.11,
    zoomLevels: [],
    isSniperScope: false,
    verticalBulletCurveDeg: [0.0, 3.05, 4.4, 5.05, 5.3, 5.4],
    maxBulletPitchDeg: 5.4,
    hipCameraPitchRatio: 0.42,
    cameraPunchPitchDeg: 1.15,
    sprayYawAmplitudeDeg: 1.45,
    horizontalStartShot: 2,
    recoveryDelaySec: 0.08,
    recoverySeconds: 0.42,
    bloomPerShotDeg: 0.85,
    maxBloomDeg: 2.8,
    fovPunchDeg: 0.72,
    damageBands: [
      { maxMeters: 30, head: 159, body: 55, leg: 46 },
      { maxMeters: Infinity, head: 145, body: 50, leg: 42 },
    ],
    summary: '159 / 145 HS · 4.0 rps',
  },
  operator: {
    id: 'operator',
    name: 'Operator',
    category: 'Sniper',
    magSize: 5,
    fireRate: 0.6,
    adsFireRate: 0.6,
    automatic: false,
    reloadSeconds: 3.7,
    hipSpreadDeg: 4.8,
    adsSpreadDeg: 0.0,
    zoomLevels: [2.5, 5.0],
    isSniperScope: true,
    verticalBulletCurveDeg: [0.0, 2.2],
    maxBulletPitchDeg: 2.2,
    hipCameraPitchRatio: 0.85,
    cameraPunchPitchDeg: 1.85,
    sprayYawAmplitudeDeg: 0.2,
    horizontalStartShot: 1,
    recoveryDelaySec: 0.12,
    recoverySeconds: 0.45,
    bloomPerShotDeg: 2.2,
    maxBloomDeg: 4.8,
    fovPunchDeg: 1.35,
    damageBands: [{ maxMeters: Infinity, head: 255, body: 150, leg: 120 }],
    summary: '255 HS · 0.6 rps · 2.5x / 5x',
  },
};

export const WEAPON_LIST: WeaponSpec[] = [WEAPONS.vandal, WEAPONS.sheriff, WEAPONS.operator];

export function getWeaponDamage(
  weapon: WeaponSpec,
  distanceMeters: number,
  zone: 'head' | 'body' | 'leg'
): number {
  for (const band of weapon.damageBands) {
    if (distanceMeters <= band.maxMeters) {
      return band[zone];
    }
  }
  const last = weapon.damageBands[weapon.damageBands.length - 1];
  return last[zone];
}
