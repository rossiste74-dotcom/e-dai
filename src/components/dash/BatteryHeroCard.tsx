import { useMemo } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BatteryCharging,
  Flame,
  Minus,
  ShieldCheck,
} from 'lucide-react';
import { useAppState } from '../../state/AppStateContext';
import {
  classifyStressZone,
  getStressTierBadge,
  getStressZoneLabel,
} from '../../services/engines/stressEngine';
import { buildBatteryTimeline24h } from '../../services/engines/coachEngine';
import { cn } from '../../utils/cn';

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${cx} ${((prev.y + curr.y) / 2).toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function BatteryHeroCard() {
  const {
    profile,
    vitals,
    activities,
    battery,
    readiness,
    stress,
    syncError,
    garminSyncNotice,
  } = useAppState();

  const timeline24h = useMemo(
    () => buildBatteryTimeline24h(profile, vitals.days, activities, stress.history14d),
    [profile, vitals.days, activities, stress.history14d],
  );

  const recoveryColor =
    battery.batteryStatus === 'OPTIMAL'
      ? 'text-emerald-400'
      : battery.batteryStatus === 'MODERATE'
        ? 'text-amber-400'
        : 'text-rose-400';

  const recoveryStroke =
    battery.batteryStatus === 'OPTIMAL'
      ? '#10b981'
      : battery.batteryStatus === 'MODERATE'
        ? '#fbbf24'
        : '#f43f5e';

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

  // SVG chart geometry
  const W = 320;
  const H = 112;
  const padL = 26;
  const padR = 10;
  const padT = 10;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (i: number) =>
    padL + (timeline24h.length > 1 ? (i / (timeline24h.length - 1)) * plotW : plotW);
  const toY = (val: number) => padT + ((100 - Math.max(0, Math.min(100, val))) / 100) * plotH;

  const recoveryCoords = timeline24h.map((p, i) => ({ x: toX(i), y: toY(p.recoveryScore) }));
  const trainingCoords = timeline24h.map((p, i) => ({ x: toX(i), y: toY(p.trainingLevelScore) }));

  const recoveryLine = buildSmoothPath(recoveryCoords);
  const trainingLine = buildSmoothPath(trainingCoords);
  const recoveryArea =
    recoveryCoords.length > 1
      ? `${recoveryLine} L ${recoveryCoords[recoveryCoords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${recoveryCoords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';
  const trainingArea =
    trainingCoords.length > 1
      ? `${trainingLine} L ${trainingCoords[trainingCoords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${trainingCoords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  // Compute contiguous night-band rects (23:00 - 06:59)
  const nightBands: Array<{ x1: number; x2: number }> = [];
  let bandStart: number | null = null;
  for (let i = 0; i < timeline24h.length; i++) {
    if (timeline24h[i].isNight && bandStart === null) {
      bandStart = i;
    } else if (!timeline24h[i].isNight && bandStart !== null) {
      nightBands.push({ x1: toX(bandStart), x2: toX(i - 1) });
      bandStart = null;
    }
  }
  if (bandStart !== null) {
    nightBands.push({ x1: toX(bandStart), x2: toX(timeline24h.length - 1) });
  }

  const lastRec = recoveryCoords[recoveryCoords.length - 1];
  const lastTrn = trainingCoords[trainingCoords.length - 1];
  const tickIndices = [0, 6, 12, 18, 24].filter((idx) => idx < timeline24h.length);

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-sm">
      <div className="mb-3">
        <h1 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Batteria Biologica
        </h1>
        <p className="text-xs text-zinc-500">{battery.summary}</p>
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

      {/* Grafico unificato 24h Recupero + Allenamento */}
      <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-3">
        {/* Header KPI compatti */}
        <div className="mb-2.5 grid grid-cols-2 gap-2.5">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
              <BatteryCharging className={cn('h-3.5 w-3.5', recoveryColor)} />
              <span>Recupero</span>
              <span className="ml-auto text-[10px] text-zinc-500 tabular-nums">
                TR {battery.trainingReadinessScore}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className={cn('text-2xl font-extrabold tabular-nums', recoveryColor)}>
                {battery.recoveryScore}%
              </span>
              <span className="text-[10px] text-zinc-400 tabular-nums">
                ACWR {battery.acwr} · Max {battery.suggestedMaxZone}
              </span>
            </div>
          </div>

          <div className="flex flex-col border-l border-zinc-800/80 pl-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
              <Flame className="h-3.5 w-3.5 text-sky-400" />
              <span>Allenamento</span>
              <span className="ml-auto text-[10px] text-zinc-500 tabular-nums">
                {battery.trimp14d} T14
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tabular-nums text-sky-400">
                {battery.trainingLevelScore}%
              </span>
              <span className="truncate text-[10px] font-medium text-zinc-400">
                {battery.reactivityLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Curva 24h SVG */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-28 w-full overflow-visible"
          role="img"
          aria-label="Andamento 24 ore di Recupero e Allenamento"
        >
          <defs>
            <linearGradient id="edaiRecoveryFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={recoveryStroke} stopOpacity="0.28" />
              <stop offset="100%" stopColor={recoveryStroke} stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="edaiTrainingFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Fascia notturna 23:00-07:00 */}
          {nightBands.map((b, idx) => (
            <rect
              key={idx}
              x={b.x1}
              y={padT}
              width={Math.max(4, b.x2 - b.x1)}
              height={plotH}
              rx={3}
              fill="#6366f1"
              fillOpacity={0.09}
            />
          ))}

          {/* Griglia 0 / 50 / 100 */}
          {[100, 50, 0].map((v) => {
            const y = toY(v);
            return (
              <g key={v}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#27272a"
                  strokeWidth={1}
                  strokeDasharray={v === 50 ? '3 3' : undefined}
                />
                <text
                  x={padL - 4}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="8.5"
                  fill="#71717a"
                >
                  {v}
                </text>
              </g>
            );
          })}

          {/* Aree sfumate */}
          {trainingArea && <path d={trainingArea} fill="url(#edaiTrainingFill)" />}
          {recoveryArea && <path d={recoveryArea} fill="url(#edaiRecoveryFill)" />}

          {/* Linea Allenamento (sky) */}
          {trainingLine && (
            <path
              d={trainingLine}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Linea Recupero (emerald/amber/rose) */}
          {recoveryLine && (
            <path
              d={recoveryLine}
              fill="none"
              stroke={recoveryStroke}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Punti attuali */}
          {lastTrn && (
            <circle
              cx={lastTrn.x}
              cy={lastTrn.y}
              r={3.2}
              fill="#38bdf8"
              stroke="#09090b"
              strokeWidth={1.5}
            />
          )}
          {lastRec && (
            <circle
              cx={lastRec.x}
              cy={lastRec.y}
              r={3.6}
              fill={recoveryStroke}
              stroke="#09090b"
              strokeWidth={1.5}
            />
          )}

          {/* Etichette orarie (-24h -> Ora) */}
          {tickIndices.map((idx) => (
            <text
              key={idx}
              x={toX(idx)}
              y={H - 4}
              textAnchor={idx === 0 ? 'start' : idx === timeline24h.length - 1 ? 'end' : 'middle'}
              fontSize="8.5"
              fill="#71717a"
            >
              {idx === timeline24h.length - 1 ? 'Ora' : timeline24h[idx].hourLabel}
            </text>
          ))}
        </svg>

        {/* Legenda */}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <i
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: recoveryStroke }}
              />
              Recupero (24h)
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="h-2 w-2 rounded-full bg-sky-400" />
              Allenamento (24h)
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-zinc-500">
            <i className="h-2 w-2 rounded-sm bg-indigo-500/40" />
            Notte
          </span>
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
