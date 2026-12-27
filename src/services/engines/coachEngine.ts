import type {
  ActivityRecord,
  BatteryStatus,
  DailyVitalsRecord,
  RecoveryBatteryState,
  TrainingReactivity,
  UserProfile,
} from '../../types/domain';
import type { DailyStressSummary } from '../../types/stress';

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function calculateRecoveryBattery(
  profile: UserProfile,
  vitals14d: DailyVitalsRecord[],
  activities: ActivityRecord[],
  now: Date = new Date(),
  stressToday?: DailyStressSummary,
): RecoveryBatteryState {
  const nowMs = now.getTime();
  const ms3d = 3 * 24 * 3600 * 1000;
  const ms14d = 14 * 24 * 3600 * 1000;

  const sortedActs = [...activities].sort(
    (a, b) => new Date(b.endTime).getTime() - new Date(a.endTime).getTime(),
  );

  const trimp3d = Math.round(
    sortedActs
      .filter((a) => nowMs - new Date(a.endTime).getTime() <= ms3d)
      .reduce((sum, a) => sum + a.trimp, 0),
  );
  const trimp14d = Math.round(
    sortedActs
      .filter((a) => nowMs - new Date(a.endTime).getTime() <= ms14d)
      .reduce((sum, a) => sum + a.trimp, 0),
  );

  const dailyAcute = trimp3d / 3;
  const dailyChronic = Math.max(15, trimp14d / 14);
  const acwr = Number((dailyAcute / dailyChronic).toFixed(2));

  const lastAct = sortedActs[0] ?? null;
  const hoursSinceLastSession = lastAct
    ? Math.max(0, Math.round((nowMs - new Date(lastAct.endTime).getTime()) / 3600000))
    : null;

  // Base score
  let score = 72;

  // 1. ACWR & 3d load impact
  if (acwr > 1.5) score -= 18;
  else if (acwr > 1.25) score -= 10;
  else if (acwr >= 0.8 && acwr <= 1.2) score += 6;

  if (trimp3d > 350) score -= 22;
  else if (trimp3d > 200) score -= 12;
  else if (trimp3d > 100) score -= 5;

  // 2. Hours since last session
  if (hoursSinceLastSession !== null) {
    if (hoursSinceLastSession >= 48) score += 25;
    else if (hoursSinceLastSession >= 24) score += 15;
    else if (hoursSinceLastSession >= 16) score += 8;
    else if (hoursSinceLastSession < 8) score -= 15;
  } else {
    score += 12;
  }

  // 3. Sleep impact (-28 to +16)
  const sortedVitals = [...vitals14d].sort((a, b) => b.date.localeCompare(a.date));
  const sleepDays = sortedVitals.filter((d) => d.sleep && d.sleep.totalMinutes > 0);
  let sleepImpact = 0;

  if (sleepDays.length > 0) {
    const latestSleep = sleepDays[0].sleep!;
    const asleep = Math.max(1, latestSleep.totalMinutes - latestSleep.awakeMinutes);
    const restorativeRatio = (latestSleep.deepMinutes + latestSleep.remMinutes) / asleep;
    const efficiency = asleep / Math.max(1, latestSleep.totalMinutes);

    if (asleep >= 450) sleepImpact += 10;
    else if (asleep >= 390) sleepImpact += 4;
    else if (asleep < 330) sleepImpact -= 14;
    else sleepImpact -= 6;

    if (restorativeRatio >= 0.42) sleepImpact += 4;
    else if (restorativeRatio < 0.28) sleepImpact -= 6;

    if (efficiency >= 0.88) sleepImpact += 2;
    else if (efficiency < 0.78) sleepImpact -= 4;

    // Sleep debt over last 3-7 nights (target 450 min/night)
    const recentNights = sleepDays.slice(0, 7);
    const avgSleep = avg(recentNights.map((d) => d.sleep!.totalMinutes - d.sleep!.awakeMinutes)) ?? 450;
    if (avgSleep < 390) sleepImpact -= 8;
    else if (avgSleep < 420) sleepImpact -= 4;
  }
  sleepImpact = Math.max(-28, Math.min(16, Math.round(sleepImpact)));
  score += sleepImpact;

  // 4. Vitals impact vs 14d personal baselines (-32 to +16)
  let vitalsImpact = 0;
  const latest = sortedVitals[0];

  const rhrBase =
    avg(sortedVitals.map((d) => d.rhr).filter((v): v is number => typeof v === 'number')) ??
    profile.restingHr;
  if (latest?.rhr !== undefined) {
    const diff = latest.rhr - rhrBase;
    if (diff <= -2) vitalsImpact += 6;
    else if (diff >= 7) vitalsImpact -= 14;
    else if (diff >= 4) vitalsImpact -= 7;
  }

  const hrvList = sortedVitals
    .map((d) => d.hrvRmssd)
    .filter((v): v is number => typeof v === 'number');
  if (latest?.hrvRmssd !== undefined) {
    if (hrvList.length >= 3) {
      const hrvBase = avg(hrvList)!;
      const pct = (latest.hrvRmssd - hrvBase) / Math.max(1, hrvBase);
      if (pct >= 0.08) vitalsImpact += 8;
      else if (pct <= -0.15) vitalsImpact -= 12;
      else if (pct <= -0.08) vitalsImpact -= 6;
    } else {
      if (latest.hrvRmssd >= 60) vitalsImpact += 6;
      else if (latest.hrvRmssd < 35) vitalsImpact -= 8;
    }
  }

  const rrList = sortedVitals
    .map((d) => d.respiratoryRate)
    .filter((v): v is number => typeof v === 'number');
  if (latest?.respiratoryRate !== undefined && rrList.length >= 3) {
    const rrBase = avg(rrList)!;
    if (latest.respiratoryRate - rrBase >= 2.0) vitalsImpact -= 8;
  }

  if (latest?.spo2 !== undefined && latest.spo2 < 95) {
    vitalsImpact -= 10;
  }

  const stepsList = sortedVitals
    .map((d) => d.steps)
    .filter((v): v is number => typeof v === 'number');
  if (latest?.steps !== undefined && stepsList.length >= 3) {
    const stepsBase = avg(stepsList)!;
    if (latest.steps > stepsBase * 1.6 && latest.steps > 12000) {
      vitalsImpact -= 5;
    }
  }

  vitalsImpact = Math.max(-32, Math.min(16, Math.round(vitalsImpact)));
  score += vitalsImpact;

  // 4b. ANS Stress penalty / bonus (Garmin Connect style)
  let stressImpact = 0;
  if (stressToday) {
    if (stressToday.alertFlag === 'illness_risk') {
      stressImpact = -28;
    } else if (stressToday.avgScore > 75) {
      stressImpact = -18;
    } else if (stressToday.avgScore > 50) {
      stressImpact = -Math.round((stressToday.avgScore - 50) * 0.5);
    } else if (stressToday.avgScore <= 25) {
      stressImpact = 8;
    }
    if (typeof stressToday.overnightScore === 'number' && stressToday.overnightScore > 50) {
      stressImpact -= Math.min(8, Math.round((stressToday.overnightScore - 50) * 0.3));
    }
  }
  score += stressImpact;

  const recoveryScore = Math.max(0, Math.min(100, Math.round(score)));
  const batteryStatus: BatteryStatus =
    recoveryScore >= 70 ? 'OPTIMAL' : recoveryScore >= 45 ? 'MODERATE' : 'CRITICAL_FATIGUE';

  // 4c. Training Readiness (4 pillars: Sleep 30%, Recovery&Stress 30%, TRIMP recovery 20%, ACWR 20%)
  const sleepPillar = Math.max(0, Math.min(100, 65 + sleepImpact * 2.2));
  const stressBase = stressToday ? Math.max(0, 100 - stressToday.avgScore) : recoveryScore;
  const recoveryStressPillar = Math.round(recoveryScore * 0.5 + stressBase * 0.5);
  const trimpRecPillar =
    hoursSinceLastSession === null
      ? 90
      : hoursSinceLastSession >= 48
        ? 95
        : hoursSinceLastSession >= 24
          ? 78
          : hoursSinceLastSession >= 16
            ? 60
            : 32;
  const acwrPillar =
    acwr >= 0.75 && acwr <= 1.25 ? 90 : acwr > 1.5 ? 30 : acwr > 1.25 ? 55 : 70;
  const rawReadiness =
    sleepPillar * 0.3 +
    recoveryStressPillar * 0.3 +
    trimpRecPillar * 0.2 +
    acwrPillar * 0.2;
  const trainingReadinessScore =
    stressToday?.alertFlag === 'illness_risk'
      ? Math.min(25, Math.round(rawReadiness))
      : Math.max(0, Math.min(100, Math.round(rawReadiness)));

  // 5. Training Reactivity & Training Level Score
  const daysSinceLast = hoursSinceLastSession !== null ? hoursSinceLastSession / 24 : 99;
  let reactivity: TrainingReactivity;
  let reactivityLabel: string;
  let trainingLevelScore: number;

  if (recoveryScore < 45) {
    reactivity = 'RECOVERY';
    reactivityLabel = 'In Recupero';
    trainingLevelScore = Math.min(100, Math.round((trimp14d / 750) * 100));
  } else if (daysSinceLast >= 5 || trimp14d < 120) {
    reactivity = 'DETRAINING';
    reactivityLabel = daysSinceLast >= 14 ? 'Deallenato (Ripresa)' : 'Riposato • In Calo';
    trainingLevelScore = Math.max(10, Math.min(45, Math.round((trimp14d / 600) * 100)));
  } else if (recoveryScore >= 70 && trimp14d >= 350 && acwr >= 0.75 && acwr <= 1.25) {
    reactivity = 'PEAK';
    reactivityLabel = 'Pronto al Picco';
    trainingLevelScore = Math.min(100, Math.max(70, Math.round((trimp14d / 700) * 100)));
  } else {
    reactivity = 'REBUILDING';
    reactivityLabel = 'In Costruzione';
    trainingLevelScore = Math.min(85, Math.max(40, Math.round((trimp14d / 700) * 100)));
  }

  const suggestedMaxZone =
    batteryStatus === 'CRITICAL_FATIGUE'
      ? 'Z1'
      : batteryStatus === 'MODERATE'
        ? 'Z3'
        : reactivity === 'DETRAINING'
          ? 'Z3'
          : 'Z5';

  const suggestedMaxTrimp =
    batteryStatus === 'CRITICAL_FATIGUE'
      ? 45
      : batteryStatus === 'MODERATE'
        ? 120
        : reactivity === 'DETRAINING'
          ? 110
          : 220;

  const summary =
    batteryStatus === 'CRITICAL_FATIGUE'
      ? 'Priorità al recupero: sedute brevi in Z1 o mobilità.'
      : reactivity === 'DETRAINING'
        ? 'Sei riposato ma il carico 14gg è basso: riparti con progressione controllata.'
        : reactivity === 'PEAK'
          ? 'Ottimo equilibrio tra recupero e forma: finestra ideale per qualità.'
          : 'Buona disponibilità: mantieni continuità con carico moderato.';

  return {
    recoveryScore,
    trainingReadinessScore,
    batteryStatus,
    trainingLevelScore,
    reactivity,
    reactivityLabel,
    trimp3d,
    trimp14d,
    acwr,
    hoursSinceLastSession,
    suggestedMaxZone,
    suggestedMaxTrimp,
    sleepImpact,
    vitalsImpact,
    stressImpact,
    summary,
  };
}

