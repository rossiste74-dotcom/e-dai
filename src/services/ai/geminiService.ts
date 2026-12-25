import type { ActivityRecord, RecoveryBatteryState, UserProfile } from '../../types/domain';
import type { WorkoutAiAnalysis } from '../../types/training';
import { workoutAiAnalysisSchema } from '../../types/schemas';
import { classifyTrimp } from '../engines/trimp';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

function buildOfflineWorkoutAnalysis(
  activity: ActivityRecord,
  history: ActivityRecord[],
  battery: RecoveryBatteryState,
): WorkoutAiAnalysis {
  const sameSport = history.filter((a) => a.discipline === activity.discipline && a.id !== activity.id);
  const avgHistTrimp =
    sameSport.length > 0
      ? Math.round(sameSport.reduce((s, a) => s + a.trimp, 0) / sameSport.length)
      : activity.trimp;

  const trimpClass = classifyTrimp(activity.trimp);
  const deltaPct =
    avgHistTrimp > 0 ? Math.round(((activity.trimp - avgHistTrimp) / avgHistTrimp) * 100) : 0;

  const rating =
    trimpClass.level === 'hard' || trimpClass.level === 'moderate'
      ? 4
      : trimpClass.level === 'exhaustive'
        ? 5
        : 3;

  const choGrams = Math.round(Math.max(30, activity.durationMinutes * 0.8));
  const proteinGrams = 25;

  return {
    rating,
    headline: `${activity.title} • Carico ${trimpClass.label} (${activity.trimp} TRIMP)`,
    comparisonWithHistory:
      sameSport.length > 0
        ? `Carico ${deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`} rispetto alla tua media storica (${avgHistTrimp} TRIMP).`
        : 'Prima sessione registrata in questa disciplina: ora costituisce la tua base di riferimento.',
    physiologicalSummary: `Durata ${activity.durationMinutes} min${activity.avgHr ? `, FC media ${activity.avgHr} bpm` : ''}. Calcolo TRIMP ${activity.trimpMethod === 'integral' ? 'integrale da istogramma FC' : 'classico Banister'}.`,
    recoveryAdvice: `Stima recupero muscolare: ~${trimpClass.recoveryHours}h. Batteria attuale ${battery.recoveryScore}% (${battery.reactivityLabel}).`,
    nutritionAdvice: `Entro 45 min assumi ~${choGrams}g di carboidrati e ${proteinGrams}g di proteine + reintegro elettroliti.`,
    source: 'offline_expert',
  };
}

/**
 * Analisi post-workout con Gemini 2.5 Flash (BYOK) + fallback deterministico offline.
 * Sicurezza: chiave API inviata esclusivamente nell'header 'x-goog-api-key', payload 100% anonimizzato.
 */
export async function analyzeWorkout(
  activity: ActivityRecord,
  history: ActivityRecord[],
  battery: RecoveryBatteryState,
  profile: UserProfile,
): Promise<WorkoutAiAnalysis> {
  const apiKey = profile.geminiApiKey?.trim();
  if (!apiKey) {
    return buildOfflineWorkoutAnalysis(activity, history, battery);
  }

  const anonymizedPayload = {
    discipline: activity.discipline,
    durationMinutes: activity.durationMinutes,
    trimp: activity.trimp,
    trimpMethod: activity.trimpMethod,
    avgHr: activity.avgHr,
    maxHr: activity.maxHr,
    distanceKm: activity.distanceKm,
    elevationGainM: activity.elevationGainM,
    caloriesKcal: activity.caloriesKcal,
    recoveryBattery: battery.recoveryScore,
    acwr: battery.acwr,
    trimp14d: battery.trimp14d,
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
                text: `Sei un fisiologo dello sport. Analizza questi dati anonimizzati in italiano e rispondi SOLO con JSON valido { "rating": 1..5, "headline": string, "comparisonWithHistory": string, "physiologicalSummary": string, "recoveryAdvice": string, "nutritionAdvice": string }.\nDati: ${JSON.stringify(anonymizedPayload)}`,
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
      return buildOfflineWorkoutAnalysis(activity, history, battery);
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      return buildOfflineWorkoutAnalysis(activity, history, battery);
    }

    const validated = workoutAiAnalysisSchema.parse(JSON.parse(raw));
    return {
      ...validated,
      source: 'gemini',
    };
  } catch {
    return buildOfflineWorkoutAnalysis(activity, history, battery);
  }
}
