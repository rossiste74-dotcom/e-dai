import { describe, expect, it } from 'vitest';
import {
  adaptWorkoutSessionForFatigue,
  calculateKarvonenZones,
  calculateMorningReadiness,
  calculateWorkoutExecutionScore,
} from './physiologyEngine';
import type { ActivityRecord, DailyVitalsRecord, UserProfile } from '../../types/domain';
import type { WorkoutSession } from '../../types/training';

const profile: UserProfile = {
  restingHr: 54,
  maxHr: 186,
  runningHrOffset: 8,
  weightKg: 72,
};

describe('physiologyEngine', () => {
  it('applies runningHrOffset only for running discipline', () => {
    const cyc = calculateKarvonenZones(profile, 'cycling');
    const run = calculateKarvonenZones(profile, 'running');
    expect(cyc).toHaveLength(5);
    expect(run[1].minBpm - cyc[1].minBpm).toBe(8);
  });

  it('evaluates GREEN, YELLOW, RED morning readiness', () => {
    const now = new Date('2026-12-25T08:00:00Z');
    const baseVitals: DailyVitalsRecord[] = [
      { date: '2026-12-23', rhr: 54 },
      { date: '2026-12-24', rhr: 54 },
      { date: '2026-12-25', rhr: 55 },
    ];
    expect(calculateMorningReadiness(profile, baseVitals, [], now).color).toBe('GREEN');

    const yellowVitals: DailyVitalsRecord[] = [
      { date: '2026-12-23', rhr: 54 },
      { date: '2026-12-24', rhr: 54 },
      { date: '2026-12-25', rhr: 60 },
    ];
    expect(calculateMorningReadiness(profile, yellowVitals, [], now).color).toBe('YELLOW');

    const redVitals: DailyVitalsRecord[] = [
      { date: '2026-12-23', rhr: 52 },
      { date: '2026-12-24', rhr: 52 },
      { date: '2026-12-25', rhr: 65 },
    ];
    expect(calculateMorningReadiness(profile, redVitals, [], now).color).toBe('RED');

    const recentHard: ActivityRecord[] = [
      {
        id: 'act1',
        discipline: 'cycling',
        sportLabel: 'Ciclismo',
        title: 'Soglia',
        startTime: '2026-12-24T15:00:00Z',
        endTime: '2026-12-24T17:00:00Z',
        durationMinutes: 120,
        trimp: 185,
        trimpMethod: 'integral',
        source: 'health_connect',
      },
    ];
    expect(calculateMorningReadiness(profile, baseVitals, recentHard, now).color).toBe('YELLOW');
  });

  it('adapts Z4/Z5 cycling blocks to Z2 agile on YELLOW and Z1 mobility on RED', () => {
    const session: WorkoutSession = {
      id: 's1',
      discipline: 'cycling',
      title: 'Over-Under',
      durationMinutes: 60,
      estimatedTrimp: 150,
      intensity: 'high',
      targetZone: 'Z4',
      blocks: [
        { id: 'b1', type: 'work', label: 'Soglia', durationSeconds: 600, zone: 'Z4' },
        { id: 'b2', type: 'work', label: 'VO2', durationSeconds: 180, zone: 'Z5' },
      ],
    };

    const yellow = adaptWorkoutSessionForFatigue(
      session,
      { color: 'YELLOW', label: 'Giallo', reason: 'test', rhrDiff: 5, recentHighLoad28h: false },
      profile,
    );
    expect(yellow.isAdapted).toBe(true);
    expect(yellow.blocks.every((b) => b.zone === 'Z2')).toBe(true);

    const red = adaptWorkoutSessionForFatigue(
      session,
      { color: 'RED', label: 'Rosso', reason: 'test', rhrDiff: 9, recentHighLoad28h: false },
      profile,
    );
    expect(red.durationMinutes).toBe(20);
    expect(red.targetZone).toBe('Z1');
  });

  it('computes Execution Score between 10 and 100', () => {
    const zones = calculateKarvonenZones(profile, 'cycling');
    const z2Mid = Math.round((zones[1].minBpm + zones[1].maxBpm) / 2);
    const perfect = calculateWorkoutExecutionScore(
      { durationMinutes: 60, avgHr: z2Mid },
      { durationMinutes: 60, targetZone: 'Z2', discipline: 'cycling' },
      profile,
    );
    expect(perfect.score).toBe(100);

    const offTarget = calculateWorkoutExecutionScore(
      { durationMinutes: 20, avgHr: 180 },
      { durationMinutes: 60, targetZone: 'Z2', discipline: 'cycling' },
      profile,
    );
    expect(offTarget.score).toBeGreaterThanOrEqual(10);
    expect(offTarget.score).toBeLessThan(50);
  });
});
