import { describe, expect, it } from 'vitest';
import { buildDailyRecommendation } from './recommendationEngine';
import type { MorningReadiness, RecoveryBatteryState, UserProfile } from '../../types/domain';

const profile: UserProfile = {
  restingHr: 54,
  maxHr: 186,
  runningHrOffset: 8,
  weightKg: 72,
};

const peakBattery: RecoveryBatteryState = {
  recoveryScore: 86,
  trainingReadinessScore: 88,
  batteryStatus: 'OPTIMAL',
  trainingLevelScore: 82,
  reactivity: 'PEAK',
  reactivityLabel: 'Pronto al Picco',
  trimp3d: 120,
  trimp14d: 580,
  acwr: 1.0,
  hoursSinceLastSession: 30,
  suggestedMaxZone: 'Z5',
  suggestedMaxTrimp: 220,
  sleepImpact: 10,
  vitalsImpact: 6,
  stressImpact: 4,
  summary: 'Ottimo stato',
};

const greenReadiness: MorningReadiness = {
  color: 'GREEN',
  label: 'Verde',
  reason: 'RHR stabile',
  rhrDiff: 0,
  recentHighLoad28h: false,
};

const redReadiness: MorningReadiness = {
  color: 'RED',
  label: 'Rosso',
  reason: 'RHR +9 bpm',
  rhrDiff: 9,
  recentHighLoad28h: false,
};

describe('recommendationEngine', () => {
  it('returns adaptive recommendations for all 3 disciplines', () => {
    for (const discipline of ['bodyweight', 'cycling', 'running'] as const) {
      const rec = buildDailyRecommendation({
        discipline,
        profile,
        battery: peakBattery,
        readiness: greenReadiness,
        activities: [],
        equipmentMode: 'bodyweight',
        cyclingProfile: 'bdc',
      });
      expect(rec.discipline).toBe(discipline);
      expect(rec.session.blocks.length).toBeGreaterThan(0);
      expect(rec.reason.length).toBeGreaterThan(5);
    }
  });

  it('forces Z1 mobility / recovery on RED readiness', () => {
    const rec = buildDailyRecommendation({
      discipline: 'bodyweight',
      profile,
      battery: { ...peakBattery, recoveryScore: 32, batteryStatus: 'CRITICAL_FATIGUE' },
      readiness: redReadiness,
      activities: [],
      equipmentMode: 'bodyweight',
      cyclingProfile: 'bdc',
    });
    expect(rec.session.targetZone).toBe('Z1');
    expect(rec.session.isAdapted).toBe(true);
  });
});
