import { useMemo } from 'react';
import { HeartPulse, Play } from 'lucide-react';
import { useAppState } from '../state/AppStateContext';
import { RecommendedWorkoutCard } from '../components/discipline/RecommendedWorkoutCard';
import { buildDailyRecommendation, getRunningPresets } from '../services/engines/recommendationEngine';
import { calculateKarvonenZones } from '../services/engines/physiologyEngine';

export function RunningScreen() {
  const { profile, battery, readiness, activities, uiPrefs, openPlayer } = useAppState();

  const recommendation = useMemo(
    () =>
      buildDailyRecommendation({
        discipline: 'running',
        profile,
        battery,
        readiness,
        activities,
        equipmentMode: uiPrefs.equipmentMode,
        cyclingProfile: uiPrefs.cyclingProfile,
      }),
    [profile, battery, readiness, activities, uiPrefs.equipmentMode, uiPrefs.cyclingProfile],
  );

  const runningZones = useMemo(
    () => calculateKarvonenZones(profile, 'running'),
    [profile],
  );

  const presets = useMemo(() => getRunningPresets(profile), [profile]);

  return (
    <div className="space-y-5">
      {/* Proposta per Oggi */}
      <RecommendedWorkoutCard
        recommendation={recommendation}
        onStart={() => openPlayer(recommendation.session)}
      />

      {/* Zone Karvonen Corsa (+offset) */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Zone Karvonen Corsa</h2>
          </div>
          <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
            Offset +{profile.runningHrOffset} bpm
          </span>
        </div>

        <div className="space-y-1.5">
          {runningZones.map((z) => (
            <div
              key={z.id}
              className="flex items-center justify-between rounded-xl bg-zinc-950/70 px-3 py-2 text-xs"
            >
              <div>
                <span className="font-bold text-amber-400">{z.id}</span>
                <span className="ml-2 font-medium text-zinc-200">{z.name}</span>
              </div>
              <span className="font-mono text-zinc-300 tabular-nums">
                {z.minBpm}–{z.maxBpm} bpm
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Sedute Strutturate Preimpostate */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-semibold text-zinc-200">Altri Allenamenti Preimpostati</h2>
        {presets.map((session) => (
          <div
            key={session.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5"
          >
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-zinc-100">{session.title}</h3>
              <p className="text-xs text-zinc-400">{session.subtitle}</p>
              <p className="mt-1 text-[11px] text-zinc-500">
                {session.durationMinutes} min • {session.targetZone} • ~{session.estimatedTrimp} TRIMP
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPlayer(session)}
              aria-label={`Avvia ${session.title}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 transition hover:bg-amber-500 hover:text-zinc-950"
            >
              <Play className="h-4 w-4 fill-current" />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
