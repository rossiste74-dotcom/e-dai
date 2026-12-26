import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BatteryCharging,
  Flame,
  Minus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAppState } from '../../state/AppStateContext';
import {
  classifyStressZone,
  getStressTierBadge,
  getStressZoneLabel,
} from '../../services/engines/stressEngine';
import { cn } from '../../utils/cn';

export function BatteryHeroCard() {
  const {
    battery,
    readiness,
    stress,
    isSyncingHealth,
    syncHealthConnect,
    syncError,
    garminSyncNotice,
  } = useAppState();

  const recoveryColor =
    battery.batteryStatus === 'OPTIMAL'
      ? 'text-emerald-400'
      : battery.batteryStatus === 'MODERATE'
        ? 'text-amber-400'
        : 'text-rose-400';

  const recoveryBar =
    battery.batteryStatus === 'OPTIMAL'
      ? 'bg-emerald-500'
      : battery.batteryStatus === 'MODERATE'
        ? 'bg-amber-400'
        : 'bg-rose-500';

  const readinessBanner =
    readiness.color === 'GREEN'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : readiness.color === 'YELLOW'
        ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-300';

  const stressZone = classifyStressZone(stress.today.avgScore);
  const stressColor =
    stressZone === 'rest'
      ? 'text-sky-400'
      : stressZone === 'low'
        ? 'text-emerald-400'
        : stressZone === 'medium'
          ? 'text-amber-400'
          : 'text-rose-400';

  const stressBar =
    stressZone === 'rest'
      ? 'bg-sky-400'
      : stressZone === 'low'
        ? 'bg-emerald-500'
        : stressZone === 'medium'
          ? 'bg-amber-400'
          : 'bg-rose-500';

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Batteria Biologica
          </h1>
          <p className="text-xs text-zinc-500">{battery.summary}</p>
        </div>
        <button
          type="button"
          onClick={() => void syncHealthConnect(true)}
          disabled={isSyncingHealth}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isSyncingHealth && 'animate-spin')} />
          Sync
        </button>
      </div>

      {syncError && (
        <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          {syncError}
        </div>
      )}

      {garminSyncNotice && (
        <div className="mb-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-300">
          {garminSyncNotice}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {/* Batteria Recupero */}
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Recupero</span>
            <BatteryCharging className={cn('h-4 w-4', recoveryColor)} />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className={cn('text-3xl font-extrabold tabular-nums', recoveryColor)}>
              {battery.recoveryScore}%
            </span>
            <span className="text-[10px] font-medium text-zinc-500">
              TR {battery.trainingReadinessScore}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className={cn('h-full rounded-full transition-all duration-500', recoveryBar)}
              style={{ width: `${battery.recoveryScore}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
            <span>ACWR {battery.acwr}</span>
            <span>Max {battery.suggestedMaxZone}</span>
          </div>
        </div>

        {/* Batteria / Livello Allenamento */}
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Allenamento</span>
            <Flame className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold tabular-nums text-sky-400">
              {battery.trainingLevelScore}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-500"
              style={{ width: `${battery.trainingLevelScore}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
            <span className="truncate font-medium text-zinc-300">{battery.reactivityLabel}</span>
            <span>{battery.trimp14d} T14</span>
          </div>
        </div>
      </div>

      {/* Mini-widget Stress SNA (Stile Garmin Connect) */}
      <div className="mt-3 rounded-xl border border-zinc-800/90 bg-zinc-950/70 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className={cn('h-4 w-4', stressColor)} />
            <span className="text-xs font-semibold text-zinc-200">Stress SNA</span>
            <span className="rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
              {getStressTierBadge(stress.today.tier)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className={cn('text-sm font-extrabold tabular-nums', stressColor)}>
              {stress.today.avgScore}
              <span className="ml-1 text-xs font-semibold">
                {getStressZoneLabel(stressZone)}
              </span>
            </span>
            <span
              title={`Media 7gg: ${stress.avg7d}`}
              className={cn(
                'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                stress.trendDeltaVs7d > 3
                  ? 'bg-rose-500/15 text-rose-400'
                  : stress.trendDeltaVs7d < -3
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-zinc-800 text-zinc-400',
              )}
            >
              {stress.trendDeltaVs7d > 3 ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : stress.trendDeltaVs7d < -3 ? (
                <ArrowDownRight className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              {stress.trendDeltaVs7d > 0 ? `+${stress.trendDeltaVs7d}` : stress.trendDeltaVs7d}
            </span>
          </div>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className={cn('h-full rounded-full transition-all duration-500', stressBar)}
            style={{ width: `${Math.max(4, stress.today.avgScore)}%` }}
          />
        </div>
      </div>

      {/* Semaforo Mattutino */}
      <div className={cn('mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs', readinessBanner)}>
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <div className="min-w-0">
          <span className="font-semibold">{readiness.label}: </span>
          <span>{readiness.reason}</span>
        </div>
      </div>
    </section>
  );
}
