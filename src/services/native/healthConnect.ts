import { Capacitor, registerPlugin } from '@capacitor/core';
import type {
  ActivityRecord,
  DailyVitalsRecord,
  Discipline,
  HrHistogramBin,
  SleepDayRecord,
  UserProfile,
  Vitals14dSnapshot,
} from '../../types/domain';
import { calculateTrimpFromHistogram } from '../engines/trimp';

interface RawWorkoutPayload {
  id: string;
  sportType: string;
  sportLabel: string;
  title?: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  distanceKm?: number;
  elevationGainM?: number;
  caloriesKcal?: number;
  avgHr?: number;
  maxHr?: number;
  avgSpeedKmh?: number;
  hrHistogram?: HrHistogramBin[];
}

interface RawVitalsPayload {
  sleep: Array<{
    date: string;
    totalMinutes: number;
    deepSleepMinutes: number;
    remSleepMinutes: number;
    lightSleepMinutes: number;
    awakeMinutes: number;
  }>;
  rhr: Array<{ date: string; bpm: number }>;
  hrv: Array<{ date: string; hrvMillis: number }>;
  spo2: Array<{ date: string; percentage: number }>;
  respiratoryRate: Array<{ date: string; rate: number }>;
  steps: Array<{ date: string; count: number }>;
}

interface HealthConnectLauncherPlugin {
  openHealthConnectSettings(): Promise<void>;
  getHealthConnectWorkouts(options: {
    existingIds: string[];
    existingStartTimes: string[];
  }): Promise<{ workouts: RawWorkoutPayload[] }>;
  getHealthConnectVitalsAndSleep(): Promise<RawVitalsPayload>;
}

const HealthConnectLauncher = registerPlugin<HealthConnectLauncherPlugin>(
  'HealthConnectLauncher',
);

function mapSportToDiscipline(sportType: string): Discipline | 'other' {
  const s = sportType.toLowerCase();
  if (s.includes('bik') || s.includes('cycl')) return 'cycling';
  if (s.includes('run') || s.includes('treadmill') || s.includes('jog')) return 'running';
  if (
    s.includes('strength') ||
    s.includes('calisthenics') ||
    s.includes('hiit') ||
    s.includes('weight') ||
    s.includes('yoga') ||
    s.includes('pilates') ||
    s.includes('bootcamp')
  ) {
    return 'bodyweight';
  }
  return 'other';
}

export function computeSleepQualityScore(
  totalMinutes: number,
  deepMinutes: number,
  remMinutes: number,
  awakeMinutes: number,
): number {
  const asleep = Math.max(1, totalMinutes - awakeMinutes);
  const durationPts = Math.min(50, Math.round((asleep / 480) * 50));
  const efficiency = asleep / Math.max(1, totalMinutes);
  const efficiencyPts = Math.min(20, Math.round(efficiency * 20));
  const restorativeRatio = (deepMinutes + remMinutes) / asleep;
  const restorativePts = Math.min(30, Math.round((restorativeRatio / 0.45) * 30));
  return Math.max(20, Math.min(100, durationPts + efficiencyPts + restorativePts));
}

function generateDemoVitals14d(profile: UserProfile): Vitals14dSnapshot {
  const days: DailyVitalsRecord[] = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const isoDate = d.toISOString().slice(0, 10);
    const wave = Math.sin(i * 0.65);
    const rhr = Math.round(profile.restingHr + wave * 2 + (i === 0 ? 1 : 0));
    const hrvRmssd = Math.round(58 - wave * 7 + (i % 3));
    const totalMin = Math.round(445 + wave * 35);
    const awakeMin = Math.round(28 + (i % 4) * 5);
    const asleep = Math.max(240, totalMin - awakeMin);
    const deepMin = Math.round(asleep * 0.21);
    const remMin = Math.round(asleep * 0.23);
    const lightMin = Math.max(0, asleep - deepMin - remMin);

    const sleep: SleepDayRecord = {
      date: isoDate,
      totalMinutes: totalMin,
      deepMinutes: deepMin,
      remMinutes: remMin,
      lightMinutes: lightMin,
      awakeMinutes: awakeMin,
      qualityScore: computeSleepQualityScore(totalMin, deepMin, remMin, awakeMin),
    };

    days.push({
      date: isoDate,
      rhr,
      hrvRmssd,
      spo2: i === 2 ? 96 : 98,
      respiratoryRate: Number((14.2 + wave * 0.6).toFixed(1)),
      steps: Math.round(7800 + Math.cos(i * 0.8) * 2400),
      sleep,
    });
  }

  return {
    updatedAt: new Date().toISOString(),
    days,
    today: days[days.length - 1] ?? null,
  };
}

