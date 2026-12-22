import { WeaponId, WeaponSpec } from '../types';

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  vandal: {
    id: 'vandal',
    name: 'Vandal',
    category: 'Rifle',
    magSize: 25,
    fireRate: 9.75,
    adsFireRateMultiplier: 0.9,
    automatic: true,
    reloadSeconds: 2.5,
    hipSpreadDeg: 0.14,
    adsSpreadDeg: 0.08,
    zoomLevels: [1.25],
    isSniperScope: false,
    recoilPitchDeg: 0.72,
    bulletClimbRatio: 0.55,
    maxRecoilPitchDeg: 5.4,
    recoilYawDeg: 0.48,
    verticalShots: 3,
    recoveryDelaySec: 0.115,
    recoverySeconds: 0.34,
    bloomPerShotDeg: 0.24,
    maxBloomDeg: 1.9,
    fovPunchDeg: 0.48,
    damageBands: [{ maxMeters: Infinity, head: 160, body: 40, leg: 34 }],
    summary: '160 HS · any range',
  },
  sheriff: {
    id: 'sheriff',
    name: 'Sheriff',
    category: 'Sidearm',
    magSize: 6,
    fireRate: 4.0,
    adsFireRateMultiplier: 1.0,
    automatic: false,
    reloadSeconds: 2.25,
    hipSpreadDeg: 0.13,
    adsSpreadDeg: 0.13,
    zoomLevels: [],
    isSniperScope: false,
    recoilPitchDeg: 1.65,
    bulletClimbRatio: 0.25,
    maxRecoilPitchDeg: 4.8,
    recoilYawDeg: 0.22,
    verticalShots: 2,
    recoveryDelaySec: 0.095,
    recoverySeconds: 0.38,
    bloomPerShotDeg: 0.72,
    maxBloomDeg: 2.6,
    fovPunchDeg: 0.78,
    damageBands: [
      { maxMeters: 30, head: 159, body: 55, leg: 46 },
      { maxMeters: Infinity, head: 145, body: 50, leg: 42 },
    ],
    summary: '159 / 145 HS · semi-auto',
  },
  operator: {
    id: 'operator',
    name: 'Operator',
    category: 'Sniper',
    magSize: 5,
    fireRate: 0.6,
    adsFireRateMultiplier: 1.0,
    automatic: false,
    reloadSeconds: 3.7,
    hipSpreadDeg: 4.5,
    adsSpreadDeg: 0.0,
    zoomLevels: [2.5, 5.0],
    isSniperScope: true,
    recoilPitchDeg: 2.6,
    bulletClimbRatio: 0.0,
    maxRecoilPitchDeg: 3.2,
    recoilYawDeg: 0.08,
    verticalShots: 1,
    recoveryDelaySec: 0.14,
    recoverySeconds: 0.52,
    bloomPerShotDeg: 1.8,
    maxBloomDeg: 4.5,
    fovPunchDeg: 1.35,
    damageBands: [{ maxMeters: Infinity, head: 255, body: 150, leg: 120 }],
    summary: '255 HS · 2.5x / 5.0x scope',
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
