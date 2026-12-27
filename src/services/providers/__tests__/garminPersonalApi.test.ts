import { describe, expect, it } from 'vitest';
import {
  extractBearerToken,
  parseGarminBodyBatteryPayload,
  parseGarminDailySummariesPayload,
  parseGarminHrvPayload,
  parseGarminRespirationPayload,
  parseGarminSleepPayload,
  parseGarminStressPayload,
  parseGarminWeightPayload,
} from '../garminPersonalApi';
import { mergeVitalsSnapshots } from '../mergeVitals';
import type { DailyVitalsRecord } from '../../../types/domain';

describe('Garmin Personal API parsers', () => {
  it('extracts bearer token from JSON or raw JWT string', () => {
    const fromJson = extractBearerToken({
      access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.token',
      expires_in: 86400,
    });
    expect(fromJson?.token).toContain('eyJhbGci');
    expect(fromJson?.expiresInSec).toBe(86400);

    const fromString = extractBearerToken('"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.raw.token"');
    expect(fromString?.token).toBe('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.raw.token');
  });

  it('parses HRV, stress, daily summaries, body battery, sleep, and weight in grams', () => {
    const hrv = parseGarminHrvPayload({
      hrvSummaries: [{ calendarDate: '2026-12-25', lastNightAvg: 61.4 }],
    });
    expect(hrv.get('2026-12-25')).toBe(61);

    const stress = parseGarminStressPayload([
      { calendarDate: '2026-12-25', values: { overallStressLevel: 34, maxStressLevel: 72 } },
    ]);
    expect(stress.get('2026-12-25')).toEqual({ avg: 34, peak: 72 });

    const summaries = parseGarminDailySummariesPayload([
      {
        calendarDate: '2026-12-25',
        restingHeartRate: 52,
        totalSteps: 9420,
        avgWakingRespirationValue: 14.3,
        averageSpo2: 97.6,
      },
    ]);
    expect(summaries.get('2026-12-25')).toMatchObject({
      rhr: 52,
      steps: 9420,
      respiratoryRate: 14.3,
      spo2: 98,
    });

    const bb = parseGarminBodyBatteryPayload([
      { calendarDate: '2026-12-25', highestBodyBattery: 88, lowestBodyBattery: 24 },
    ]);
    expect(bb.get('2026-12-25')).toEqual({ high: 88, low: 24 });

    const sleep = parseGarminSleepPayload([
      {
        dailySleepDTO: {
          calendarDate: '2026-12-25',
          sleepTimeSeconds: 25200,
          deepSleepSeconds: 5400,
          remSleepSeconds: 5400,
          lightSleepSeconds: 14400,
          awakeSleepSeconds: 1200,
          averageRespirationValue: 13.8,
          averageSpO2Value: 97,
          sleepScores: { overall: { value: 84 } },
        },
      },
    ]);
    expect(sleep.get('2026-12-25')).toMatchObject({
      sleep: {
        totalMinutes: 440,
        deepMinutes: 90,
        remMinutes: 90,
        qualityScore: 84,
      },
      respiratoryRate: 13.8,
      spo2: 97,
    });

    const nestedSummary = parseGarminDailySummariesPayload([
      {
        calendarDate: '2026-12-26',
        respiration: { avgValue: 14.6 },
      },
    ]);
    expect(nestedSummary.get('2026-12-26')?.respiratoryRate).toBe(14.6);

    const respArray = parseGarminRespirationPayload({
      respirationValuesArray: [
        [1700000000000, 14],
        [1700000120000, 16],
      ],
    });
    expect(respArray).toBe(15);

    const weights = parseGarminWeightPayload({
      dailyWeightSummaries: [
        { summaryDate: '2026-12-25', latestWeight: { weight: 71800 } },
      ],
    });
    expect(weights).toEqual([{ date: '2026-12-25', weightKg: 71.8, source: 'garmin' }]);
  });
});

describe('mergeVitalsSnapshots', () => {
  it('enriches Health Connect vitals with Garmin HRV, respiration, SpO2, native stress, and Body Battery', () => {
    const hc: DailyVitalsRecord[] = [
      {
        date: '2026-12-25',
        rhr: 53,
        steps: 8500,
      },
    ];
    const garmin: DailyVitalsRecord[] = [
      {
        date: '2026-12-25',
        rhr: 54,
        hrvRmssd: 62,
        respiratoryRate: 14.1,
        spo2: 98,
        externalStressAvg: 32,
        externalStressPeak: 68,
        bodyBatteryHigh: 85,
        bodyBatteryLow: 22,
        dataSource: 'garmin',
      },
    ];

    const merged = mergeVitalsSnapshots(hc, garmin);
    expect(merged.days).toHaveLength(1);
    expect(merged.today).toMatchObject({
      date: '2026-12-25',
      rhr: 53, // keeps Health Connect RHR
      steps: 8500,
      hrvRmssd: 62, // enriched by Garmin
      respiratoryRate: 14.1,
      spo2: 98,
      externalStressAvg: 32,
      externalStressPeak: 68,
      bodyBatteryHigh: 85,
      bodyBatteryLow: 22,
      dataSource: 'merged',
    });
  });
});
