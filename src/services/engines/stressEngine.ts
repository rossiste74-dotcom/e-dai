import type { ActivityRecord, DailyVitalsRecord } from '../../types/domain';
import type {
  DailyStressSummary,
  StressAlertFlag,
  StressAnalysisResult,
  StressBaseline14d,
  StressBucket,
  StressTier,
  StressZone,
} from '../../types/stress';

const SIGMA_MIN_HRV = 4; // ms
const SIGMA_MIN_RHR = 2; // bpm
const SIGMA_MIN_RR = 0.8; // breaths/min

export function classifyStressZone(score: number): StressZone {
  if (score <= 25) return 'rest';
  if (score <= 50) return 'low';
  if (score <= 75) return 'medium';
  return 'high';
}

export function getStressZoneLabel(zone: StressZone): string {
  switch (zone) {
    case 'rest':
      return 'Riposo';
    case 'low':
      return 'Basso';
    case 'medium':
      return 'Medio';
    case 'high':
      return 'Alto';
  }
}

export function getStressTierBadge(tier: StressTier): string {
  switch (tier) {
    case 'tier1_intraday':
      return 'Live';
    case 'tier2_daily':
      return 'Daily';
    case 'tier3_proxy':
      return 'Stima';
  }
}

function meanAndStd(values: number[], minStd: number): { mean: number; std: number } {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / Math.max(1, values.length);
  const std = Math.max(minStd, Math.sqrt(variance));
  return { mean, std };
}

function filterOutliers(values: number[], minVal: number, maxVal: number): number[] {
  return values.filter((v) => Number.isFinite(v) && v >= minVal && v <= maxVal);
}

/**
 * Calcola le baseline mobili a 14 giorni (media e deviazione standard con floor di stabilità).
 */
export function computeStressBaseline(
  vitals14d: DailyVitalsRecord[],
  fallbackRestingHr: number,
): StressBaseline14d {
  const window14 = [...vitals14d]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const hrvVals = filterOutliers(
    window14.map((d) => d.hrvRmssd).filter((v): v is number => typeof v === 'number'),
    10,
    220,
  );
  const rhrVals = filterOutliers(
    window14.map((d) => d.rhr).filter((v): v is number => typeof v === 'number'),
    30,
    120,
  );
  const rrVals = filterOutliers(
    window14.map((d) => d.respiratoryRate).filter((v): v is number => typeof v === 'number'),
    6,
    35,
  );
  const stepsVals = filterOutliers(
    window14.map((d) => d.steps).filter((v): v is number => typeof v === 'number'),
    0,
    60000,
  );

  const hrvStats = hrvVals.length > 0 ? meanAndStd(hrvVals, SIGMA_MIN_HRV) : null;
  const rhrStats =
    rhrVals.length > 0
      ? meanAndStd(rhrVals, SIGMA_MIN_RHR)
      : { mean: fallbackRestingHr, std: SIGMA_MIN_RHR };
  const rrStats = rrVals.length > 0 ? meanAndStd(rrVals, SIGMA_MIN_RR) : null;
  const stepsMean =
    stepsVals.length > 0 ? stepsVals.reduce((a, b) => a + b, 0) / stepsVals.length : null;

  return {
    hrvMean: hrvStats?.mean ?? null,
    hrvStd: hrvStats?.std ?? SIGMA_MIN_HRV,
    rhrMean: rhrStats.mean,
    rhrStd: rhrStats.std,
    rrMean: rrStats?.mean ?? null,
    rrStd: rrStats?.std ?? SIGMA_MIN_RR,
    stepsMean,
  };
}

/**
 * Sigmoide centrata sull'equilibrio omeostatico:
 * StressScore = clamp(0, 100, round(100 / (1 + exp(-1.15 * (S_raw - 0.35)))))
 */
export function mapRawStressToScore(sRaw: number): number {
  const val = 100 / (1 + Math.exp(-1.15 * (sRaw - 0.35)));
  return Math.max(0, Math.min(100, Math.round(val)));
}

