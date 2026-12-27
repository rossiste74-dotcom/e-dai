import { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, Dumbbell, Play, Search } from 'lucide-react';
import type { EquipmentMode } from '../types/domain';
import type { RoutineCategory } from '../types/training';
import { useAppState } from '../state/AppStateContext';
import { RecommendedWorkoutCard } from '../components/discipline/RecommendedWorkoutCard';
import { buildDailyRecommendation } from '../services/engines/recommendationEngine';
import {
  ROUTINE_CATEGORY_LABELS,
  TABATA_ROUTINES,
  buildWorkoutSessionFromRoutine,
} from '../data/tabata';
import { BODYWEIGHT_PROGRAMS } from '../data/bodyweightPrograms';
import {
  EXERCISE_CATALOG,
  MUSCLE_GROUP_LABELS,
  getExerciseById,
  resolveExerciseImage,
  resolveExerciseVariant,
} from '../data/exerciseCatalog';
import { cn } from '../utils/cn';

const TOP_MODES: Array<{ id: EquipmentMode; label: string }> = [
  { id: 'bodyweight', label: 'Corpo Libero' },
  { id: 'tai_chi', label: 'Tai' },
  { id: 'full_gym_machines', label: 'Palestra' },
];

export function BodyweightScreen() {
  const {
    profile,
    battery,
    readiness,
    activities,
    uiPrefs,
    setEquipmentMode,
    gymWeights,
    setGymWeight,
    openPlayer,
  } = useAppState();

  // Normalizza eventuale valore legacy 'home_weights_bands' su 'bodyweight'
  const activeMode: EquipmentMode =
    uiPrefs.equipmentMode === 'tai_chi' || uiPrefs.equipmentMode === 'full_gym_machines'
      ? uiPrefs.equipmentMode
      : 'bodyweight';

  const [categoryFilter, setCategoryFilter] = useState<RoutineCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<'routines' | 'programs' | 'catalog'>('routines');
  const [expandedRoutineId, setExpandedRoutineId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const recommendation = useMemo(
    () =>
      buildDailyRecommendation({
        discipline: 'bodyweight',
        profile,
        battery,
        readiness,
        activities,
        equipmentMode: activeMode,
        cyclingProfile: uiPrefs.cyclingProfile,
      }),
    [profile, battery, readiness, activities, activeMode, uiPrefs.cyclingProfile],
  );

  // Routine specifiche per il tab selezionato
  const modeRoutines = useMemo(() => {
    if (activeMode === 'tai_chi') {
      return TABATA_ROUTINES.filter((r) => r.category === 'tai_chi');
    }
    if (activeMode === 'full_gym_machines') {
      return TABATA_ROUTINES.filter(
        (r) =>
          r.category === 'cycling_strength' ||
          r.category === 'advanced' ||
          r.id === 'tabata_a_forza_massa' ||
          r.id === 'tabata_c_core_stabilita',
      );
    }
    return TABATA_ROUTINES.filter((r) => r.category !== 'tai_chi');
  }, [activeMode]);

  const filteredRoutines = useMemo(() => {
    if (activeMode === 'tai_chi' || categoryFilter === 'all') return modeRoutines;
    return modeRoutines.filter((r) => r.category === categoryFilter);
  }, [activeMode, modeRoutines, categoryFilter]);

  const modeExercises = useMemo(() => {
    if (activeMode === 'tai_chi') {
      return EXERCISE_CATALOG.filter((ex) => ex.id.includes('_taichi_'));
    }
    return EXERCISE_CATALOG.filter((ex) => !ex.id.includes('_taichi_'));
  }, [activeMode]);

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return modeExercises;
    return modeExercises.filter((ex) => {
      const v = resolveExerciseVariant(ex, activeMode);
      return (
        v.name.toLowerCase().includes(q) ||
        MUSCLE_GROUP_LABELS[ex.muscleGroup].toLowerCase().includes(q)
      );
    });
  }, [search, modeExercises, activeMode]);

  const handleSelectMode = (mode: EquipmentMode) => {
    setEquipmentMode(mode);
    setCategoryFilter('all');
    setExpandedRoutineId(null);
    if (mode !== 'bodyweight' && viewMode === 'programs') {
      setViewMode('routines');
    }
  };

  return (
    <div className="space-y-5">
      {/* 3 Tab Alti: Corpo Libero | Tai | Palestra */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
        {TOP_MODES.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleSelectMode(opt.id)}
            className={cn(
              'rounded-xl py-2 text-xs font-semibold transition',
              activeMode === opt.id
                ? 'bg-emerald-500 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Proposta per Oggi specifica per il tab selezionato */}
      <RecommendedWorkoutCard
        recommendation={recommendation}
        onStart={() => openPlayer(recommendation.session)}
      />

      {/* Switch Routine / Programmi / Catalogo specifico del tab */}
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setViewMode('routines')}
          className={cn(
            'flex-1 rounded-xl border py-2 text-xs font-semibold transition',
            viewMode === 'routines'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-zinc-800 bg-zinc-900 text-zinc-400',
          )}
        >
          {modeRoutines.length} Routine
        </button>
        {activeMode === 'bodyweight' && (
          <button
            type="button"
            onClick={() => setViewMode('programs')}
            className={cn(
              'flex-1 rounded-xl border py-2 text-xs font-semibold transition',
              viewMode === 'programs'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400',
            )}
          >
            {BODYWEIGHT_PROGRAMS.length} Programmi
          </button>
        )}
        <button
          type="button"
          onClick={() => setViewMode('catalog')}
          className={cn(
            'flex-1 rounded-xl border py-2 text-xs font-semibold transition',
            viewMode === 'catalog'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-zinc-800 bg-zinc-900 text-zinc-400',
          )}
        >
          Catalogo ({modeExercises.length})
        </button>
      </div>

      {viewMode === 'programs' && activeMode === 'bodyweight' ? (
        <section className="space-y-3">
          {BODYWEIGHT_PROGRAMS.map((prog) => (
            <div
              key={prog.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      <CalendarDays className="h-3 w-3" /> {prog.weeks} Settimane
                    </span>
                    <span className="rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400">
                      {ROUTINE_CATEGORY_LABELS[prog.category]}
                    </span>
                    <span className="rounded-md border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400">
                      {prog.level}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-zinc-100">{prog.name}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{prog.goalSummary}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                {prog.weeklySchedule.map((slot) => {
                  const routine = TABATA_ROUTINES.find((r) => r.id === slot.routineId);
                  if (!routine) return null;
                  return (
                    <div
                      key={`${prog.id}_${slot.dayLabel}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                          {slot.dayLabel} • {slot.focus}
                        </div>
                        <div className="truncate text-xs font-medium text-zinc-200">
                          {routine.name}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          {routine.durationMinutes} min • {routine.protocolLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPlayer(buildWorkoutSessionFromRoutine(routine, activeMode))}
                        aria-label={`Avvia ${routine.name}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 transition hover:bg-emerald-500 hover:text-zinc-950"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-zinc-800/70 bg-zinc-950/50 px-3 py-2 text-[11px] text-zinc-400 space-y-0.5">
                {prog.progressionNotes.map((note, idx) => (
                  <p key={idx}>• {note}</p>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : viewMode === 'routines' ? (
        <section className="space-y-3">
          {activeMode !== 'tai_chi' && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {(activeMode === 'full_gym_machines'
                ? (['all', 'cycling_strength', 'advanced', 'tabata'] as const)
                : ([
                    'all',
                    'skills_isometrics',
                    'mobility_ageing',
                    'micro_snack',
                    'hybrid_race',
                    'tabata',
                    'circuit',
                    'advanced',
                    'cycling_strength',
                  ] as const)
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition',
                    categoryFilter === cat
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400',
                  )}
                >
                  {cat === 'all' ? `Tutte (${modeRoutines.length})` : ROUTINE_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {filteredRoutines.map((r) => {
              const routineExercises = r.exerciseIds
                .map((id) => getExerciseById(id))
                .filter((ex): ex is NonNullable<typeof ex> => Boolean(ex));
              const isExpanded = expandedRoutineId === r.id;

              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-zinc-100">{r.name}</h3>
                        <span className="shrink-0 rounded-md bg-zinc-950 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                          {r.protocolLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-400">{r.description}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
                        <span>{r.durationMinutes} min • {r.exerciseIds.length} esercizi</span>
                        {activeMode !== 'tai_chi' && (
                          <span className="rounded-md border border-zinc-800 bg-zinc-950/70 px-1.5 py-0.5 text-[10px] text-zinc-400">
                            {ROUTINE_CATEGORY_LABELS[r.category]}
                          </span>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openPlayer(buildWorkoutSessionFromRoutine(r, activeMode))}
                      aria-label={`Avvia ${r.name}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 transition hover:bg-emerald-500 hover:text-zinc-950"
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>
                  </div>

                  {/* Anteprima immagini esercizi della routine */}
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {routineExercises.map((ex) => {
                      const v = resolveExerciseVariant(ex, activeMode);
                      return (
                        <div
                          key={ex.id}
                          className="w-20 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950"
                        >
                          <img
                            src={resolveExerciseImage(ex, activeMode)}
                            alt={v.name}
                            loading="lazy"
                            className="h-16 w-full bg-white object-contain p-0.5"
                          />
                          <div className="truncate px-1.5 py-1 text-[10px] text-zinc-300">
                            {v.name}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedRoutineId(isExpanded ? null : r.id)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-200"
                  >
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    {isExpanded ? 'Nascondi dettagli esercizi' : 'Mostra dettagli esercizi'}
                  </button>

                  {isExpanded && (
                    <div className="mt-2.5 space-y-2 border-t border-zinc-800 pt-2.5">
                      {routineExercises.map((ex) => {
                        const v = resolveExerciseVariant(ex, activeMode);
                        return (
                          <div
                            key={ex.id}
                            className="flex items-center gap-3 rounded-xl bg-zinc-950/70 p-2"
                          >
                            <img
                              src={resolveExerciseImage(ex, activeMode)}
                              alt={v.name}
                              className="h-14 w-14 shrink-0 rounded-lg bg-white object-contain p-0.5"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-zinc-100">{v.name}</div>
                              <div className="text-[11px] text-zinc-400">{v.cues}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Cerca tra i ${modeExercises.length} esercizi o gruppo muscolare...`}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredExercises.map((ex) => {
              const v = resolveExerciseVariant(ex, activeMode);
              const savedKg = gymWeights[ex.id] ?? 0;
              return (
                <div
                  key={ex.id}
                  className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
                >
                  <div className="relative h-40 bg-white">
                    <img
                      src={resolveExerciseImage(ex, activeMode)}
                      alt={v.name}
                      loading="lazy"
                      className="h-full w-full object-contain p-1"
                    />
                    <span className="absolute left-2 top-2 rounded-md bg-zinc-950/85 px-1.5 py-0.5 text-[10px] font-bold text-zinc-100">
                      #{String(ex.cardNumber).padStart(2, '0')}
                    </span>
                    <span className="absolute right-2 top-2 rounded-md bg-zinc-950/85 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                      {v.repsLabel}
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="text-[10px] font-semibold uppercase text-zinc-500">
                      {MUSCLE_GROUP_LABELS[ex.muscleGroup]}
                    </div>
                    <h3 className="text-sm font-bold text-zinc-100">{v.name}</h3>
                    <p className="mt-1 text-xs text-zinc-400">{v.cues}</p>

                    {activeMode === 'full_gym_machines' && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-zinc-800 pt-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                          <Dumbbell className="h-3 w-3" /> Carico (kg)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          step={2.5}
                          value={savedKg || ''}
                          placeholder="0"
                          onChange={(e) => setGymWeight(ex.id, Number(e.target.value) || 0)}
                          className="w-20 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-right text-xs text-zinc-100"
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
