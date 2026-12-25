import { Play, Sparkles, Timer } from 'lucide-react';
import type { DailyRecommendation } from '../../types/training';
import { useAppState } from '../../state/AppStateContext';
import { getExerciseById, resolveExerciseImage, resolveExerciseVariant } from '../../data/exerciseCatalog';
import { cn } from '../../utils/cn';

interface Props {
  recommendation: DailyRecommendation;
  onStart: () => void;
}

export function RecommendedWorkoutCard({ recommendation, onStart }: Props) {
  const { uiPrefs } = useAppState();
  const { session, reason, adaptationNote } = recommendation;

  const uniqueExercises = Array.from(
    new Set(
      session.blocks
        .map((b) => b.exerciseId)
        .filter((id): id is string => typeof id === 'string'),
    ),
  )
    .map((id) => getExerciseById(id))
    .filter((ex): ex is NonNullable<typeof ex> => Boolean(ex));

  const badgeTone =
    session.intensity === 'high'
      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
      : session.intensity === 'moderate'
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';

  return (
    <section className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-zinc-900 to-zinc-900 p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
          <Sparkles className="h-3.5 w-3.5" />
          Proposta per Oggi
        </span>
        <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-semibold', badgeTone)}>
          {session.targetZone ?? 'Z2'} • ~{session.estimatedTrimp} TRIMP
        </span>
      </div>

      <h2 className="mt-2 text-lg font-bold text-zinc-100">{session.title}</h2>
      {session.subtitle && <p className="text-xs text-zinc-400">{session.subtitle}</p>}

      {uniqueExercises.length > 0 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {uniqueExercises.map((ex) => {
            const v = resolveExerciseVariant(ex, uiPrefs.equipmentMode);
            return (
              <div
                key={ex.id}
                className="w-24 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950"
              >
                <img
                  src={resolveExerciseImage(ex, uiPrefs.equipmentMode)}
                  alt={v.name}
                  className="h-20 w-full bg-white object-contain p-1"
                />
                <div className="truncate px-1.5 py-1 text-[10px] font-medium text-zinc-300">
                  {v.name}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs text-zinc-300">
        {reason}
        {adaptationNote ? (
          <span className="mt-1 block font-medium text-amber-400">
            Adattamento attivo: {adaptationNote}
          </span>
        ) : null}
      </p>

      <div className="mt-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-zinc-400 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Timer className="h-3.5 w-3.5" /> {session.durationMinutes} min
          </span>
          <span>{session.blocks.length} blocchi</span>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 shadow-sm transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-current" />
          Avvia
        </button>
      </div>
    </section>
  );
}