export interface IntradayRestSample {
  timestamp: string; // ISO
  durationMinutes: number;
  hrBpm?: number;
  hrvRmssd?: number;
  respRate?: number;
  isSleepWindow?: boolean;
}

/**
 * Calcola lo Stress Summary giornaliero con degradazione automatica a 3 Tier:
 * - Tier 1: intraday samples (finestre 15-30 min fuori da ExerciseSessionRecord)
 * - Tier 2: RHR + HRV RMSSD giornalieri/notturni + sonno + passi
 * - Tier 3: fallback proxy su delta RHR + ACWR/TRIMP + passi NEAT
 */
export function calculateDailyStress(params: {
  day: DailyVitalsRecord;
  baseline: StressBaseline14d;
  activities?: ActivityRecord[];
  intradaySamples?: IntradayRestSample[];
}): DailyStressSummary {
  const { day, baseline, activities = [], intradaySamples } = params;

  // Compute day-level NEAT / sleep debt z-score
  let zNeatSleep = 0;
  let hasNeatSleep = false;
  if (day.sleep && day.sleep.totalMinutes > 0) {
    const asleep = Math.max(1, day.sleep.totalMinutes - day.sleep.awakeMinutes);
    if (asleep < 360) zNeatSleep += 1.4;
    else if (asleep < 420) zNeatSleep += 0.6;
    else if (asleep >= 460) zNeatSleep -= 0.7;
    hasNeatSleep = true;
  }
  if (typeof day.steps === 'number' && baseline.stepsMean && baseline.stepsMean > 0) {
    const ratio = day.steps / baseline.stepsMean;
    if (ratio > 1.5 && day.steps > 11000) zNeatSleep += 0.8;
    else if (ratio < 0.7) zNeatSleep -= 0.2;
    hasNeatSleep = true;
  }

  // Tier 1: Intraday windows
  if (intradaySamples && intradaySamples.length >= 4) {
    const buckets: StressBucket[] = intradaySamples.map((s) => {
      const score = computeCompositeScore({
        hrv: s.hrvRmssd,
        rhr: s.hrBpm,
        rr: s.respRate,
        zNeatSleep: hasNeatSleep ? zNeatSleep : undefined,
        baseline,
      });
      return {
        timestamp: s.timestamp,
        durationMinutes: s.durationMinutes,
        score,
        zone: classifyStressZone(score),
        source: 'tier1_intraday',
        isSleepWindow: s.isSleepWindow,
      };
    });

    return summarizeBuckets(day.date, buckets, 'tier1_intraday');
  }

  // Determine Tier 2 vs Tier 3
  const hasHrv = typeof day.hrvRmssd === 'number' && baseline.hrvMean !== null;
  const hasRhr = typeof day.rhr === 'number';
  const tier: StressTier = hasHrv ? 'tier2_daily' : 'tier3_proxy';

  let avgScore: number;
  if (tier === 'tier2_daily') {
    avgScore = computeCompositeScore({
      hrv: day.hrvRmssd,
      rhr: day.rhr,
      rr: day.respiratoryRate,
      zNeatSleep: hasNeatSleep ? zNeatSleep : undefined,
      baseline,
    });
  } else {
    // Tier 3 fallback proxy: RHR delta + recent 3d TRIMP load + NEAT
    const dayEndMs = new Date(`${day.date}T23:59:59Z`).getTime();
    const trimp3d = activities
      .filter((a) => {
        const t = new Date(a.endTime).getTime();
        return t <= dayEndMs && dayEndMs - t <= 3 * 24 * 3600 * 1000;
      })
      .reduce((sum, a) => sum + a.trimp, 0);

    const zTrimp = (trimp3d - 120) / 110;
    const zRhr = hasRhr ? (day.rhr! - baseline.rhrMean) / baseline.rhrStd : 0;
    const sRaw = hasRhr
      ? zRhr * 0.55 + zTrimp * 0.35 + (hasNeatSleep ? zNeatSleep * 0.1 : 0)
      : zTrimp * 0.8 + (hasNeatSleep ? zNeatSleep * 0.2 : 0);
    avgScore = mapRawStressToScore(sRaw);
  }

  // Overnight stress estimate (typically lower during restorative sleep)
  const sleepQualityBonus = day.sleep ? ((day.sleep.qualityScore - 65) / 35) * 10 : 0;
  const overnightScore = Math.max(
    8,
    Math.min(95, Math.round(avgScore - 10 - sleepQualityBonus)),
  );

  // Synthesize realistic diurnal distribution (24h = 1440 min) for stacked chart
  const distribution = distributeDayMinutes(avgScore, overnightScore, day.sleep?.totalMinutes ?? 420);
  const peakScore = Math.min(100, Math.round(avgScore + 18));

  return {
    date: day.date,
    avgScore,
    peakScore,
    ...distribution,
    overnightScore,
    tier,
    alertFlag: avgScore >= 76 ? 'elevated_load' : 'none',
  };
}

