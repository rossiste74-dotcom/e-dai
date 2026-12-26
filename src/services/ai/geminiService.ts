import type {
  ActivityRecord,
  DailyVitalsRecord,
  RecoveryBatteryState,
  UserProfile,
} from '../../types/domain';
import type { WorkoutAiAnalysis } from '../../types/training';
import { workoutAiAnalysisSchema } from '../../types/schemas';
import { classifyTrimp } from '../engines/trimp';
import { calculateRecoveryBattery } from '../engines/coachEngine';
import { buildStressAnalysis14d } from '../engines/stressEngine';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

interface HistoricalWorkoutContext {
  activityDateIso: string;
  activityDateLabel: string;
  priorSameSport: ActivityRecord[];
  batteryAtDate: RecoveryBatteryState;
  vitalsOnDate: DailyVitalsRecord | null;
  stressAtDate: number | null;
}

/**
 * Ricostruisce lo stato fisiologico (batteria, ACWR, TRIMP 14gg, vitali e storico)
 * esattamente alla data dell'allenamento selezionato.
 */
export function buildHistoricalWorkoutContext(
  activity: ActivityRecord,
  allActivities: ActivityRecord[],
  vitals14d: DailyVitalsRecord[],
  profile: UserProfile,
): HistoricalWorkoutContext {
  const actStartMs = new Date(activity.startTime).getTime();
  const actEndDate = new Date(activity.endTime);
  const actEndMs = actEndDate.getTime();
  const activityDateIso = activity.startTime.slice(0, 10);
  const activityDateLabel = new Date(activity.startTime).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Solo le attività avvenute prima o fino alla conclusione di questa sessione
  const activitiesUpToDate = allActivities.filter(
    (a) => new Date(a.endTime).getTime() <= actEndMs,
  );
  const priorSameSport = allActivities.filter(
    (a) =>
      a.id !== activity.id &&
      a.discipline === activity.discipline &&
      new Date(a.endTime).getTime() < actStartMs,
  );

  // Solo i parametri vitali registrati fino alla data dell'allenamento
  const vitalsUpToDate = vitals14d
    .filter((v) => v.date <= activityDateIso)
    .sort((a, b) => a.date.localeCompare(b.date));
  const vitalsOnDate = vitalsUpToDate.find((v) => v.date === activityDateIso) ?? null;

  const stressAnalysisAtDate =
    vitalsUpToDate.length > 0
      ? buildStressAnalysis14d({
          vitals14d: vitalsUpToDate,
          activities: activitiesUpToDate,
          fallbackRestingHr: profile.restingHr,
        })
      : null;

  const batteryAtDate = calculateRecoveryBattery(
    profile,
    vitalsUpToDate,
    activitiesUpToDate,
    actEndDate,
    stressAnalysisAtDate?.today,
  );

  return {
    activityDateIso,
    activityDateLabel,
    priorSameSport,
    batteryAtDate,
    vitalsOnDate,
    stressAtDate: vitalsOnDate ? (stressAnalysisAtDate?.today.avgScore ?? null) : null,
  };
}

