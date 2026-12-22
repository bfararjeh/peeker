import { RoundResult, SessionConfig, SessionSummary } from '../types';

export function computeSessionSummary(
  config: SessionConfig,
  results: RoundResult[]
): SessionSummary {
  if (results.length === 0) {
    return {
      config,
      results: [],
      avgTtkMs: 0,
      medianTtkMs: 0,
      bestTtkMs: 0,
      avgFirstShotMs: 0,
      headshotKillRate: 0,
      accuracy: 0,
      score: 0,
      grade: 'D',
      timestamp: Date.now(),
    };
  }

  const ttks = results.map((r) => r.ttkMs).sort((a, b) => a - b);
  const avgTtkMs = Math.round(ttks.reduce((acc, v) => acc + v, 0) / ttks.length);
  const mid = Math.floor(ttks.length / 2);
  const medianTtkMs =
    ttks.length % 2 === 0 ? Math.round((ttks[mid - 1] + ttks[mid]) / 2) : ttks[mid];
  const bestTtkMs = ttks[0];

  const avgFirstShotMs = Math.round(
    results.reduce((acc, r) => acc + r.firstShotMs, 0) / results.length
  );

  const hsKills = results.filter((r) => r.killedByHeadshot).length;
  const headshotKillRate = Math.round((hsKills / results.length) * 100);

  const totalShots = results.reduce((acc, r) => acc + r.shotsFired, 0);
  const totalHits = results.reduce((acc, r) => acc + r.hits, 0);
  const accuracy = totalShots > 0 ? Math.round((totalHits / totalShots) * 100) : 0;

  // Score formula: speed is king (base from TTK) + headshot & precision bonus
  // ~250ms avg TTK -> ~900+ base; ~450ms -> ~650; ~800ms -> ~350
  const speedPoints = Math.max(0, Math.round(1250 * Math.exp(-Math.max(0, avgTtkMs - 140) / 560)));
  const hsBonus = Math.round(headshotKillRate * 1.5);
  const accBonus = Math.round(accuracy * 0.8);
  const score = speedPoints + hsBonus + accBonus;

  let grade: SessionSummary['grade'] = 'D';
  if (avgTtkMs <= 340 && headshotKillRate >= 60) grade = 'S';
  else if (avgTtkMs <= 460) grade = 'A';
  else if (avgTtkMs <= 640) grade = 'B';
  else if (avgTtkMs <= 900) grade = 'C';

  // For Operator (body-kill weapon), don't gate S-rank on HS%
  if (config.weaponId === 'operator' && avgTtkMs <= 340) {
    grade = 'S';
  }

  return {
    config,
    results,
    avgTtkMs,
    medianTtkMs,
    bestTtkMs,
    avgFirstShotMs,
    headshotKillRate,
    accuracy,
    score,
    grade,
    timestamp: Date.now(),
  };
}

export function formatSwingLabel(swingType: RoundResult['swingType']): string {
  switch (swingType) {
    case 'wide':
      return 'Wide Swing';
    case 'short':
      return 'Short Peek';
    case 'jiggle-wide':
      return 'Jiggle → Wide';
    case 'jiggle-short':
      return 'Jiggle → Short';
  }
}