function computeCompositeScore(input: {
  hrv?: number;
  rhr?: number;
  rr?: number;
  zNeatSleep?: number;
  baseline: StressBaseline14d;
}): number {
  const { hrv, rhr, rr, zNeatSleep, baseline } = input;
  const parts: Array<{ w: number; z: number }> = [];

  if (typeof hrv === 'number' && baseline.hrvMean !== null) {
    parts.push({ w: 0.5, z: (baseline.hrvMean - hrv) / baseline.hrvStd });
  }
  if (typeof rhr === 'number') {
    parts.push({ w: 0.3, z: (rhr - baseline.rhrMean) / baseline.rhrStd });
  }
  if (typeof rr === 'number' && baseline.rrMean !== null) {
    parts.push({ w: 0.15, z: (rr - baseline.rrMean) / baseline.rrStd });
  }
  if (typeof zNeatSleep === 'number') {
    parts.push({ w: 0.05, z: zNeatSleep });
  }

  if (parts.length === 0) return 35;

  const weightSum = parts.reduce((sum, p) => sum + p.w, 0);
  const sRaw = parts.reduce((sum, p) => sum + (p.w / weightSum) * p.z, 0);
  return mapRawStressToScore(sRaw);
}

function summarizeBuckets(
  date: string,
  buckets: StressBucket[],
  tier: StressTier,
): DailyStressSummary {
  let totalMin = 0;
  let weightedSum = 0;
  let peakScore = 0;
  let restMinutes = 0;
  let lowMinutes = 0;
  let mediumMinutes = 0;
  let highMinutes = 0;
  let sleepMin = 0;
  let sleepWeighted = 0;

  for (const b of buckets) {
    totalMin += b.durationMinutes;
    weightedSum += b.score * b.durationMinutes;
    if (b.score > peakScore) peakScore = b.score;
    if (b.zone === 'rest') restMinutes += b.durationMinutes;
    else if (b.zone === 'low') lowMinutes += b.durationMinutes;
    else if (b.zone === 'medium') mediumMinutes += b.durationMinutes;
    else highMinutes += b.durationMinutes;

    if (b.isSleepWindow) {
      sleepMin += b.durationMinutes;
      sleepWeighted += b.score * b.durationMinutes;
    }
  }

  const avgScore = totalMin > 0 ? Math.round(weightedSum / totalMin) : 35;
  const overnightScore = sleepMin > 0 ? Math.round(sleepWeighted / sleepMin) : undefined;

  return {
    date,
    avgScore,
    peakScore,
    restMinutes,
    lowMinutes,
    mediumMinutes,
    highMinutes,
    overnightScore,
    tier,
    alertFlag: avgScore >= 76 ? 'elevated_load' : 'none',
    buckets,
  };
}

