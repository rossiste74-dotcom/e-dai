import { describe, expect, it } from 'vitest';
import { analyzeWorkout, buildHistoricalWorkoutContext } from './geminiService';
import type { ActivityRecord, DailyVitalsRecord, UserProfile } from '../../types/domain';

const profile: UserProfile = {
  restingHr: 54,
  maxHr: 186,
  runningHrOffset: 8,
  weightKg: 72,
};

describe('geminiService historical workout analysis', () => {
  it('anchors comparison, vitals, and battery strictly to the activity date', async () => {
    const olderRide: ActivityRecord = {
      id: 'ride_nov',
      discipline: 'cycling',
      sportLabel: 'Ciclismo',
      title: 'Lungo Novembre',
      startTime: '2026-11-29T08:30:00Z',
      endTime: '2026-11-29T11:30:00Z',
      durationMinutes: 180,
      trimp: 200,
      trimpMethod: 'integral',
      source: 'health_connect',
    };

    const targetRide: ActivityRecord = {
      id: 'ride_dec13',
      discipline: 'cycling',
      sportLabel: 'Ciclismo',
      title: 'Ciclismo 13 Dic',
      startTime: '2026-12-13T09:00:00Z',
      endTime: '2026-12-13T10:43:00Z',
      durationMinutes: 103,
      avgHr: 138,
      trimp: 150,
      trimpMethod: 'integral',
      source: 'health_connect',
    };

    // Future activity AFTER Dec 13 that must NOT pollute Dec 13 analysis
    const futureRide: ActivityRecord = {
      id: 'ride_dec20',
      discipline: 'cycling',
      sportLabel: 'Ciclismo',
      title: 'Uscita Futura',
      startTime: '2026-12-20T09:00:00Z',
      endTime: '2026-12-20T13:00:00Z',
      durationMinutes: 240,
      trimp: 400,
      trimpMethod: 'integral',
      source: 'health_connect',
    };

    const vitals: DailyVitalsRecord[] = [
      { date: '2026-12-13', rhr: 56, hrvRmssd: 62 },
      { date: '2026-12-20', rhr: 70, hrvRmssd: 30 },
    ];

    const ctx = buildHistoricalWorkoutContext(
      targetRide,
      [futureRide, targetRide, olderRide],
      vitals,
      profile,
    );

    expect(ctx.activityDateIso).toBe('2026-12-13');
    expect(ctx.priorSameSport.map((a) => a.id)).toEqual(['ride_nov']);
    expect(ctx.vitalsOnDate?.rhr).toBe(56);
    // T14 on Dec 13 includes targetRide (150) + olderRide (200, within 14d), NOT futureRide (400)
    expect(ctx.batteryAtDate.trimp14d).toBe(350);

    const analysis = await analyzeWorkout(
      targetRide,
      [futureRide, targetRide, olderRide],
      vitals,
      profile,
    );
    expect(analysis.source).toBe('offline_expert');
    expect(analysis.comparisonWithHistory).toContain('-25%'); // 150 vs 200 (not skewed by 400!)
    expect(analysis.physiologicalSummary).toContain('RHR 56 bpm');
  });
});
