import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { DailyVitalsRecord, SleepDayRecord, UserProfile, WeightEntry } from '../../types/domain';
import { computeSleepQualityScore } from '../native/healthConnect';
import type {
  ExternalBiometricsProvider,
  ExternalBiometricsResult,
  ProviderTestResult,
} from './types';

const GARMIN_API_BASE = 'https://personal.connectapi.garmin.com';
const TOKEN_ENDPOINT = `${GARMIN_API_BASE}/personalapitoken-service/personal-api/personal-api-key/token`;

interface CachedJwt {
  token: string;
  forApiKey: string;
  expiresAtMs: number;
}

let cachedJwt: CachedJwt | null = null;

interface HttpResult {
  status: number;
  data: unknown;
}

async function nativeAwareRequest(options: {
  method: 'GET' | 'POST';
  url: string;
  headers: Record<string, string>;
}): Promise<HttpResult> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.request({
      method: options.method,
      url: options.url,
      headers: options.headers,
      connectTimeout: 15_000,
      readTimeout: 20_000,
    });
    return { status: res.status, data: res.data };
  }

  const res = await fetch(options.url, {
    method: options.method,
    headers: options.headers,
  });
  const text = await res.text();
  let data: unknown = text;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: res.status, data };
}

export function extractBearerToken(data: unknown): { token: string; expiresInSec: number } | null {
  if (typeof data === 'string') {
    const trimmed = data.trim().replace(/^"|"$/g, '');
    if (trimmed.length > 20) {
      return { token: trimmed, expiresInSec: 23 * 3600 };
    }
    return null;
  }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const rawToken =
      obj.access_token ?? obj.accessToken ?? obj.token ?? obj.jwt ?? obj.bearerToken;
    if (typeof rawToken === 'string' && rawToken.trim().length > 20) {
      const exp =
        typeof obj.expires_in === 'number'
          ? obj.expires_in
          : typeof obj.expiresIn === 'number'
            ? obj.expiresIn
            : 23 * 3600;
      return { token: rawToken.trim(), expiresInSec: exp };
    }
  }
  return null;
}

async function getBearerToken(apiKey: string, forceRefresh = false): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Garmin Personal API Key mancante.');
  }

  const now = Date.now();
  if (
    !forceRefresh &&
    cachedJwt &&
    cachedJwt.forApiKey === cleanKey &&
    cachedJwt.expiresAtMs > now + 5 * 60 * 1000
  ) {
    return cachedJwt.token;
  }

  const res = await nativeAwareRequest({
    method: 'POST',
    url: TOKEN_ENDPOINT,
    headers: {
      Authorization: `ApiKey ${cleanKey}`,
      Accept: 'application/json, text/plain',
    },
  });

  if (res.status < 200 || res.status >= 300) {
    cachedJwt = null;
    if (res.status === 401 || res.status === 403) {
      throw new Error('Garmin Personal API Key non valida o scaduta (401/403).');
    }
    throw new Error(`Errore autenticazione Garmin (HTTP ${res.status}).`);
  }

  const parsed = extractBearerToken(res.data);
  if (!parsed) {
    throw new Error('Risposta token Garmin non riconosciuta.');
  }

  cachedJwt = {
    token: parsed.token,
    forApiKey: cleanKey,
    expiresAtMs: now + parsed.expiresInSec * 1000,
  };
  return parsed.token;
}

