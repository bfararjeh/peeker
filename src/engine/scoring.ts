import { FlashType, RoundResult, SessionConfig, SessionSummary } from '../types';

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
      oneTapRate: 0,
      accuracy: 0,
      flashesTotal: 0,
      flashesDodged: 0,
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

  // Clean 1-tap rate: rounds where shotsFired === enemyCount (every orb killed in 1 bullet!)
  const cleanRounds = results.filter((r) => r.shotsFired === r.enemyCount).length;
  const oneTapRate = Math.round((cleanRounds / results.length) * 100);

  const totalShots = results.reduce((acc, r) => acc + r.shotsFired, 0);
  const totalHits = results.reduce((acc, r) => acc + r.hits, 0);
  const accuracy = totalShots > 0 ? Math.round((totalHits / totalShots) * 100) : 0;

  const flashedRounds = results.filter((r) => r.flashType !== null);
  const flashesTotal = flashedRounds.length;
  const flashesDodged = flashedRounds.filter((r) => !r.flashBlinded).length;

  // Normalize speed grade fairly when multi-enemy rounds take longer to clear
  const avgEnemies = results.reduce((acc, r) => acc + r.enemyCount, 0) / results.length;
  const effectivePerEnemyMs = avgTtkMs / Math.max(1, 1 + (avgEnemies - 1) * 0.72);

  const speedPoints = Math.max(
    0,
    Math.round(1250 * Math.exp(-Math.max(0, effectivePerEnemyMs - 140) / 560))
  );
  const precisionBonus = Math.round(oneTapRate * 1.2 + accuracy * 0.9);
  const flashBonus = flashesTotal > 0 ? Math.round((flashesDodged / flashesTotal) * 100) : 0;
  const score = speedPoints + precisionBonus + flashBonus;

  let grade: SessionSummary['grade'] = 'D';
  if (effectivePerEnemyMs <= 340 && accuracy >= 50) grade = 'S';
  else if (effectivePerEnemyMs <= 470) grade = 'A';
  else if (effectivePerEnemyMs <= 660) grade = 'B';
  else if (effectivePerEnemyMs <= 950) grade = 'C';

  return {
    config,
    results,
    avgTtkMs,
    medianTtkMs,
    bestTtkMs,
    avgFirstShotMs,
    oneTapRate,
    accuracy,
    flashesTotal,
    flashesDodged,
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

export function formatFlashLabel(flashType: FlashType): string {
  switch (flashType) {
    case 'around':
      return 'Around Wall';
    case 'over':
      return 'Over Wall';
    case 'through':
      return 'Through Wall';
  }
}
