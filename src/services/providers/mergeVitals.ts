import type { DailyVitalsRecord, SleepDayRecord, Vitals14dSnapshot } from '../../types/domain';

function hasRichSleepStages(sleep?: SleepDayRecord): boolean {
  if (!sleep) return false;
  return sleep.deepMinutes + sleep.remMinutes > 0;
}

function pickBetterSleep(
  base?: SleepDayRecord,
  incoming?: SleepDayRecord,
): SleepDayRecord | undefined {
  if (!base) return incoming;
  if (!incoming) return base;
  if (!hasRichSleepStages(base) && hasRichSleepStages(incoming)) return incoming;
  if (hasRichSleepStages(base) && !hasRichSleepStages(incoming)) return base;
  return incoming.totalMinutes >= base.totalMinutes ? incoming : base;
}

/**
 * Merges base vitals (e.g. Health Connect) with external wearable provider vitals (e.g. Garmin).
 * - External provider enriches HRV, respiratory rate, SpO2, native stress, and Body Battery.
 * - Base RHR and steps are kept if present, otherwise filled from external provider.
 * - Sleep picks whichever source has richer sleep stages (deep + REM).
 */
export function mergeVitalsSnapshots(
  baseDays: DailyVitalsRecord[],
  incomingDays: DailyVitalsRecord[],
  maxDays = 30,
): Vitals14dSnapshot {
  const byDate = new Map<string, DailyVitalsRecord>();

  for (const day of baseDays) {
    byDate.set(day.date, {
      ...day,
      dataSource: day.dataSource ?? 'health_connect',
    });
  }

  for (const inc of incomingDays) {
    const existing = byDate.get(inc.date);
    if (!existing) {
      byDate.set(inc.date, {
        ...inc,
        dataSource: inc.dataSource ?? 'garmin',
      });
      continue;
    }

    byDate.set(inc.date, {
      date: inc.date,
      rhr: existing.rhr ?? inc.rhr,
      hrvRmssd: inc.hrvRmssd ?? existing.hrvRmssd,
      spo2: inc.spo2 ?? existing.spo2,
      respiratoryRate: inc.respiratoryRate ?? existing.respiratoryRate,
      steps: existing.steps ?? inc.steps,
      sleep: pickBetterSleep(existing.sleep, inc.sleep),
      externalStressAvg: inc.externalStressAvg ?? existing.externalStressAvg,
      externalStressPeak: inc.externalStressPeak ?? existing.externalStressPeak,
      bodyBatteryHigh: inc.bodyBatteryHigh ?? existing.bodyBatteryHigh,
      bodyBatteryLow: inc.bodyBatteryLow ?? existing.bodyBatteryLow,
      dataSource: 'merged',
    });
  }

  const days = Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-maxDays);

  return {
    updatedAt: new Date().toISOString(),
    days,
    today: days[days.length - 1] ?? null,
  };
}