function distributeDayMinutes(
  avgScore: number,
  overnightScore: number,
  sleepMinutes: number,
): { restMinutes: number; lowMinutes: number; mediumMinutes: number; highMinutes: number } {
  const total = 1440;
  const sleep = Math.min(600, Math.max(240, sleepMinutes));
  const awake = total - sleep;

  let restMinutes = overnightScore <= 28 ? Math.round(sleep * 0.78) : Math.round(sleep * 0.42);
  let lowMinutes = sleep - restMinutes;
  let mediumMinutes = 0;
  let highMinutes = 0;

  if (avgScore <= 25) {
    restMinutes += Math.round(awake * 0.55);
    lowMinutes += Math.round(awake * 0.35);
    mediumMinutes += awake - Math.round(awake * 0.55) - Math.round(awake * 0.35);
  } else if (avgScore <= 50) {
    restMinutes += Math.round(awake * 0.15);
    lowMinutes += Math.round(awake * 0.55);
    mediumMinutes += Math.round(awake * 0.25);
    highMinutes += Math.max(0, awake - Math.round(awake * 0.15) - Math.round(awake * 0.55) - Math.round(awake * 0.25));
  } else if (avgScore <= 75) {
    lowMinutes += Math.round(awake * 0.25);
    mediumMinutes += Math.round(awake * 0.5);
    highMinutes += Math.max(0, awake - Math.round(awake * 0.25) - Math.round(awake * 0.5));
  } else {
    lowMinutes += Math.round(awake * 0.1);
    mediumMinutes += Math.round(awake * 0.3);
    highMinutes += Math.max(0, awake - Math.round(awake * 0.1) - Math.round(awake * 0.3));
  }

  return { restMinutes, lowMinutes, mediumMinutes, highMinutes };
}

/**
 * Allerta Overreaching / Malessere:
 * StressScore >= 70 per 3 giorni consecutivi + HRV < mu14 - 1.2*sigma + RR > mu14 + 1.0*sigma
 * -> alertFlag = 'illness_risk' (forza semaforo RED).
 */
export function detectIllnessOrOverreaching(
  history: DailyStressSummary[],
  vitals14d: DailyVitalsRecord[],
  baseline: StressBaseline14d,
): StressAlertFlag {
  const recent3 = [...history].sort((a, b) => a.date.localeCompare(b.date)).slice(-3);
  if (recent3.length < 3) {
    const latest = recent3[recent3.length - 1];
    return latest && latest.avgScore >= 75 ? 'elevated_load' : 'none';
  }

  const threeConsecutiveHigh = recent3.every((d) => d.avgScore >= 70);
  if (!threeConsecutiveHigh) {
    const latest = recent3[recent3.length - 1];
    return latest && latest.avgScore >= 75 ? 'elevated_load' : 'none';
  }

  const latestVitals = [...vitals14d]
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  const hrvSuppressed =
    typeof latestVitals?.hrvRmssd === 'number' &&
    baseline.hrvMean !== null &&
    latestVitals.hrvRmssd < baseline.hrvMean - 1.2 * baseline.hrvStd;

  const rrElevated =
    typeof latestVitals?.respiratoryRate === 'number' &&
    baseline.rrMean !== null &&
    latestVitals.respiratoryRate > baseline.rrMean + 1.0 * baseline.rrStd;

  if (hrvSuppressed && rrElevated) {
    return 'illness_risk';
  }

  return 'elevated_load';
}

/**
 * Costruisce una serie 24h a blocchi orari fino all'ultima ora registrata.
 * Se il giorno è oggi, interrompe i dati all'ora corrente (non genera ore future).
 */
export function buildDiurnalProfileBuckets(
  day: DailyStressSummary,
  now: Date = new Date(),
): { buckets: StressBucket[]; lastRecordedHour: number } {
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const isToday = day.date === localToday;
  const currentHour = now.getHours();

  if (day.buckets && day.buckets.length > 0) {
    const filtered = isToday
      ? day.buckets.filter((b) => new Date(b.timestamp).getTime() <= now.getTime())
      : day.buckets;
    const lastTs = filtered[filtered.length - 1]?.timestamp;
    const lastHour = lastTs ? new Date(lastTs).getHours() : isToday ? currentHour : 23;
    return { buckets: filtered, lastRecordedHour: lastHour };
  }

  const maxHour = isToday ? currentHour : 23;
  const buckets: StressBucket[] = [];
  const baseDate = day.date;
  const overnight = day.overnightScore ?? Math.max(12, day.avgScore - 14);

  for (let hour = 0; hour <= maxHour; hour++) {
    const isSleep = hour >= 0 && hour < 7;
    const wave = Math.sin(((hour - 7) / 17) * Math.PI);
    const raw = isSleep
      ? overnight + (hour === 0 ? 8 : hour === 6 ? 4 : -3 + (hour % 2) * 3)
      : day.avgScore + Math.round(wave * 14) + ((hour % 3) - 1) * 4;
    const score = Math.max(5, Math.min(100, Math.round(raw)));
    const hh = String(hour).padStart(2, '0');
    buckets.push({
      timestamp: `${baseDate}T${hh}:00:00`,
      durationMinutes: 60,
      score,
      zone: classifyStressZone(score),
      source: day.tier,
      isSleepWindow: isSleep,
    });
  }
  return { buckets, lastRecordedHour: maxHour };
}