async function garminGet(apiKey: string, path: string): Promise<unknown> {
  let token = await getBearerToken(apiKey);
  let res = await nativeAwareRequest({
    method: 'GET',
    url: `${GARMIN_API_BASE}${path}`,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  // Transparently refresh token once on 401
  if (res.status === 401) {
    token = await getBearerToken(apiKey, true);
    res = await nativeAwareRequest({
      method: 'GET',
      url: `${GARMIN_API_BASE}${path}`,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Garmin GET ${path} -> HTTP ${res.status}`);
  }
  return res.data;
}

function asIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function asRecordList(payload: unknown, nestedKeys: string[] = []): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object');
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    for (const key of nestedKeys) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (x): x is Record<string, unknown> => !!x && typeof x === 'object',
        );
      }
    }
    return [obj];
  }
  return [];
}

function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function strDate(obj: Record<string, unknown>): string | null {
  const raw =
    obj.calendarDate ??
    obj.date ??
    obj.summaryDate ??
    obj.startTimeLocal ??
    obj.calendarDateLocal;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  if (typeof obj.timestampGMT === 'number' && obj.timestampGMT > 0) {
    return new Date(obj.timestampGMT).toISOString().slice(0, 10);
  }
  return null;
}

/**
 * Pure parsers exported for unit testing against Garmin Personal API payloads.
 */
export function parseGarminHrvPayload(payload: unknown): Map<string, number> {
  const out = new Map<string, number>();
  const rows = asRecordList(payload, ['hrvSummaries', 'summaries', 'dailyHrvSummaries']);
  for (const row of rows) {
    const summary =
      row.hrvSummary && typeof row.hrvSummary === 'object'
        ? (row.hrvSummary as Record<string, unknown>)
        : row;
    const date = strDate(summary) ?? strDate(row);
    const val = num(summary.lastNightAvg) ?? num(summary.hrvRmssd) ?? num(summary.weeklyAvg);
    if (date && val !== undefined && val > 0 && val < 250) {
      out.set(date, Math.round(val));
    }
  }
  return out;
}

export function parseGarminStressPayload(
  payload: unknown,
): Map<string, { avg: number; peak?: number }> {
  const out = new Map<string, { avg: number; peak?: number }>();
  const rows = asRecordList(payload, ['stressSummaries', 'dailyStress', 'values']);
  for (const row of rows) {
    const date = strDate(row);
    const valuesObj =
      row.values && typeof row.values === 'object' ? (row.values as Record<string, unknown>) : row;
    const avg =
      num(valuesObj.overallStressLevel) ??
      num(valuesObj.avgStressLevel) ??
      num(valuesObj.averageStressLevel) ??
      num(row.overallStressLevel) ??
      num(row.averageStressLevel);
    const peak = num(valuesObj.maxStressLevel) ?? num(row.maxStressLevel);
    if (date && avg !== undefined && avg >= 0 && avg <= 100) {
      out.set(date, {
        avg: Math.round(avg),
        peak: peak !== undefined && peak >= 0 && peak <= 100 ? Math.round(peak) : undefined,
      });
    }
  }
  return out;
}

function extractRespirationFromObj(obj: Record<string, unknown>): number | undefined {
  const nested =
    obj.respiration && typeof obj.respiration === 'object'
      ? (obj.respiration as Record<string, unknown>)
      : null;

  const candidates = [
    num(obj.avgWakingRespirationValue),
    num(obj.latestRespirationValue),
    num(obj.averageRespirationValue),
    num(obj.avgSleepRespirationValue),
    num(obj.avgRespirationValue),
    nested ? num(nested.avgValue) : undefined,
    nested ? num(nested.avgWakingRespirationValue) : undefined,
    nested ? num(nested.latestRespirationValue) : undefined,
    nested ? num(nested.averageRespirationValue) : undefined,
    nested ? num(nested.avgSleepRespirationValue) : undefined,
    nested ? num(nested.avgRespirationValue) : undefined,
  ];

  for (const val of candidates) {
    if (val !== undefined && val >= 6 && val <= 40) {
      return Number(val.toFixed(1));
    }
  }

  // Fallback: compute mean from respirationValuesArray [[ts, val], ...] if present
  const arrRaw = obj.respirationValuesArray ?? nested?.respirationValuesArray;
  if (Array.isArray(arrRaw)) {
    const vals = (arrRaw as unknown[])
      .map((pair) => (Array.isArray(pair) ? num(pair[1]) : undefined))
      .filter((v): v is number => v !== undefined && v >= 6 && v <= 40);
    if (vals.length > 0) {
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      return Number(avg.toFixed(1));
    }
  }

  const hi = num(obj.highestRespirationValue) ?? (nested ? num(nested.highestRespirationValue) : undefined);
  const lo = num(obj.lowestRespirationValue) ?? (nested ? num(nested.lowestRespirationValue) : undefined);
  if (hi !== undefined && lo !== undefined && hi >= 6 && lo >= 6 && hi <= 45) {
    return Number(((hi + lo) / 2).toFixed(1));
  }

  return undefined;
}

export function parseGarminRespirationPayload(payload: unknown): number | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const rows = asRecordList(payload, ['respirationSummaries', 'dailyRespiration']);
  for (const row of rows) {
    const val = extractRespirationFromObj(row);
    if (val !== undefined) return val;
  }
  return undefined;
}

export function parseGarminDailySummariesPayload(
  payload: unknown,
): Map<
  string,
  {
    rhr?: number;
    steps?: number;
    respiratoryRate?: number;
    spo2?: number;
    externalStressAvg?: number;
    externalStressPeak?: number;
  }
> {
  const out = new Map<
    string,
    {
      rhr?: number;
      steps?: number;
      respiratoryRate?: number;
      spo2?: number;
      externalStressAvg?: number;
      externalStressPeak?: number;
    }
  >();
  const rows = asRecordList(payload, ['dailySummaries', 'summaries', 'userDailySummaries']);
  for (const row of rows) {
    const date = strDate(row);
    if (!date) continue;
    const rhr = num(row.restingHeartRate) ?? num(row.restingHeartRateInBeatsPerMinute);
    const steps = num(row.totalSteps) ?? num(row.steps);
    const resp = extractRespirationFromObj(row);
    const spo2 =
      num(row.averageSpo2) ??
      num(row.averageSpO2) ??
      num(row.latestSpo2) ??
      num(row.latestSpO2);
    const stressAvg = num(row.averageStressLevel) ?? num(row.overallStressLevel);
    const stressPeak = num(row.maxStressLevel);

    out.set(date, {
      rhr: rhr && rhr >= 30 && rhr <= 120 ? Math.round(rhr) : undefined,
      steps: steps !== undefined && steps >= 0 ? Math.round(steps) : undefined,
      respiratoryRate: resp,
      spo2: spo2 && spo2 >= 70 && spo2 <= 100 ? Math.round(spo2) : undefined,
      externalStressAvg:
        stressAvg !== undefined && stressAvg >= 0 && stressAvg <= 100
          ? Math.round(stressAvg)
          : undefined,
      externalStressPeak:
        stressPeak !== undefined && stressPeak >= 0 && stressPeak <= 100
          ? Math.round(stressPeak)
          : undefined,
    });
  }
  return out;
}

export function parseGarminBodyBatteryPayload(
  payload: unknown,
): Map<string, { high: number; low: number }> {
  const out = new Map<string, { high: number; low: number }>();
  const rows = asRecordList(payload, ['bodyBatteryReports', 'reports']);
  for (const row of rows) {
    const date = strDate(row);
    if (!date) continue;
    let high = num(row.highestBodyBattery) ?? num(row.maxBodyBattery);
    let low = num(row.lowestBodyBattery) ?? num(row.minBodyBattery);

    if ((high === undefined || low === undefined) && Array.isArray(row.bodyBatteryValuesArray)) {
      const vals = (row.bodyBatteryValuesArray as unknown[])
        .map((pair) => (Array.isArray(pair) ? num(pair[1]) : undefined))
        .filter((v): v is number => v !== undefined && v >= 0 && v <= 100);
      if (vals.length > 0) {
        high = Math.max(...vals);
        low = Math.min(...vals);
      }
    }

    if (high !== undefined && low !== undefined) {
      out.set(date, { high: Math.round(high), low: Math.round(low) });
    }
  }
  return out;
}

export interface ParsedGarminSleepDay {
  sleep: SleepDayRecord;
  respiratoryRate?: number;
  spo2?: number;
}

export function parseGarminSleepPayload(payload: unknown): Map<string, ParsedGarminSleepDay> {
  const out = new Map<string, ParsedGarminSleepDay>();
  const rows = asRecordList(payload, ['dailySleepDTOs', 'sleepSummaries', 'dailySleep']);
  for (const row of rows) {
    const dto =
      row.dailySleepDTO && typeof row.dailySleepDTO === 'object'
        ? (row.dailySleepDTO as Record<string, unknown>)
        : row;
    const date = strDate(dto) ?? strDate(row);
    if (!date) continue;

    const sleepSec = num(dto.sleepTimeSeconds) ?? 0;
    const deepSec = num(dto.deepSleepSeconds) ?? 0;
    const remSec = num(dto.remSleepSeconds) ?? 0;
    const lightSec = num(dto.lightSleepSeconds) ?? 0;
    const awakeSec = num(dto.awakeSleepSeconds) ?? 0;

    const totalSec = sleepSec > 0 ? sleepSec + awakeSec : deepSec + remSec + lightSec + awakeSec;
    if (totalSec < 600) continue;

    const totalMinutes = Math.round(totalSec / 60);
    const deepMinutes = Math.round(deepSec / 60);
    const remMinutes = Math.round(remSec / 60);
    const lightMinutes = Math.round(lightSec / 60);
    const awakeMinutes = Math.round(awakeSec / 60);

    const garminScore =
      dto.sleepScores &&
      typeof dto.sleepScores === 'object' &&
      (dto.sleepScores as Record<string, unknown>).overall &&
      typeof (dto.sleepScores as Record<string, unknown>).overall === 'object'
        ? num(((dto.sleepScores as Record<string, unknown>).overall as Record<string, unknown>).value)
        : undefined;

    const sleepResp = extractRespirationFromObj(dto) ?? extractRespirationFromObj(row);
    const sleepSpo2 =
      num(dto.averageSpO2Value) ??
      num(dto.averageSpo2Value) ??
      num(row.averageSpO2Value);

    out.set(date, {
      sleep: {
        date,
        totalMinutes,
        deepMinutes,
        remMinutes,
        lightMinutes,
        awakeMinutes,
        qualityScore:
          garminScore !== undefined && garminScore >= 20 && garminScore <= 100
            ? Math.round(garminScore)
            : computeSleepQualityScore(totalMinutes, deepMinutes, remMinutes, awakeMinutes),
      },
      respiratoryRate: sleepResp,
      spo2:
        sleepSpo2 !== undefined && sleepSpo2 >= 70 && sleepSpo2 <= 100
          ? Math.round(sleepSpo2)
          : undefined,
    });
  }
  return out;
}

export function parseGarminWeightPayload(payload: unknown): WeightEntry[] {
  const byDate = new Map<string, WeightEntry>();
  const rows = asRecordList(payload, ['dailyWeightSummaries', 'dateWeightList', 'weights']);
  for (const row of rows) {
    const inner =
      row.latestWeight && typeof row.latestWeight === 'object'
        ? (row.latestWeight as Record<string, unknown>)
        : row;
    const date = strDate(row) ?? strDate(inner);
    const rawWeight = num(inner.weight) ?? num(row.weight);
    if (!date || rawWeight === undefined || rawWeight <= 0) continue;
    // Garmin weight APIs return grams (e.g. 72500); guard in case kg is returned
    const kg = rawWeight > 500 ? rawWeight / 1000 : rawWeight;
    const rounded = Math.round(kg * 10) / 10;
    if (rounded >= 30 && rounded <= 220) {
      byDate.set(date, { date, weightKg: rounded, source: 'garmin' });
    }
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

function build7DayChunks(daysCount: number, now = new Date()): Array<{ from: string; to: string }> {
  const clamped = Math.max(1, Math.min(28, daysCount));
  const chunks: Array<{ from: string; to: string }> = [];
  let remaining = clamped;
  let endOffset = 0;

  while (remaining > 0) {
    const span = Math.min(7, remaining);
    const toDate = new Date(now);
    toDate.setDate(now.getDate() - endOffset);
    const fromDate = new Date(toDate);
    fromDate.setDate(toDate.getDate() - (span - 1));
    chunks.unshift({ from: asIsoDate(fromDate), to: asIsoDate(toDate) });
    endOffset += span;
    remaining -= span;
  }
  return chunks;
}

export const garminPersonalApiProvider: ExternalBiometricsProvider = {
  id: 'garmin',
  label: 'Garmin Connect',

  isConfigured(profile: UserProfile): boolean {
    return Boolean(profile.garminPersonalApiKey && profile.garminPersonalApiKey.trim().length > 8);
  },

  async testConnection(apiKey: string): Promise<ProviderTestResult> {
    try {
      await getBearerToken(apiKey, true);
      const today = asIsoDate(new Date());
      try {
        await garminGet(apiKey, `/hrv-service/hrv/${today}`);
      } catch {
        // Token exchange succeeded even if today's HRV is not yet published
      }
      return {
        ok: true,
        message: 'Connessione Garmin Personal API verificata con successo.',
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Impossibile connettersi alla Garmin Personal API.',
      };
    }
  },

  async fetchLastDays(profile: UserProfile, daysCount = 14): Promise<ExternalBiometricsResult> {
    const apiKey = profile.garminPersonalApiKey?.trim() ?? '';
    if (!apiKey) {
      return {
        providerId: 'garmin',
        providerLabel: 'Garmin Connect',
        days: [],
        weights: [],
        fetchedAt: new Date().toISOString(),
        warnings: ['Garmin Personal API Key non configurata.'],
      };
    }

    // Ensure valid token upfront
    await getBearerToken(apiKey);

    const now = new Date();
    const chunks = build7DayChunks(daysCount, now);
    const fullFrom = chunks[0]?.from ?? asIsoDate(now);
    const fullTo = chunks[chunks.length - 1]?.to ?? asIsoDate(now);

    const byDate = new Map<string, DailyVitalsRecord>();
    const ensureDay = (date: string): DailyVitalsRecord => {
      let d = byDate.get(date);
      if (!d) {
        d = { date, dataSource: 'garmin' };
        byDate.set(date, d);
      }
      return d;
    };

    const warnings: string[] = [];
    const weightsByDate = new Map<string, WeightEntry>();

    // Query each 7-day chunk to stay safely within Garmin range limits
    for (const chunk of chunks) {
      const results = await Promise.allSettled([
        garminGet(apiKey, `/hrv-service/hrv/daily/${chunk.from}/${chunk.to}`),
        garminGet(apiKey, `/usersummary-service/stats/stress/daily/${chunk.from}/${chunk.to}`),
        garminGet(
          apiKey,
          `/usersummary-service/v2/dailysummaries?startDate=${chunk.from}&endDate=${chunk.to}`,
        ),
        garminGet(
          apiKey,
          `/wellness-service/wellness/bodyBattery/reports/daily?startDate=${chunk.from}&endDate=${chunk.to}`,
        ),
        garminGet(
          apiKey,
          `/sleep-service/sleep/dailySleep?startDate=${chunk.from}&endDate=${chunk.to}`,
        ),
      ]);

      const [hrvRes, stressRes, summaryRes, bbRes, sleepRes] = results;

      if (hrvRes.status === 'fulfilled') {
        for (const [date, hrv] of parseGarminHrvPayload(hrvRes.value)) {
          ensureDay(date).hrvRmssd = hrv;
        }
      } else {
        warnings.push(`HRV (${chunk.from}): non disponibile`);
      }

      if (stressRes.status === 'fulfilled') {
        for (const [date, st] of parseGarminStressPayload(stressRes.value)) {
          const day = ensureDay(date);
          day.externalStressAvg = st.avg;
          if (st.peak !== undefined) day.externalStressPeak = st.peak;
        }
      } else {
        warnings.push(`Stress (${chunk.from}): non disponibile`);
      }

      if (summaryRes.status === 'fulfilled') {
        for (const [date, s] of parseGarminDailySummariesPayload(summaryRes.value)) {
          const day = ensureDay(date);
          if (s.rhr !== undefined) day.rhr = s.rhr;
          if (s.steps !== undefined) day.steps = s.steps;
          if (s.respiratoryRate !== undefined) day.respiratoryRate = s.respiratoryRate;
          if (s.spo2 !== undefined) day.spo2 = s.spo2;
          if (day.externalStressAvg === undefined && s.externalStressAvg !== undefined) {
            day.externalStressAvg = s.externalStressAvg;
          }
          if (day.externalStressPeak === undefined && s.externalStressPeak !== undefined) {
            day.externalStressPeak = s.externalStressPeak;
          }
        }
      } else {
        warnings.push(`DailySummary (${chunk.from}): non disponibile`);
      }

      if (bbRes.status === 'fulfilled') {
        for (const [date, bb] of parseGarminBodyBatteryPayload(bbRes.value)) {
          const day = ensureDay(date);
          day.bodyBatteryHigh = bb.high;
          day.bodyBatteryLow = bb.low;
        }
      }

      if (sleepRes.status === 'fulfilled') {
        for (const [date, sl] of parseGarminSleepPayload(sleepRes.value)) {
          const day = ensureDay(date);
          day.sleep = sl.sleep;
          if (day.respiratoryRate === undefined && sl.respiratoryRate !== undefined) {
            day.respiratoryRate = sl.respiratoryRate;
          }
          if (day.spo2 === undefined && sl.spo2 !== undefined) {
            day.spo2 = sl.spo2;
          }
        }
      }
    }

    // SpO2, single-day usersummary, and dedicated respiration fallback for today & yesterday
    const recentDates = [0, 1, 2].map((offset) => {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      return asIsoDate(d);
    });

    const recentExtraCalls = await Promise.allSettled([
      ...recentDates.slice(0, 2).map((date) =>
        garminGet(apiKey, `/wellness-service/wellness/daily/spo2acclimation/${date}`).then(
          (data) => ({ kind: 'spo2' as const, date, data }),
        ),
      ),
      ...recentDates.map((date) =>
        garminGet(apiKey, `/usersummary-service/usersummary/daily?calendarDate=${date}`).then(
          (data) => ({ kind: 'daily' as const, date, data }),
        ),
      ),
      ...recentDates.slice(0, 2).map((date) =>
        garminGet(apiKey, `/wellness-service/wellness/daily/respiration/${date}`).then(
          (data) => ({ kind: 'resp' as const, date, data }),
        ),
      ),
    ]);

    for (const r of recentExtraCalls) {
      if (r.status !== 'fulfilled') continue;
      const { kind, date, data } = r.value;
      if (kind === 'spo2' && data && typeof data === 'object') {
        const obj = data as Record<string, unknown>;
        const val = num(obj.averageSpO2) ?? num(obj.averageSpo2) ?? num(obj.latestSpO2);
        if (val !== undefined && val >= 70 && val <= 100) {
          ensureDay(date).spo2 = Math.round(val);
        }
      } else if (kind === 'daily') {
        for (const [dKey, s] of parseGarminDailySummariesPayload(data)) {
          const day = ensureDay(dKey || date);
          if (day.rhr === undefined && s.rhr !== undefined) day.rhr = s.rhr;
          if (day.steps === undefined && s.steps !== undefined) day.steps = s.steps;
          if (s.respiratoryRate !== undefined) day.respiratoryRate = s.respiratoryRate;
          if (day.spo2 === undefined && s.spo2 !== undefined) day.spo2 = s.spo2;
          if (day.externalStressAvg === undefined && s.externalStressAvg !== undefined) {
            day.externalStressAvg = s.externalStressAvg;
          }
          if (day.externalStressPeak === undefined && s.externalStressPeak !== undefined) {
            day.externalStressPeak = s.externalStressPeak;
          }
        }
      } else if (kind === 'resp') {
        const respVal = parseGarminRespirationPayload(data);
        if (respVal !== undefined) {
          const day = ensureDay(date);
          if (day.respiratoryRate === undefined) {
            day.respiratoryRate = respVal;
          }
        }
      }
    }

    // Weight range (single call for the full window)
    try {
      const weightPayload = await garminGet(
        apiKey,
        `/weight-service/weight/range/${fullFrom}/${fullTo}`,
      );
      for (const w of parseGarminWeightPayload(weightPayload)) {
        weightsByDate.set(w.date, w);
      }
    } catch {
      warnings.push('Peso Garmin: non disponibile');
    }

    const days = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    const weights = Array.from(weightsByDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    return {
      providerId: 'garmin',
      providerLabel: 'Garmin Connect',
      days,
      weights,
      fetchedAt: new Date().toISOString(),
      warnings,
    };
  },
};
