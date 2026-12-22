import { ANGLES } from './data/angles';
import { PersonalBest, SessionConfig, UserSettings } from './types';

const SETTINGS_KEY = 'peeker_settings_v2';
const CONFIG_KEY = 'peeker_config_v2';
const BEST_KEY = 'peeker_best_v2';

export const DEFAULT_SETTINGS: UserSettings = {
  sensitivity: 0.35,
  scopedSensitivityMultiplier: 1.0,
  operatorZoom: 2.5,
  enemyHighlight: 'red',
  enemyHp: 150,
  masterVolume: 0.7,
  crosshair: {
    preset: 'classic',
    color: '#00f5d4',
    size: 5,
    thickness: 2,
    gap: 3,
    outline: true,
    firingError: true,
  },
};

export const DEFAULT_CONFIG: SessionConfig = {
  weaponId: 'vandal',
  rounds: 5,
  angleFilter: 'all',
  swingPool: 'wide-short',
  jiggleEnabled: false,
  flashMode: 'sometimes',
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, crosshair: { ...DEFAULT_SETTINGS.crosshair } };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      crosshair: {
        ...DEFAULT_SETTINGS.crosshair,
        ...(parsed.crosshair ?? {}),
      },
    };
  } catch {
    return { ...DEFAULT_SETTINGS, crosshair: { ...DEFAULT_SETTINGS.crosshair } };
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadSessionConfig(): SessionConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Omit<Partial<SessionConfig>, 'swingPool' | 'weaponId'> & {
      swingPool?: string;
      weaponId?: string;
    };
    if (parsed.swingPool === 'all-jiggle') {
      parsed.swingPool = 'wide-short';
      parsed.jiggleEnabled = true;
    }
    if (
      parsed.weaponId &&
      parsed.weaponId !== 'vandal' &&
      parsed.weaponId !== 'sheriff' &&
      parsed.weaponId !== 'operator'
    ) {
      parsed.weaponId = 'vandal';
    }
    const validRanges = new Set(['all', 'close', 'mid', 'far', 'elevated']);
    if (
      parsed.angleFilter &&
      !validRanges.has(parsed.angleFilter) &&
      !ANGLES.some((a) => a.id === parsed.angleFilter)
    ) {
      parsed.angleFilter = 'all';
    }
    return { ...DEFAULT_CONFIG, ...(parsed as Partial<SessionConfig>) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveSessionConfig(config: SessionConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function loadPersonalBest(): PersonalBest | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersonalBest;
  } catch {
    return null;
  }
}

export function updatePersonalBest(
  avgTtkMs: number,
  bestSingleTtkMs: number,
  score: number
): { current: PersonalBest; isNewBestAvg: boolean; isNewBestScore: boolean } {
  const prev = loadPersonalBest();
  const isNewBestAvg = !prev || avgTtkMs < prev.bestAvgTtkMs;
  const isNewBestScore = !prev || score > prev.bestScore;
  const current: PersonalBest = {
    bestAvgTtkMs: prev ? Math.min(prev.bestAvgTtkMs, avgTtkMs) : avgTtkMs,
    bestSingleTtkMs: prev ? Math.min(prev.bestSingleTtkMs, bestSingleTtkMs) : bestSingleTtkMs,
    bestScore: prev ? Math.max(prev.bestScore, score) : score,
    sessionsPlayed: (prev?.sessionsPlayed ?? 0) + 1,
  };
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
  return { current, isNewBestAvg, isNewBestScore };
}