function generateDemoActivities(profile: UserProfile): ActivityRecord[] {
  const now = Date.now();
  const demoRaw: Array<{
    id: string;
    discipline: Discipline;
    sportLabel: string;
    title: string;
    hoursAgo: number;
    durationMinutes: number;
    distanceKm?: number;
    elevationGainM?: number;
    caloriesKcal: number;
    avgHr: number;
    maxHr: number;
    histogram?: HrHistogramBin[];
    executionScore?: number;
  }> = [
    {
      id: 'demo_act_1',
      discipline: 'cycling',
      sportLabel: 'Ciclismo',
      title: 'Fondo Aerobico Z2',
      hoursAgo: 26,
      durationMinutes: 68,
      distanceKm: 31.4,
      elevationGainM: 420,
      caloriesKcal: 610,
      avgHr: 141,
      maxHr: 168,
      histogram: [
        { bpm: 126, minutes: 12 },
        { bpm: 138, minutes: 34 },
        { bpm: 150, minutes: 16 },
        { bpm: 162, minutes: 6 },
      ],
      executionScore: 91,
    },
    {
      id: 'demo_act_2',
      discipline: 'bodyweight',
      sportLabel: 'Corpo Libero',
      title: 'Tabata C: Core & Stabilità',
      hoursAgo: 52,
      durationMinutes: 22,
      caloriesKcal: 215,
      avgHr: 134,
      maxHr: 158,
      executionScore: 88,
    },
    {
      id: 'demo_act_3',
      discipline: 'running',
      sportLabel: 'Corsa',
      title: 'Tempo Run Collinare',
      hoursAgo: 78,
      durationMinutes: 42,
      distanceKm: 7.8,
      elevationGainM: 145,
      caloriesKcal: 495,
      avgHr: 156,
      maxHr: 174,
      histogram: [
        { bpm: 138, minutes: 8 },
        { bpm: 154, minutes: 20 },
        { bpm: 166, minutes: 14 },
      ],
      executionScore: 84,
    },
  ];

  return demoRaw.map((d) => {
    const end = new Date(now - d.hoursAgo * 3600 * 1000);
    const start = new Date(end.getTime() - d.durationMinutes * 60 * 1000);
    const trimpRes = calculateTrimpFromHistogram(
      d.durationMinutes,
      d.histogram,
      d.avgHr,
      profile.restingHr,
      profile.maxHr,
    );
    return {
      id: d.id,
      discipline: d.discipline,
      sportLabel: d.sportLabel,
      title: d.title,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      durationMinutes: d.durationMinutes,
      distanceKm: d.distanceKm,
      elevationGainM: d.elevationGainM,
      caloriesKcal: d.caloriesKcal,
      avgHr: d.avgHr,
      maxHr: d.maxHr,
      hrHistogram: d.histogram,
      trimp: trimpRes.trimp,
      trimpMethod: trimpRes.method,
      executionScore: d.executionScore,
      source: 'health_connect',
    };
  });
}

