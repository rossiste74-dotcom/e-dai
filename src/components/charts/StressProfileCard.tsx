import { useMemo, useState } from 'react';
import { Activity, AlertTriangle } from 'lucide-react';
import { useAppState } from '../../state/AppStateContext';
import {
  buildDiurnalProfileBuckets,
  getStressTierBadge,
} from '../../services/engines/stressEngine';
import type { StressZone } from '../../types/stress';
import { cn } from '../../utils/cn';

type StressRange = '24h' | '7d' | '14d';

function zoneBarClass(zone: StressZone): string {
  switch (zone) {
    case 'rest':
      return 'bg-sky-400';
    case 'low':
      return 'bg-emerald-500';
    case 'medium':
      return 'bg-amber-400';
    case 'high':
      return 'bg-rose-500';
  }
}

export function StressProfileCard() {
  const { stress, vitals } = useAppState();
  const [range, setRange] = useState<StressRange>('24h');

  const vitalsByDate = useMemo(() => {
    const map = new Map<string, (typeof vitals.days)[number]>();
    for (const d of vitals.days) {
      map.set(d.date, d);
    }
    return map;
  }, [vitals.days]);

  const todayVitals = vitalsByDate.get(stress.today.date) ?? vitals.today;
  const garminStressToday = todayVitals?.externalStressAvg;
  const garminDeltaToday =
    garminStressToday !== undefined ? stress.today.avgScore - garminStressToday : null;

  const { buckets: recordedBuckets24h, lastRecordedHour } = useMemo(
    () => buildDiurnalProfileBuckets(stress.today),
    [stress.today],
  );

  const hourlySlots24h = useMemo(() => {
    const byHour = new Map<number, (typeof recordedBuckets24h)[number]>();
    for (const b of recordedBuckets24h) {
      const hh = Number(b.timestamp.slice(11, 13));
      if (Number.isFinite(hh) && hh >= 0 && hh < 24) {
        byHour.set(hh, b);
      }
    }
    return Array.from({ length: 24 }, (_, hour) => ({
      hour,
      bucket: byHour.get(hour) ?? null,
    }));
  }, [recordedBuckets24h]);

  const historyDays = useMemo(() => {
    const count = range === '7d' ? 7 : 14;
    return stress.history14d.slice(-count);
  }, [stress.history14d, range]);

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Profilo Stress</h2>
          <span className="rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
            {getStressTierBadge(stress.today.tier)}
          </span>
        </div>

        {/* Toggle 24h / 7gg / 14gg */}
        <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]">
          {(['24h', '7d', '14d'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={cn(
                'rounded-lg px-2 py-0.5 font-semibold transition',
                range === r
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200',
              )}
            >
              {r === '24h' ? '24h' : r === '7d' ? '7gg' : '14gg'}
            </button>
          ))}
        </div>
      </div>

      {/* Chart area */}
      {range === '24h' ? (
        <div>
          <div className="relative flex h-28 items-end gap-[2px] rounded-xl bg-zinc-950/60 px-1.5 pt-3 pb-1">
            {hourlySlots24h.map(({ hour, bucket }) => (
              <div
                key={hour}
                title={
                  bucket
                    ? `${String(hour).padStart(2, '0')}:00 • Stress ${bucket.score}${bucket.isSleepWindow ? ' (Sonno)' : ''}`
                    : `${String(hour).padStart(2, '0')}:00 • Non ancora registrato`
                }
                className={cn(
                  'relative flex h-full flex-1 items-end rounded-sm',
                  bucket?.isSleepWindow && 'bg-indigo-500/15',
                )}
              >
                {bucket ? (
                  <div
                    className={cn('w-full rounded-t-sm transition-all', zoneBarClass(bucket.zone))}
                    style={{ height: `${Math.max(6, bucket.score)}%` }}
                  />
                ) : (
                  <div className="h-[2px] w-full rounded-full bg-zinc-800/60" />
                )}
                {hour % 6 === 0 && (
                  <span className="pointer-events-none absolute -bottom-4 left-0 text-[9px] text-zinc-500">
                    {String(hour).padStart(2, '0')}h
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 tabular-nums">
            <span>Fino alle <strong className="text-zinc-200">{String(lastRecordedHour).padStart(2, '0')}:00</strong></span>
            <span>e-Dai: <strong className="text-zinc-200">{stress.today.avgScore}</strong></span>
            <span>Picco: <strong className="text-zinc-200">{stress.today.peakScore}</strong></span>
            {stress.today.overnightScore !== undefined && (
              <span>Notte: <strong className="text-sky-400">{stress.today.overnightScore}</strong></span>
            )}
          </div>

          {garminStressToday !== undefined && garminDeltaToday !== null && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-[11px] tabular-nums">
              <span className="font-semibold text-sky-300">Confronto Garmin</span>
              <div className="flex flex-wrap items-center gap-3 text-zinc-300">
                <span>
                  e-Dai <strong className="text-zinc-100">{stress.today.avgScore}</strong>
                </span>
                <span>
                  Garmin <strong className="text-sky-300">{garminStressToday}</strong>
                  {todayVitals?.externalStressPeak !== undefined && (
                    <span className="text-zinc-400"> (max {todayVitals.externalStressPeak})</span>
                  )}
                </span>
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 font-semibold',
                    Math.abs(garminDeltaToday) <= 10
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : Math.abs(garminDeltaToday) <= 20
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-rose-500/15 text-rose-300',
                  )}
                >
                  Δ {garminDeltaToday > 0 ? `+${garminDeltaToday}` : garminDeltaToday} pt
                </span>
                {todayVitals?.bodyBatteryLow !== undefined &&
                  todayVitals?.bodyBatteryHigh !== undefined && (
                    <span className="text-zinc-400">
                      BB <strong className="text-zinc-200">{todayVitals.bodyBatteryLow}–{todayVitals.bodyBatteryHigh}</strong>
                    </span>
                  )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>
          <div className="flex h-32 items-end gap-1.5 rounded-xl bg-zinc-950/60 px-2 pt-3 pb-1">
            {historyDays.map((d) => {
              const total = Math.max(
                1,
                d.restMinutes + d.lowMinutes + d.mediumMinutes + d.highMinutes,
              );
              const restPct = (d.restMinutes / total) * 100;
              const lowPct = (d.lowMinutes / total) * 100;
              const medPct = (d.mediumMinutes / total) * 100;
              const highPct = (d.highMinutes / total) * 100;
              const garminAvg = vitalsByDate.get(d.date)?.externalStressAvg;
              return (
                <div
                  key={d.date}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-0.5"
                  title={`${d.date}: e-Dai ${d.avgScore}${garminAvg !== undefined ? ` | Garmin ${garminAvg}` : ''} (Picco ${d.peakScore})`}
                >
                  <span className="text-[9px] font-semibold text-zinc-400 tabular-nums">
                    {d.avgScore}
                  </span>
                  {garminAvg !== undefined && (
                    <span className="text-[8px] font-semibold text-sky-400 tabular-nums">
                      G:{garminAvg}
                    </span>
                  )}
                  <div className="flex h-20 w-full flex-col overflow-hidden rounded-md bg-zinc-800">
                    <div className="bg-rose-500" style={{ height: `${highPct}%` }} />
                    <div className="bg-amber-400" style={{ height: `${medPct}%` }} />
                    <div className="bg-emerald-500" style={{ height: `${lowPct}%` }} />
                    <div className="bg-sky-400" style={{ height: `${restPct}%` }} />
                  </div>
                  <span className="text-[9px] text-zinc-500">{d.date.slice(8)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Legenda fasce Garmin-style */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-400">
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-sky-400" />Riposo (0–25)</span>
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-emerald-500" />Basso (26–50)</span>
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-amber-400" />Medio (51–75)</span>
        <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-rose-500" />Alto (76–100)</span>
      </div>

      {/* Banner di spiegazione azionabile */}
      <div
        className={cn(
          'flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
          stress.alertFlag === 'illness_risk'
            ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            : stress.today.avgScore > 75
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              : 'border-zinc-800 bg-zinc-950/70 text-zinc-300',
        )}
      >
        {stress.alertFlag === 'illness_risk' && (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
        )}
        <p>{stress.explanation}</p>
      </div>
    </section>
  );
}