function buildOfflineWorkoutAnalysis(
  activity: ActivityRecord,
  ctx: HistoricalWorkoutContext,
): WorkoutAiAnalysis {
  const avgPriorTrimp =
    ctx.priorSameSport.length > 0
      ? Math.round(
          ctx.priorSameSport.reduce((s, a) => s + a.trimp, 0) / ctx.priorSameSport.length,
        )
      : activity.trimp;

  const trimpClass = classifyTrimp(activity.trimp);
  const deltaPct =
    avgPriorTrimp > 0 ? Math.round(((activity.trimp - avgPriorTrimp) / avgPriorTrimp) * 100) : 0;

  const rating =
    trimpClass.level === 'hard' || trimpClass.level === 'moderate'
      ? 4
      : trimpClass.level === 'exhaustive'
        ? 5
        : 3;

  const choGrams = Math.round(Math.max(30, activity.durationMinutes * 0.8));
  const proteinGrams = 25;

  const vitalsNote = ctx.vitalsOnDate
    ? ` Vitali del ${ctx.activityDateLabel}: RHR ${ctx.vitalsOnDate.rhr ?? '--'} bpm, HRV ${ctx.vitalsOnDate.hrvRmssd ?? '--'} ms${ctx.stressAtDate !== null ? `, Stress ${ctx.stressAtDate}` : ''}.`
    : '';

  return {
    rating,
    headline: `${activity.title} (${ctx.activityDateLabel}) • Carico ${trimpClass.label} (${activity.trimp} TRIMP)`,
    comparisonWithHistory:
      ctx.priorSameSport.length > 0
        ? `Al ${ctx.activityDateLabel}: carico ${deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`} rispetto alla media delle ${ctx.priorSameSport.length} sessioni precedenti (${avgPriorTrimp} TRIMP).`
        : `Prima sessione registrata in questa disciplina fino al ${ctx.activityDateLabel}: base di riferimento iniziale.`,
    physiologicalSummary: `Durata ${activity.durationMinutes} min${activity.avgHr ? `, FC media ${activity.avgHr} bpm` : ''}. Calcolo TRIMP ${activity.trimpMethod === 'integral' ? 'integrale da istogramma FC' : 'classico Banister'}.${vitalsNote}`,
    recoveryAdvice: `Stima recupero post-seduta: ~${trimpClass.recoveryHours}h. Batteria al termine del ${ctx.activityDateLabel}: ${ctx.batteryAtDate.recoveryScore}% (ACWR ${ctx.batteryAtDate.acwr}, T14 ${ctx.batteryAtDate.trimp14d}).`,
    nutritionAdvice: `Entro 45 min dalla seduta assumi ~${choGrams}g di carboidrati e ${proteinGrams}g di proteine + reintegro elettroliti.`,
    source: 'offline_expert',
  };
}

/**
 * Analisi post-workout ancorata alla DATA DELL'ALLENAMENTO STESSO.
 * Usa Gemini 2.5 Flash (BYOK via header 'x-goog-api-key') con fallback deterministico offline.
 */
export async function analyzeWorkout(
  activity: ActivityRecord,
  allActivities: ActivityRecord[],
  vitals14d: DailyVitalsRecord[],
  profile: UserProfile,
): Promise<WorkoutAiAnalysis> {
  const ctx = buildHistoricalWorkoutContext(activity, allActivities, vitals14d, profile);
  const apiKey = profile.geminiApiKey?.trim();
  if (!apiKey) {
    return buildOfflineWorkoutAnalysis(activity, ctx);
  }

  const anonymizedPayload = {
    activityDate: ctx.activityDateIso,
    discipline: activity.discipline,
    durationMinutes: activity.durationMinutes,
    trimp: activity.trimp,
    trimpMethod: activity.trimpMethod,
    avgHr: activity.avgHr,
    maxHr: activity.maxHr,
    distanceKm: activity.distanceKm,
    elevationGainM: activity.elevationGainM,
    caloriesKcal: activity.caloriesKcal,
    priorSessionsCount: ctx.priorSameSport.length,
    priorAvgTrimp:
      ctx.priorSameSport.length > 0
        ? Math.round(
            ctx.priorSameSport.reduce((s, a) => s + a.trimp, 0) / ctx.priorSameSport.length,
          )
        : null,
    recoveryBatteryAtActivityDate: ctx.batteryAtDate.recoveryScore,
    acwrAtActivityDate: ctx.batteryAtDate.acwr,
    trimp14dAtActivityDate: ctx.batteryAtDate.trimp14d,
    rhrOnActivityDate: ctx.vitalsOnDate?.rhr ?? null,
    hrvOnActivityDate: ctx.vitalsOnDate?.hrvRmssd ?? null,
    stressOnActivityDate: ctx.stressAtDate,
  };

  try {
    const res = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Sei un fisiologo dello sport. Analizza questa sessione del ${ctx.activityDateLabel} usando SOLO il contesto fisiologico alla data dell'allenamento stesso (non oggi). Rispondi SOLO con JSON valido { "rating": 1..5, "headline": string, "comparisonWithHistory": string, "physiologicalSummary": string, "recoveryAdvice": string, "nutritionAdvice": string }.\nDati: ${JSON.stringify(anonymizedPayload)}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      return buildOfflineWorkoutAnalysis(activity, ctx);
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      return buildOfflineWorkoutAnalysis(activity, ctx);
    }

    const validated = workoutAiAnalysisSchema.parse(JSON.parse(raw));
    return {
      ...validated,
      source: 'gemini',
    };
  } catch {
    return buildOfflineWorkoutAnalysis(activity, ctx);
  }
}
