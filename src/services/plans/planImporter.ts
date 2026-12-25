import type { UserProfile } from '../../types/domain';
import type {
  CustomTrainingPlan,
  HeartRateZoneId,
  WorkoutBlock,
  WorkoutSession,
} from '../../types/training';
import { customTrainingPlanSchema } from '../../types/schemas';
import { calculateKarvonenZones, getZoneBounds } from '../engines/physiologyEngine';

function ftpRatioToZone(ratio: number): HeartRateZoneId {
  if (ratio < 0.56) return 'Z1';
  if (ratio < 0.76) return 'Z2';
  if (ratio < 0.91) return 'Z3';
  if (ratio < 1.06) return 'Z4';
  return 'Z5';
}

function recalibratePlanForProfile(
  plan: CustomTrainingPlan,
  profile: UserProfile,
): CustomTrainingPlan {
  const sessions: WorkoutSession[] = plan.sessions.map((session) => {
    const zones = calculateKarvonenZones(profile, session.discipline);
    return {
      ...session,
      blocks: session.blocks.map((block) => {
        if (!block.zone) return block;
        const z = getZoneBounds(zones, block.zone);
        return {
          ...block,
          targetBpmMin: z.minBpm,
          targetBpmMax: z.maxBpm,
        };
      }),
    };
  });
  return { ...plan, sessions };
}

/**
 * Canale 1: Import JSON validato con Zod e ricalibrato sulle FC del ricevente.
 */
export function importPlanFromJson(
  rawJson: string,
  profile: UserProfile,
): CustomTrainingPlan {
  const parsed = JSON.parse(rawJson);
  const validated = customTrainingPlanSchema.parse(parsed);
  return recalibratePlanForProfile(
    {
      ...validated,
      source: 'json_import',
    },
    profile,
  );
}

export function exportPlanToJson(plan: CustomTrainingPlan): string {
  return JSON.stringify(plan, null, 2);
}

/**
 * Canale 2: Parser XML .ZWO (Zwift) 100% offline.
 * Funziona sia nel browser (DOMParser) sia in Node/Vitest (parser leggero fallback).
 */
