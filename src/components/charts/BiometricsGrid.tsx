import { Capacitor } from '@capacitor/core';
import { AlertTriangle, Footprints, HeartPulse, MoonStar, Wind } from 'lucide-react';
import { useAppState } from '../../state/AppStateContext';

export function BiometricsGrid() {
  const { vitals } = useAppState();
  const days = vitals.days.slice(-14);
  const latest = vitals.today ?? days[days.length - 1];

  const findLatest = <K extends 'rhr' | 'hrvRmssd' | 'spo2' | 'respiratoryRate'>(
    key: K,
  ): { value: number | undefined; date: string | undefined } => {
    for (let i = days.length - 1; i >= 0; i--) {
      const val = days[i][key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        return { value: val, date: days[i].date };
      }
    }
    return { value: latest?.[key], date: latest?.date };
  };

  const latestRhr = findLatest('rhr');
  const latestHrv = findLatest('hrvRmssd');
  const latestSpo2 = findLatest('spo2');
  const latestResp = findLatest('respiratoryRate');

  const rhrValues = days.map((d) => d.rhr).filter((v): v is number => typeof v === 'number');
  const hrvValues = days.map((d) => d.hrvRmssd).filter((v): v is number => typeof v === 'number');
  const rhrAvg = rhrValues.length ? Math.round(rhrValues.reduce((a, b) => a + b, 0) / rhrValues.length) : null;
  const hrvAvg = hrvValues.length ? Math.round(hrvValues.reduce((a, b) => a + b, 0) / hrvValues.length) : null;

  const stepsValues = days.map((d) => d.steps ?? 0);
  const stepsAvg = stepsValues.length
    ? Math.round(stepsValues.reduce((a, b) => a + b, 0) / stepsValues.length)
    : 0;
  const maxSteps = Math.max(10000, ...stepsValues);

  const sleepDays = days.slice(-7);
  const maxSleep = Math.max(480, ...sleepDays.map((d) => d.sleep?.totalMinutes ?? 0));

  const spo2Alert = typeof latestSpo2.value === 'number' && latestSpo2.value < 95;
  const hasGarminData = days.some((d) => d.dataSource === 'garmin' || d.dataSource === 'merged');
  const nativeHealthLabel = Capacitor.getPlatform() === 'ios' ? 'Apple Salute' : 'Health Connect';
  const formatShortDate = (iso?: string) =>
    iso && iso !== latest?.date ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">Biometria 14 giorni</h2>
        <span className="text-[11px] text-zinc-500">
          {hasGarminData ? `${nativeHealthLabel} + Garmin` : nativeHealthLabel}
        </span>
      </div>

      {/* RHR & HRV */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-rose-400" />
            <span className="text-xs font-semibold text-zinc-200">RHR & HRV RMSSD</span>
          </div>
          <div className="flex gap-3 text-xs tabular-nums">
            <span className="text-rose-400">
              RHR <strong>{latestRhr.value ?? '--'}</strong> bpm {rhrAvg ? `(base ${rhrAvg})` : ''}
            </span>
            <span className="text-emerald-400">
              HRV <strong>{latestHrv.value ?? '--'}</strong> ms {hrvAvg ? `(base ${hrvAvg})` : ''}
            </span>
          </div>
        </div>
        <div className="flex h-20 items-end gap-1">
          {days.map((d) => {
            const hrvPct = d.hrvRmssd ? Math.min(100, Math.max(15, (d.hrvRmssd / 100) * 100)) : 12;
            const rhrPct = d.rhr ? Math.min(100, Math.max(15, ((d.rhr - 35) / 60) * 100)) : 12;
            return (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-0.5">
                <div className="flex h-16 w-full items-end justify-center gap-0.5">
                  <div
                    title={`${d.date} RHR: ${d.rhr ?? '--'} bpm`}
                    className="w-1.5 rounded-t bg-rose-500/80"
                    style={{ height: `${rhrPct}%` }}
                  />
                  <div
                    title={`${d.date} HRV: ${d.hrvRmssd ?? '--'} ms`}
                    className="w-1.5 rounded-t bg-emerald-400/90"
                    style={{ height: `${hrvPct}%` }}
                  />
                </div>
                <span className="text-[9px] text-zinc-500">{d.date.slice(8)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sonno a stadi */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MoonStar className="h-4 w-4 text-indigo-400" />
            <span className="text-xs font-semibold text-zinc-200">Sonno a Stadi (7gg)</span>
          </div>
          <span className="text-xs text-indigo-300 tabular-nums">
            Qualità <strong>{latest?.sleep?.qualityScore ?? '--'}</strong>/100
          </span>
        </div>

        <div className="flex h-24 items-end gap-2">
          {sleepDays.map((d) => {
            const s = d.sleep;
            const total = s?.totalMinutes ?? 0;
            const heightPct = total ? Math.max(12, (total / maxSleep) * 100) : 6;
            const deepPct = total ? ((s?.deepMinutes ?? 0) / total) * 100 : 0;
            const remPct = total ? ((s?.remMinutes ?? 0) / total) * 100 : 0;
            const lightPct = total ? ((s?.lightMinutes ?? 0) / total) * 100 : 0;
            const awakePct = total ? ((s?.awakeMinutes ?? 0) / total) * 100 : 0;

            return (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-20 w-full items-end">
                  <div
                    className="flex w-full flex-col overflow-hidden rounded-md bg-zinc-800"
                    style={{ height: `${heightPct}%` }}
                    title={`${d.date}: ${Math.round(total / 60 * 10) / 10}h (Q ${s?.qualityScore ?? '-'})`}
                  >
                    <div className="bg-amber-400/80" style={{ height: `${awakePct}%` }} />
                    <div className="bg-sky-400/75" style={{ height: `${lightPct}%` }} />
                    <div className="bg-violet-500/90" style={{ height: `${remPct}%` }} />
                    <div className="bg-indigo-600" style={{ height: `${deepPct}%` }} />
                  </div>
                </div>
                <span className="text-[10px] text-zinc-500">{d.date.slice(8)}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-3 text-[10px] text-zinc-400">
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-indigo-600" />Deep</span>
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-violet-500" />REM</span>
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-sky-400" />Light</span>
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-amber-400" />Awake</span>
        </div>
      </div>

      {/* Passi + SpO2 / RR */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Footprints className="h-4 w-4 text-teal-400" />
              <span className="text-xs font-semibold text-zinc-200">Passi (NEAT)</span>
            </div>
            <span className="text-[11px] text-zinc-400 tabular-nums">
              Media {stepsAvg.toLocaleString('it-IT')}
            </span>
          </div>
          <div className="relative flex h-16 items-end gap-1">
            {days.map((d) => {
              const pct = Math.max(8, ((d.steps ?? 0) / maxSteps) * 100);
              return (
                <div
                  key={d.date}
                  title={`${d.date}: ${(d.steps ?? 0).toLocaleString('it-IT')} passi`}
                  className="flex-1 rounded-t bg-teal-500/80"
                  style={{ height: `${pct}%` }}
                />
              );
            })}
          </div>
          <div className="mt-2 text-xs text-zinc-300 tabular-nums">
            Oggi: <strong>{(latest?.steps ?? 0).toLocaleString('it-IT')}</strong> passi
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-semibold text-zinc-200">SpO2 & Respiro</span>
            </div>
            {spo2Alert && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
                <AlertTriangle className="h-3 w-3" /> SpO2 &lt; 95%
              </span>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-zinc-950/70 p-2.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>SpO2</span>
                {formatShortDate(latestSpo2.date) && (
                  <span className="text-[10px] text-zinc-500">{formatShortDate(latestSpo2.date)}</span>
                )}
              </div>
              <div className="mt-0.5 text-xl font-bold tabular-nums text-cyan-400">
                {latestSpo2.value ?? '--'}%
              </div>
            </div>
            <div className="rounded-xl bg-zinc-950/70 p-2.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Freq. Resp.</span>
                {formatShortDate(latestResp.date) && (
                  <span className="text-[10px] text-zinc-500">{formatShortDate(latestResp.date)}</span>
                )}
              </div>
              <div className="mt-0.5 text-xl font-bold tabular-nums text-zinc-100">
                {latestResp.value ?? '--'}
                <span className="ml-0.5 text-xs font-normal text-zinc-400">rpm</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
