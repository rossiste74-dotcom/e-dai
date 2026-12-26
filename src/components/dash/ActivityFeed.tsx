import { useState } from 'react';
import { Bike, Dumbbell, Flame, Footprints, Sparkles, Timer } from 'lucide-react';
import type { ActivityRecord } from '../../types/domain';
import type { WorkoutAiAnalysis } from '../../types/training';
import { useAppState } from '../../state/AppStateContext';
import { analyzeWorkout } from '../../services/ai/geminiService';

function SportIcon({ discipline }: { discipline: ActivityRecord['discipline'] }) {
  if (discipline === 'cycling') return <Bike className="h-4 w-4 text-sky-400" />;
  if (discipline === 'running') return <Footprints className="h-4 w-4 text-amber-400" />;
  return <Dumbbell className="h-4 w-4 text-emerald-400" />;
}

export function ActivityFeed() {
  const { activities, vitals, profile } = useAppState();
  const [analyses, setAnalyses] = useState<Record<string, WorkoutAiAnalysis>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleAnalyze = async (act: ActivityRecord) => {
    setLoadingId(act.id);
    try {
      const res = await analyzeWorkout(act, activities, vitals.days, profile);
      setAnalyses((prev) => ({ ...prev, [act.id]: res }));
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">Attività Recenti</h2>
        <span className="text-[11px] text-zinc-500">{activities.length} sessioni</span>
      </div>

      {activities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 p-6 text-center text-xs text-zinc-400">
          Nessuna attività registrata. Sincronizza Health Connect o avvia una sessione.
        </div>
      ) : (
        <div className="space-y-2.5">
          {activities.slice(0, 10).map((act) => {
            const analysis = analyses[act.id];
            const dateStr = new Date(act.startTime).toLocaleDateString('it-IT', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={act.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-950">
                      <SportIcon discipline={act.discipline} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-100">{act.title}</h3>
                      <p className="text-[11px] text-zinc-400">
                        {act.sportLabel} • {dateStr}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 tabular-nums">
                      <Flame className="h-3 w-3" />
                      {act.trimp} TRIMP
                      <span className="text-[9px] font-normal text-zinc-400">
                        {act.trimpMethod === 'integral' ? 'Integrale' : 'Classico'}
                      </span>
                    </span>
                    {act.executionScore !== undefined && (
                      <span className="text-[10px] font-medium text-sky-400">
                        Exec {act.executionScore}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Timer className="h-3.5 w-3.5" /> {act.durationMinutes} min
                  </span>
                  {act.caloriesKcal ? <span>{act.caloriesKcal} kcal</span> : null}
                  {act.distanceKm ? <span>{act.distanceKm.toFixed(1)} km</span> : null}
                  {act.elevationGainM ? <span>D+ {act.elevationGainM} m</span> : null}
                  {act.avgHr ? <span>FC {act.avgHr} bpm</span> : null}
                </div>

                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleAnalyze(act)}
                    disabled={loadingId === act.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:bg-zinc-800"
                  >
                    <Sparkles className="h-3 w-3 text-emerald-400" />
                    {loadingId === act.id ? 'Analisi...' : analysis ? 'Aggiorna Analisi' : 'Analisi Coach'}
                  </button>
                </div>

                {analysis && (
                  <div className="mt-2.5 space-y-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-xs text-zinc-300">
                    <div className="flex items-center justify-between">
                      <strong className="text-emerald-400">{analysis.headline}</strong>
                      <span className="text-[10px] text-zinc-500">
                        {analysis.source === 'gemini' ? 'Gemini AI' : 'Coach Offline'}
                      </span>
                    </div>
                    <p>{analysis.comparisonWithHistory}</p>
                    <p className="text-zinc-400">{analysis.recoveryAdvice}</p>
                    <p className="text-zinc-400">{analysis.nutritionAdvice}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
