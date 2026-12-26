import { describe, expect, it } from 'vitest';
import { calculateBiologicalAge } from '../bioAgeEngine';
import type { ActivityRecord, DailyVitalsRecord, UserProfile } from '../../../types/domain';
import type { StressAnalysisResult } from '../../../types/stress';

const baseProfile: UserProfile = {
  restingHr: 52,
  maxHr: 184,
  runningHrOffset: 8,
  weightKg: 72,
  birthYear: 1974,
  heightCm: 176,
};

const lowStress: StressAnalysisResult = {
  today: {
    date: '2026-12-26',
    avgScore: 28,
    peakScore: 48,
    restMinutes: 500,
    lowMinutes: 700,
    mediumMinutes: 200,
    highMinutes: 40,
    tier: 'tier2_daily',
    alertFlag: 'none',
  },
  history14d: [],
  avg7d: 30,
  trendDeltaVs7d: -2,
  alertFlag: 'none',
  explanation: 'OK',
};

describe('bioAgeEngine', () => {
  it('rewards active athletic profile with a significantly younger biological age', () => {
    const now = new Date('2026-12-26T12:00:00Z');
    const acts: ActivityRecord[] = [1, 2, 3, 4].map((i) => ({
      id: `a_${i}`,
      discipline: 'cycling',
      sportLabel: 'Ciclismo',
      title: 'Fondo',
      startTime: `2026-12-${15 + i * 2}T08:00:00Z`,
      endTime: `2026-12-${15 + i * 2}T10:00:00Z`,
      durationMinutes: 120,
      trimp: 160,
      trimpMethod: 'integral',
      source: 'health_connect',
    }));

    const vitals: DailyVitalsRecord[] = [
      {
        date: '2026-12-25',
        rhr: 50,
        hrvRmssd: 72,
        steps: 9800,
        sleep: {
          date: '2026-12-25',
          totalMinutes: 460,
          deepMinutes: 100,
          remMinutes: 100,
          lightMinutes: 230,
          awakeMinutes: 30,
          qualityScore: 86,
        },
      },
    ];

    const res = calculateBiologicalAge({
      profile: baseProfile,
      vitals14d: vitals,
      activities: acts,
      stress: lowStress,
      now,
    });

    expect(res.chronologicalAge).toBe(52);
    expect(res.biologicalAge).toBeLessThan(res.chronologicalAge - 5);
    expect(res.deltaYears).toBeLessThan(-5);
    expect(res.bmi).toBeCloseTo(23.2, 1);
  });

  it('flags older biological age when sedentary with high RHR and high stress', () => {
    const now = new Date('2026-12-26T12:00:00Z');
    const res = calculateBiologicalAge({
      profile: { ...baseProfile, restingHr: 76, weightKg: 98 },
      vitals14d: [{ date: '2026-12-25', rhr: 76, hrvRmssd: 32, steps: 2500 }],
      activities: [],
      stress: { ...lowStress, avg7d: 72 },
      now,
    });

    expect(res.biologicalAge).toBeGreaterThan(res.chronologicalAge + 4);
    expect(res.deltaYears).toBeGreaterThan(4);
    expect(res.motivationTip.length).toBeGreaterThan(10);
  });
});