export const healthConnectService = {
  async openSettings(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await HealthConnectLauncher.openHealthConnectSettings();
  },

  async syncAll(
    profile: UserProfile,
    existingActivities: ActivityRecord[],
  ): Promise<{
    vitals: Vitals14dSnapshot;
    newActivities: ActivityRecord[];
    permissionsRequired?: boolean;
  }> {
    if (!Capacitor.isNativePlatform()) {
      const vitals = generateDemoVitals14d(profile);
      const demoActs = existingActivities.length === 0 ? generateDemoActivities(profile) : [];
      return { vitals, newActivities: demoActs };
    }

    try {
      const existingIds = existingActivities.map((a) => a.id);
      const existingStartTimes = existingActivities.map((a) => a.startTime);

      const [workoutsRes, vitalsRes] = await Promise.all([
        HealthConnectLauncher.getHealthConnectWorkouts({
          existingIds,
          existingStartTimes,
        }),
        HealthConnectLauncher.getHealthConnectVitalsAndSleep(),
      ]);

      const newActivities: ActivityRecord[] = (workoutsRes.workouts ?? []).map((w) => {
        const trimpRes = calculateTrimpFromHistogram(
          w.durationMinutes,
          w.hrHistogram,
          w.avgHr,
          profile.restingHr,
          profile.maxHr,
        );
        return {
          id: w.id,
          discipline: mapSportToDiscipline(w.sportType),
          sportLabel: w.sportLabel,
          title: w.title || w.sportLabel,
          startTime: w.startTime,
          endTime: w.endTime,
          durationMinutes: w.durationMinutes,
          distanceKm: w.distanceKm,
          elevationGainM: w.elevationGainM,
          caloriesKcal: w.caloriesKcal,
          avgHr: w.avgHr,
          maxHr: w.maxHr,
          avgSpeedKmh: w.avgSpeedKmh,
          hrHistogram: w.hrHistogram,
          trimp: trimpRes.trimp,
          trimpMethod: trimpRes.method,
          source: 'health_connect',
        };
      });

      // Aggregate vitals by date (YYYY-MM-DD)
      const byDate = new Map<string, DailyVitalsRecord>();
      const ensureDay = (date: string): DailyVitalsRecord => {
        let rec = byDate.get(date);
        if (!rec) {
          rec = { date };
          byDate.set(date, rec);
        }
        return rec;
      };

      const avgByDate = (items: Array<{ date: string; val: number }>): Map<string, number> => {
        const grouped = new Map<string, number[]>();
        for (const item of items) {
          const arr = grouped.get(item.date) ?? [];
          arr.push(item.val);
          grouped.set(item.date, arr);
        }
        const out = new Map<string, number>();
        for (const [k, arr] of grouped) {
          out.set(k, arr.reduce((a, b) => a + b, 0) / arr.length);
        }
        return out;
      };

      for (const [date, val] of avgByDate((vitalsRes.rhr ?? []).map((x) => ({ date: x.date, val: x.bpm })))) {
        ensureDay(date).rhr = Math.round(val);
      }
      for (const [date, val] of avgByDate((vitalsRes.hrv ?? []).map((x) => ({ date: x.date, val: x.hrvMillis })))) {
        ensureDay(date).hrvRmssd = Math.round(val);
      }
      for (const [date, val] of avgByDate((vitalsRes.spo2 ?? []).map((x) => ({ date: x.date, val: x.percentage })))) {
        ensureDay(date).spo2 = Math.round(val);
      }
      for (const [date, val] of avgByDate((vitalsRes.respiratoryRate ?? []).map((x) => ({ date: x.date, val: x.rate })))) {
        ensureDay(date).respiratoryRate = Number(val.toFixed(1));
      }
      for (const s of vitalsRes.steps ?? []) {
        ensureDay(s.date).steps = Math.round(s.count);
      }
      for (const sl of vitalsRes.sleep ?? []) {
        ensureDay(sl.date).sleep = {
          date: sl.date,
          totalMinutes: sl.totalMinutes,
          deepMinutes: sl.deepSleepMinutes,
          remMinutes: sl.remSleepMinutes,
          lightMinutes: sl.lightSleepMinutes,
          awakeMinutes: sl.awakeMinutes,
          qualityScore: computeSleepQualityScore(
            sl.totalMinutes,
            sl.deepSleepMinutes,
            sl.remSleepMinutes,
            sl.awakeMinutes,
          ),
        };
      }

      const days = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
      const vitals: Vitals14dSnapshot = {
        updatedAt: new Date().toISOString(),
        days,
        today: days[days.length - 1] ?? null,
      };

      return { vitals, newActivities };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('PERMISSIONS_REQUIRED')) {
        return {
          vitals: { updatedAt: '', days: [], today: null },
          newActivities: [],
          permissionsRequired: true,
        };
      }
      throw err;
    }
  },
};
