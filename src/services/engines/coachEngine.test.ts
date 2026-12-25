import { describe, expect, it } from 'vitest';
import { calculateRecoveryBattery } from './coachEngine';
import type { ActivityRecord, DailyVitalsRecord, UserProfile } from '../../types/domain';

const profile: UserProfile = {
  restingHr: 54,
  maxHr: 186,
  runningHrOffset: 8,
  weightKg: 72,
};

describe('coachEngine - Recovery Battery', () => {
  it('returns DETRAINING when rested with very low 14d load', () => {
    const now = new Date('2026-12-25T09:00:00Z');
    const vitals: DailyVitalsRecord[] = [
      {
        date: '2026-12-25',
        rhr: 53,
        hrvRmssd: 68,
        spo2: 98,
        sleep: {
          date: '2026-12-25',
          totalMinutes: 480,
          deepMinutes: 110,
          remMinutes: 100,
          lightMinutes: 240,
          awakeMinutes: 30,
          qualityScore: 90,
        },
      },
    ];
    const state = calculateRecoveryBattery(profile, vitals, [], now);
    expect(state.recoveryScore).toBeGreaterThanOrEqual(70);
    expect(state.batteryStatus).toBe('OPTIMAL');
    expect(state.reactivity).toBe('DETRAINING');
  });

  it('drops to CRITICAL_FATIGUE under extreme recent load + bad sleep + low SpO2', () => {
    const now = new Date('2026-12-25T09:00:00Z');
    const acts: ActivityRecord[] = [
      {
        id: 'a1',
        discipline: 'cycling',
        sportLabel: 'Ciclismo',
        title: 'Lungo duro',
        startTime: '2026-12-25T02:00:00Z',
        endTime: '2026-12-25T06:00:00Z',
        durationMinutes: 240,
        trimp: 390,
        trimpMethod: 'integral',
        source: 'health_connect',
      },
    ];
    const vitals: DailyVitalsRecord[] = [
      { date: '2026-12-23', rhr: 54, hrvRmssd: 65, respiratoryRate: 14 },
      { date: '2026-12-24', rhr: 54, hrvRmssd: 64, respiratoryRate: 14 },
      {
        date: '2026-12-25',
        rhr: 63,
        hrvRmssd: 42,
        spo2: 93,
        respiratoryRate: 17,
        sleep: {
          date: '2026-12-25',
          totalMinutes: 310,
          deepMinutes: 30,
          remMinutes: 40,
          lightMinutes: 170,
          awakeMinutes: 70,
          qualityScore: 40,
        },
      },
    ];
    const state = calculateRecoveryBattery(profile, vitals, acts, now);
    expect(state.recoveryScore).toBeLessThan(45);
    expect(state.batteryStatus).toBe('CRITICAL_FATIGUE');
    expect(state.suggestedMaxZone).toBe('Z1');
  });
});
