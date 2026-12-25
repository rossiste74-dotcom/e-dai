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
  const { stress } = useAppState();
  const [range, setRange] = useState<StressRange>('24h');

  const buckets24h = useMemo(
    () => buildDiurnalProfileBuckets(stress.today),
    [stress.today],
  );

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
            {buckets24h.map((b, idx) => (
              <div
                key={b.timestamp}
                title={`${b.timestamp.slice(11, 16)} • Stress ${b.score}${b.isSleepWindow ? ' (Sonno)' : ''}`}
                className={cn(
                  'relative flex h-full flex-1 items-end rounded-sm',
                  b.isSleepWindow && 'bg-indigo-500/15',
                )}
              >
                <div
                  className={cn('w-full rounded-t-sm transition-all', zoneBarClass(b.zone))}
                  style={{ height: `${Math.max(6, b.score)}%` }}
                />
                {idx % 6 === 0 && (
                  <span className="pointer-events-none absolute -bottom-4 left-0 text-[9px] text-zinc-500">
                    {String(idx).padStart(2, '0')}h
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
            <span>Media 24h: <strong className="text-zinc-200">{stress.today.avgScore}</strong></span>
            <span>Picco: <strong className="text-zinc-200">{stress.today.peakScore}</strong></span>
            {stress.today.overnightScore !== undefined && (
              <span>Notte: <strong className="text-sky-400">{stress.today.overnightScore}</strong></span>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex h-28 items-end gap-1.5 rounded-xl bg-zinc-950/60 px-2 pt-3 pb-1">
            {historyDays.map((d) => {
              const total = Math.max(
                1,
                d.restMinutes + d.lowMinutes + d.mediumMinutes + d.highMinutes,
              );
              const restPct = (d.restMinutes / total) * 100;
              const lowPct = (d.lowMinutes / total) * 100;
              const medPct = (d.mediumMinutes / total) * 100;
              const highPct = (d.highMinutes / total) * 100;
              return (
                <div
                  key={d.date}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                  title={`${d.date}: Media ${d.avgScore} (Picco ${d.peakScore})`}
                >
                  <span className="text-[9px] font-semibold text-zinc-400 tabular-nums">
                    {d.avgScore}
                  </span>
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