export function importPlanFromZwo(
  xmlString: string,
  profile: UserProfile,
): CustomTrainingPlan {
  const nameMatch = xmlString.match(/<name>([\s\S]*?)<\/name>/i);
  const workoutName = nameMatch?.[1]?.trim() || 'Workout Zwift (.ZWO)';
  const zones = calculateKarvonenZones(profile, 'cycling');

  const blocks: WorkoutBlock[] = [];
  const tagRegex = /<(Warmup|SteadyState|Cooldown|IntervalsT)\b([^>]*?)\/?>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tagRegex.exec(xmlString)) !== null) {
    const tag = match[1];
    const attrsStr = match[2];
    const getAttr = (key: string, fallback: number): number => {
      const m = attrsStr.match(new RegExp(`${key}\\s*=\\s*"([^"]+)"`, 'i'));
      const val = m ? Number(m[1]) : NaN;
      return Number.isFinite(val) ? val : fallback;
    };

    if (tag.toLowerCase() === 'intervalst') {
      const repeat = Math.max(1, Math.round(getAttr('Repeat', 4)));
      const onDur = Math.max(10, Math.round(getAttr('OnDuration', 60)));
      const offDur = Math.max(10, Math.round(getAttr('OffDuration', 60)));
      const onZoneId = ftpRatioToZone(getAttr('OnPower', 0.95));
      const offZoneId = ftpRatioToZone(getAttr('OffPower', 0.5));
      const onZone = getZoneBounds(zones, onZoneId);
      const offZone = getZoneBounds(zones, offZoneId);

      for (let r = 1; r <= repeat; r++) {
        idx++;
        blocks.push({
          id: `zwo_${idx}_on`,
          type: 'work',
          label: `Intervallo #${r} (${onZoneId})`,
          durationSeconds: onDur,
          zone: onZoneId,
          targetBpmMin: onZone.minBpm,
          targetBpmMax: onZone.maxBpm,
          rpe: onZone.rpe,
        });
        blocks.push({
          id: `zwo_${idx}_off`,
          type: 'rest',
          label: `Recupero #${r} (${offZoneId})`,
          durationSeconds: offDur,
          zone: offZoneId,
          targetBpmMin: offZone.minBpm,
          targetBpmMax: offZone.maxBpm,
          rpe: offZone.rpe,
        });
      }
    } else {
      const duration = Math.max(10, Math.round(getAttr('Duration', 300)));
      const powerLow = getAttr('PowerLow', getAttr('Power', 0.65));
      const powerHigh = getAttr('PowerHigh', powerLow);
      const avgPower = (powerLow + powerHigh) / 2;
      const zoneId = ftpRatioToZone(avgPower);
      const z = getZoneBounds(zones, zoneId);
      idx++;
      blocks.push({
        id: `zwo_${idx}`,
        type:
          tag.toLowerCase() === 'warmup'
            ? 'warmup'
            : tag.toLowerCase() === 'cooldown'
              ? 'cooldown'
              : 'work',
        label:
          tag.toLowerCase() === 'warmup'
            ? 'Riscaldamento'
            : tag.toLowerCase() === 'cooldown'
              ? 'Defaticamento'
              : `Blocco Costante ${zoneId}`,
        durationSeconds: duration,
        zone: zoneId,
        targetBpmMin: z.minBpm,
        targetBpmMax: z.maxBpm,
        rpe: z.rpe,
      });
    }
  }

  if (blocks.length === 0) {
    throw new Error('File .ZWO non valido o privo di blocchi allenamento.');
  }

  const totalMin = Math.max(1, Math.round(blocks.reduce((s, b) => s + b.durationSeconds, 0) / 60));
  const session: WorkoutSession = {
    id: `zwo_session_${Date.now()}`,
    discipline: 'cycling',
    title: workoutName,
    subtitle: `${totalMin} min • Importato da .ZWO`,
    durationMinutes: totalMin,
    estimatedTrimp: Math.round(totalMin * 1.65),
    intensity: 'moderate',
    targetZone: blocks.find((b) => b.type === 'work')?.zone ?? 'Z2',
    blocks,
  };

  return {
    id: `zwo_plan_${Date.now()}`,
    name: workoutName,
    discipline: 'cycling',
    weeksCount: 1,
    createdAt: new Date().toISOString(),
    source: 'zwo_import',
    sessions: [session],
  };
}

/**
 * Canale 3: Magic AI Import (Gemini 2.5 Flash BYOK).
 * Usa ESCLUSIVAMENTE l'header 'x-goog-api-key' (mai query string).
 */
export async function importPlanWithGemini(
  textPrompt: string,
  profile: UserProfile,
): Promise<CustomTrainingPlan> {
  const apiKey = profile.geminiApiKey?.trim();
  if (!apiKey) {
    throw new Error('Inserisci la tua Gemini API Key nelle Impostazioni per usare Magic AI Import.');
  }

  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

  const systemInstruction = `Sei un coach sportivo. Converti il testo utente in un JSON CustomTrainingPlan valido con campi:
{ "id": string, "name": string, "discipline": "cycling"|"running"|"bodyweight", "weeksCount": 1, "createdAt": ISOString, "source": "ai_import", "sessions": [{ "id": string, "discipline": "cycling"|"running"|"bodyweight", "title": string, "durationMinutes": number, "estimatedTrimp": number, "intensity": "low"|"moderate"|"high", "targetZone": "Z1"|"Z2"|"Z3"|"Z4"|"Z5", "blocks": [{ "id": string, "type": "warmup"|"work"|"rest"|"cooldown", "label": string, "durationSeconds": number, "zone": "Z1"|"Z2"|"Z3"|"Z4"|"Z5" }] }] }.
Rispondi SOLO con JSON valido.`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemInstruction}\n\nScheda da convertire:\n${textPrompt}` }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Errore Gemini API (${res.status}). Verifica la chiave API.`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Risposta vuota da Gemini.');
  }

  const parsed = JSON.parse(rawText);
  const validated = customTrainingPlanSchema.parse({
    ...parsed,
    createdAt: parsed.createdAt || new Date().toISOString(),
    source: 'ai_import',
  });
  return recalibratePlanForProfile(validated, profile);
}