export interface BatteryTimelinePoint {
  timestamp: string; // ISO
  hourLabel: string; // e.g. "14:00"
  hourOfDay: number; // 0..23
  isNight: boolean;
  recoveryScore: number; // 0..100
  trainingLevelScore: number; // 0..100
}

/**
 * Builds a 25-point hourly timeline covering the previous 24 hours up to `now`
 * for both Recovery Battery and Training Level.
 * The final point at `now` is anchored to match the current live battery state.
 */
export function buildBatteryTimeline24h(
  profile: UserProfile,
  vitals14d: DailyVitalsRecord[],
  activities: ActivityRecord[],
  stressHistory: DailyStressSummary[] = [],
  now: Date = new Date(),
): BatteryTimelinePoint[] {
  const stressByDate = new Map(stressHistory.map((s) => [s.date, s]));
  const points: BatteryTimelinePoint[] = [];

  // Circadian recharge/drain curve: lowest late evening (~22h), peaks at wake-up (~07h)
  const circadianOffset = (hour: number): number => {
    if (hour >= 23 || hour < 7) {
      // Progressive recharge during sleep window (23h -> 07h)
      const nightProgress = hour >= 23 ? (hour - 23) / 8 : (hour + 1) / 8;
      return Math.round(-6 + nightProgress * 12); // -6 to +6
    }
    // Gentle daytime drain from 07h (+6) to 22h (-6)
    const dayProgress = (hour - 7) / 15;
    return Math.round(6 - dayProgress * 12);
  };

  const nowHour = now.getHours();
  const anchorOffset = circadianOffset(nowHour);

  for (let h = 24; h >= 0; h--) {
    const t = new Date(now.getTime() - h * 3600 * 1000);
    const tMs = t.getTime();
    const isoDate = t.toISOString().slice(0, 10);

    const actsUpToT = activities.filter((a) => new Date(a.endTime).getTime() <= tMs);
    const vitalsUpToT = vitals14d.filter((v) => v.date <= isoDate);
    const stressForT = stressByDate.get(isoDate);

    const state = calculateRecoveryBattery(profile, vitalsUpToT, actsUpToT, t, stressForT);
    const hourOfDay = t.getHours();
    const relativeCircadian = h === 0 ? 0 : circadianOffset(hourOfDay) - anchorOffset;

    const recovery = Math.max(0, Math.min(100, Math.round(state.recoveryScore + relativeCircadian)));
    const training = Math.max(0, Math.min(100, state.trainingLevelScore));

    points.push({
      timestamp: t.toISOString(),
      hourLabel: `${String(hourOfDay).padStart(2, '0')}:00`,
      hourOfDay,
      isNight: hourOfDay >= 23 || hourOfDay < 7,
      recoveryScore: recovery,
      trainingLevelScore: training,
    });
  }

  return points;
}