export function buildStressAnalysis14d(params: {
  vitals14d: DailyVitalsRecord[];
  activities: ActivityRecord[];
  fallbackRestingHr: number;
  todayIntradaySamples?: IntradayRestSample[];
}): StressAnalysisResult {
  const { vitals14d, activities, fallbackRestingHr, todayIntradaySamples } = params;
  const baseline = computeStressBaseline(vitals14d, fallbackRestingHr);

  const sortedVitals = [...vitals14d]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  if (sortedVitals.length === 0) {
    const todayDate = new Date().toISOString().slice(0, 10);
    const fallbackDay = calculateDailyStress({
      day: { date: todayDate, rhr: fallbackRestingHr },
      baseline,
      activities,
      intradaySamples: todayIntradaySamples,
    });
    return {
      today: fallbackDay,
      history14d: [fallbackDay],
      avg7d: fallbackDay.avgScore,
      trendDeltaVs7d: 0,
      alertFlag: fallbackDay.alertFlag,
      explanation: buildStressExplanation(fallbackDay, 0, fallbackDay.alertFlag),
    };
  }

  const history14d: DailyStressSummary[] = sortedVitals.map((day, idx) => {
    const isLast = idx === sortedVitals.length - 1;
    return calculateDailyStress({
      day,
      baseline,
      activities,
      intradaySamples: isLast ? todayIntradaySamples : undefined,
    });
  });

  const alertFlag = detectIllnessOrOverreaching(history14d, sortedVitals, baseline);
  const lastIdx = history14d.length - 1;
  history14d[lastIdx] = {
    ...history14d[lastIdx],
    alertFlag,
  };

  const today = history14d[lastIdx];
  const last7 = history14d.slice(-7);
  const avg7d = Math.round(last7.reduce((s, d) => s + d.avgScore, 0) / Math.max(1, last7.length));
  const trendDeltaVs7d = today.avgScore - avg7d;

  return {
    today,
    history14d,
    avg7d,
    trendDeltaVs7d,
    alertFlag,
    explanation: buildStressExplanation(today, trendDeltaVs7d, alertFlag),
  };
}

function buildStressExplanation(
  today: DailyStressSummary,
  deltaVs7d: number,
  alertFlag: StressAlertFlag,
): string {
  if (alertFlag === 'illness_risk') {
    return 'Allerta fisiologica (3gg stress alto + HRV bassa + respiro elevato): priorità assoluta a riposo e mobilità dolce Z1.';
  }
  const deltaTxt =
    deltaVs7d > 3
      ? ` (+${deltaVs7d} vs media 7gg)`
      : deltaVs7d < -3
        ? ` (${deltaVs7d} vs media 7gg)`
        : ' (in linea con la media 7gg)';

  if (today.avgScore > 75) {
    return `Stress alto nelle ultime 24h${deltaTxt}: riduci l’intensità e privilegia recupero attivo o mobilità.`;
  }
  if (today.avgScore > 50) {
    return `Stress moderato${deltaTxt}: oggi meglio fondo aerobico Z2 o core/stabilità invece di picchi massimali.`;
  }
  if (today.avgScore <= 25) {
    return `Ottimo stato di riposo parasimpatico${deltaTxt}: ricarica attiva, finestra ideale per allenamenti di qualità.`;
  }
  return `Stress basso e sistema nervoso in equilibrio${deltaTxt}: pronto a seguire il programma previsto.`;
}
