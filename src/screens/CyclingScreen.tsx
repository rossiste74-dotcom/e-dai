import { useMemo, useState } from 'react';
import { Calendar, Download, Play, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import type { CyclingProfile } from '../types/domain';
import type { TrainingGoal } from '../types/training';
import { useAppState } from '../state/AppStateContext';
import { RecommendedWorkoutCard } from '../components/discipline/RecommendedWorkoutCard';
import { buildDailyRecommendation, getCyclingPresets } from '../services/engines/recommendationEngine';
import { generateFourWeekCyclingPlan } from '../services/plans/planGenerator';
import {
  exportPlanToJson,
  importPlanFromJson,
  importPlanFromZwo,
  importPlanWithGemini,
} from '../services/plans/planImporter';
import { cn } from '../utils/cn';

const CYCLING_PROFILES: Array<{ id: CyclingProfile; label: string }> = [
  { id: 'bdc', label: 'BDC' },
  { id: 'gravel', label: 'Gravel' },
  { id: 'mtb', label: 'MTB' },
  { id: 'ebike', label: 'e-Bike' },
];

const GOALS: Array<{ id: TrainingGoal; label: string }> = [
  { id: 'endurance', label: 'Fondo' },
  { id: 'strength', label: 'Forza SFR' },
  { id: 'climbing', label: 'Salita' },
  { id: 'century_100k', label: '100K' },
  { id: 'mtb_explosiveness', label: 'Esplosività' },
];

export function CyclingScreen() {
  const {
    profile,
    battery,
    readiness,
    activities,
    uiPrefs,
    setCyclingProfile,
    trainingConfig,
    updateTrainingConfig,
    customPlans,
    addCustomPlan,
    removeCustomPlan,
    openPlayer,
  } = useAppState();

  const [importText, setImportText] = useState('');
  const [importMode, setImportMode] = useState<'none' | 'json' | 'zwo' | 'ai'>('none');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const recommendation = useMemo(
    () =>
      buildDailyRecommendation({
        discipline: 'cycling',
        profile,
        battery,
        readiness,
        activities,
        equipmentMode: uiPrefs.equipmentMode,
        cyclingProfile: uiPrefs.cyclingProfile,
      }),
    [profile, battery, readiness, activities, uiPrefs.equipmentMode, uiPrefs.cyclingProfile],
  );

  const presets = useMemo(
    () => getCyclingPresets(profile, uiPrefs.cyclingProfile),
    [profile, uiPrefs.cyclingProfile],
  );

  const cyclingPlans = useMemo(
    () => customPlans.filter((p) => p.discipline === 'cycling'),
    [customPlans],
  );

  const handleGenerate4Weeks = () => {
    const plan = generateFourWeekCyclingPlan(
      { ...trainingConfig, cyclingProfile: uiPrefs.cyclingProfile },
      profile,
    );
    addCustomPlan(plan);
    setImportMsg(`Piano "${plan.name}" (4 settimane, ${plan.sessions.length} sedute) generato.`);
  };

  const handleImportSubmit = async () => {
    setImportMsg(null);
    setImporting(true);
    try {
      if (importMode === 'json') {
        const plan = importPlanFromJson(importText, profile);
        addCustomPlan(plan);
        setImportMsg(`Piano JSON "${plan.name}" importato e ricalibrato.`);
      } else if (importMode === 'zwo') {
        const plan = importPlanFromZwo(importText, profile);
        addCustomPlan(plan);
        setImportMsg(`Workout .ZWO "${plan.name}" importato offline.`);
      } else if (importMode === 'ai') {
        const plan = await importPlanWithGemini(importText, profile);
        addCustomPlan(plan);
        setImportMsg(`Piano Magic AI "${plan.name}" importato.`);
      }
      setImportText('');
      setImportMode('none');
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : 'Errore durante importazione.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Profilo uscita rapido (senza garage) */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
        {CYCLING_PROFILES.map((cp) => (
          <button
            key={cp.id}
            type="button"
            onClick={() => setCyclingProfile(cp.id)}
            className={cn(
              'rounded-xl py-2 text-xs font-semibold transition',
              uiPrefs.cyclingProfile === cp.id
                ? 'bg-sky-500 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200',
            )}
          >
            {cp.label}
          </button>
        ))}
      </div>

      {/* Proposta per Oggi */}
      <RecommendedWorkoutCard
        recommendation={recommendation}
        onStart={() => openPlayer(recommendation.session)}
      />

      {/* Generatore Piano 4 Settimane & Import */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Piano 4 Settimane & Import</h2>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
            <input
              type="checkbox"
              checked={trainingConfig.weekendGroupRideLock}
              onChange={(e) =>
                updateTrainingConfig({
                  ...trainingConfig,
                  weekendGroupRideLock: e.target.checked,
                })
              }
              className="rounded border-zinc-700 bg-zinc-950 text-emerald-500"
            />
            Salva-gambe
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => updateTrainingConfig({ ...trainingConfig, goal: g.id })}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                trainingConfig.goal === g.id
                  ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400',
              )}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleGenerate4Weeks}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" /> Genera 4 Sett.
          </button>
          <button
            type="button"
            onClick={() => setImportMode(importMode === 'zwo' ? 'none' : 'zwo')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300"
          >
            <Upload className="h-3.5 w-3.5" /> .ZWO
          </button>
          <button
            type="button"
            onClick={() => setImportMode(importMode === 'json' ? 'none' : 'json')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300"
          >
            <Upload className="h-3.5 w-3.5" /> JSON
          </button>
          <button
            type="button"
            onClick={() => setImportMode(importMode === 'ai' ? 'none' : 'ai')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400"
          >
            <Sparkles className="h-3.5 w-3.5" /> Magic AI
          </button>
        </div>

        {importMode !== 'none' && (
          <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
            <textarea
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={
                importMode === 'zwo'
                  ? 'Incolla il contenuto XML del file .ZWO...'
                  : importMode === 'json'
                    ? 'Incolla il JSON del piano CustomTrainingPlan...'
                    : 'Descrivi la tua scheda o incolla il testo (es. "15 min Z2, 4x5 min Z4 con 3 min recupero")...'
              }
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={importing || !importText.trim()}
              onClick={() => void handleImportSubmit()}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 disabled:opacity-50"
            >
              {importing ? 'Importazione...' : 'Importa Piano'}
            </button>
          </div>
        )}

        {importMsg && (
          <p className="rounded-xl bg-zinc-950 px-3 py-2 text-xs text-emerald-400">{importMsg}</p>
        )}

        {cyclingPlans.length > 0 && (
          <div className="space-y-2 pt-1">
            {cyclingPlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-zinc-100">{plan.name}</div>
                    <div className="text-[10px] text-zinc-400">
                      {plan.weeksCount} sett. • {plan.sessions.length} sedute • {plan.source}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const json = exportPlanToJson(plan);
                        void navigator.clipboard?.writeText(json);
                        setImportMsg('JSON piano copiato negli appunti.');
                      }}
                      aria-label="Esporta JSON"
                      className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-zinc-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCustomPlan(plan.id)}
                      aria-label="Elimina piano"
                      className="rounded-lg border border-zinc-800 p-1.5 text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {plan.sessions.slice(0, 6).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => openPlayer(s)}
                      className="shrink-0 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-left text-[11px] hover:border-sky-500/50"
                    >
                      <div className="font-semibold text-zinc-200">{s.title}</div>
                      <div className="text-[10px] text-zinc-400">{s.durationMinutes} min</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Altri Allenamenti Preimpostati */}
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
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 transition hover:bg-sky-500 hover:text-zinc-950"
            >
              <Play className="h-4 w-4 fill-current" />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
