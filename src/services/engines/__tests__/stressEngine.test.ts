import { describe, expect, it } from 'vitest';
import {
  buildDiurnalProfileBuckets,
  buildStressAnalysis14d,
  calculateDailyStress,
  classifyStressZone,
  computeStressBaseline,
  detectIllnessOrOverreaching,
  mapRawStressToScore,
} from '../stressEngine';
import type { ActivityRecord, DailyVitalsRecord } from '../../../types/domain';

describe('stressEngine (Garmin-style ANS Stress)', () => {
  it('maps stress zones accurately (0-25, 26-50, 51-75, 76-100)', () => {
    expect(classifyStressZone(18)).toBe('rest');
    expect(classifyStressZone(42)).toBe('low');
    expect(classifyStressZone(65)).toBe('medium');
    expect(classifyStressZone(84)).toBe('high');
  });

  it('computes 14d baseline with minimum sigma floors', () => {
    const flatVitals: DailyVitalsRecord[] = [
      { date: '2026-12-20', rhr: 54, hrvRmssd: 60, respiratoryRate: 14 },
      { date: '2026-12-21', rhr: 54, hrvRmssd: 60, respiratoryRate: 14 },
    ];
    const base = computeStressBaseline(flatVitals, 55);
    expect(base.hrvMean).toBe(60);
    expect(base.hrvStd).toBe(4); // floor 4 ms
    expect(base.rhrMean).toBe(54);
    expect(base.rhrStd).toBe(2); // floor 2 bpm
  });

  it('supports Tier 1 intraday windows, Tier 2 daily HRV+RHR, and Tier 3 proxy fallback', () => {
    const vitals: DailyVitalsRecord[] = [
      { date: '2026-12-22', rhr: 54, hrvRmssd: 65, respiratoryRate: 14 },
      { date: '2026-12-23', rhr: 54, hrvRmssd: 64, respiratoryRate: 14 },
      { date: '2026-12-24', rhr: 55, hrvRmssd: 66, respiratoryRate: 14 },
    ];
    const baseline = computeStressBaseline(vitals, 54);

    // Tier 1 intraday
    const t1 = calculateDailyStress({
      day: { date: '2026-12-25', rhr: 55, hrvRmssd: 62 },
      baseline,
      intradaySamples: [
        { timestamp: '2026-12-25T02:00:00Z', durationMinutes: 30, hrBpm: 50, hrvRmssd: 75, isSleepWindow: true },
        { timestamp: '2026-12-25T04:00:00Z', durationMinutes: 30, hrBpm: 51, hrvRmssd: 72, isSleepWindow: true },
        { timestamp: '2026-12-25T11:00:00Z', durationMinutes: 30, hrBpm: 62, hrvRmssd: 45 },
        { timestamp: '2026-12-25T15:00:00Z', durationMinutes: 30, hrBpm: 66, hrvRmssd: 40 },
      ],
    });
    expect(t1.tier).toBe('tier1_intraday');
    expect(t1.buckets?.length).toBe(4);
    expect(t1.overnightScore).toBeDefined();
    expect(t1.overnightScore!).toBeLessThan(t1.peakScore);

    // Tier 2 daily (missing RR -> dynamic weight renormalization)
    const t2 = calculateDailyStress({
      day: { date: '2026-12-25', rhr: 61, hrvRmssd: 42 },
      baseline,
    });
    expect(t2.tier).toBe('tier2_daily');
    expect(t2.avgScore).toBeGreaterThan(70);

    // Tier 3 proxy (no HRV at all, only RHR + TRIMP)
    const hardActs: ActivityRecord[] = [
      {
        id: 'a1',
        discipline: 'cycling',
        sportLabel: 'Ciclismo',
        title: 'Lungo duro',
        startTime: '2026-12-24T08:00:00Z',
        endTime: '2026-12-24T12:00:00Z',
        durationMinutes: 240,
        trimp: 310,
        trimpMethod: 'integral',
        source: 'health_connect',
      },
    ];
    const noHrvBase = computeStressBaseline([{ date: '2026-12-23', rhr: 54 }], 54);
    const t3 = calculateDailyStress({
      day: { date: '2026-12-25', rhr: 60 },
      baseline: noHrvBase,
      activities: hardActs,
    });
    expect(t3.tier).toBe('tier3_proxy');
    expect(t3.avgScore).toBeGreaterThan(60);
  });

  it('triggers illness_risk alert on 3 consecutive days >= 70 with low HRV and high RR', () => {
    const vitals: DailyVitalsRecord[] = [
      { date: '2026-12-15', rhr: 54, hrvRmssd: 68, respiratoryRate: 14.0 },
      { date: '2026-12-16', rhr: 54, hrvRmssd: 66, respiratoryRate: 14.1 },
      { date: '2026-12-17', rhr: 53, hrvRmssd: 70, respiratoryRate: 13.9 },
      { date: '2026-12-18', rhr: 54, hrvRmssd: 67, respiratoryRate: 14.0 },
      { date: '2026-12-19', rhr: 55, hrvRmssd: 65, respiratoryRate: 14.2 },
      { date: '2026-12-20', rhr: 54, hrvRmssd: 66, respiratoryRate: 14.0 },
      { date: '2026-12-21', rhr: 54, hrvRmssd: 68, respiratoryRate: 14.0 },
      { date: '2026-12-22', rhr: 54, hrvRmssd: 67, respiratoryRate: 14.0 },
      // 3 consecutive high stress days
      { date: '2026-12-23', rhr: 62, hrvRmssd: 42, respiratoryRate: 16.5 },
      { date: '2026-12-24', rhr: 63, hrvRmssd: 40, respiratoryRate: 16.8 },
      { date: '2026-12-25', rhr: 64, hrvRmssd: 38, respiratoryRate: 17.2 },
    ];

    const analysis = buildStressAnalysis14d({
      vitals14d: vitals,
      activities: [],
      fallbackRestingHr: 54,
    });
    expect(analysis.alertFlag).toBe('illness_risk');
    expect(analysis.today.avgScore).toBeGreaterThanOrEqual(70);

    const baseline = computeStressBaseline(vitals, 54);
    expect(detectIllnessOrOverreaching(analysis.history14d, vitals, baseline)).toBe('illness_risk');
    expect(mapRawStressToScore(0.35)).toBe(50);
  });

  it('caps 24h diurnal profile at the current recorded hour for today without future hours', () => {
    const now = new Date(2026, 11, 26, 12, 26, 0); // 2026-12-26 12:26 local
    const todaySummary = {
      date: '2026-12-26',
      avgScore: 38,
      peakScore: 56,
      restMinutes: 400,
      lowMinutes: 700,
      mediumMinutes: 300,
      highMinutes: 40,
      overnightScore: 22,
      tier: 'tier2_daily' as const,
      alertFlag: 'none' as const,
    };

    const res = buildDiurnalProfileBuckets(todaySummary, now);
    expect(res.lastRecordedHour).toBe(12);
    expect(res.buckets).toHaveLength(13); // 00:00..12:00
    expect(res.buckets[res.buckets.length - 1].timestamp).toBe('2026-12-26T12:00:00');

    const pastRes = buildDiurnalProfileBuckets({ ...todaySummary, date: '2026-12-25' }, now);
    expect(pastRes.lastRecordedHour).toBe(23);
    expect(pastRes.buckets).toHaveLength(24);
  });
});
