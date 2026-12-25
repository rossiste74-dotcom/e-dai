import type { UserProfile } from '../../types/domain';
import type {
  CustomTrainingPlan,
  TrainingConfig,
  WorkoutBlock,
  WorkoutSession,
} from '../../types/training';
import { calculateKarvonenZones, getZoneBounds } from '../engines/physiologyEngine';

const GOAL_TITLES: Record<TrainingConfig['goal'], string> = {
  strength: 'Mesociclo Forza & SFR',
  endurance: 'Mesociclo Fondo Aerobico',
  climbing: 'Mesociclo Salita & Soglia',
  century_100k: 'Mesociclo Granfondo 100K',
  mtb_explosiveness: 'Mesociclo Esplosività & Rilanci',
};

/**
 * Genera un piano di 4 settimane: 3 settimane di carico (+12%/settimana) + 1 settimana di scarico (-25%).
 * Include regola "salva-gambe" pre-weekend e blocchi nutrition_alert ogni 45 min sulle uscite lunghe.
 */
export function generateFourWeekCyclingPlan(
  config: TrainingConfig,
  profile: UserProfile,
): CustomTrainingPlan {
  const zones = calculateKarvonenZones(profile, 'cycling');
  const z1 = getZoneBounds(zones, 'Z1');
  const z2 = getZoneBounds(zones, 'Z2');
  const z3 = getZoneBounds(zones, 'Z3');
  const z4 = getZoneBounds(zones, 'Z4');
  const z5 = getZoneBounds(zones, 'Z5');

  const weekMultipliers = [1.0, 1.12, 1.25, 0.75];
  const sessions: WorkoutSession[] = [];

  for (let week = 1; week <= 4; week++) {
    const mult = weekMultipliers[week - 1];
    const isDeload = week === 4;

    // Sessione 1 (Infrasettimanale Qualità)
    const qualityMin = Math.round(50 * mult);
    const qualityZone =
      config.goal === 'mtb_explosiveness'
        ? z5
        : config.goal === 'climbing'
          ? z4
          : config.goal === 'strength'
            ? z3
            : z2;

    const qualityBlocks: WorkoutBlock[] = [
      { id: `w${week}_s1_wu`, type: 'warmup', label: 'Riscaldamento', durationSeconds: 600, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '90 rpm' },
      {
        id: `w${week}_s1_main`,
        type: 'work',
        label: isDeload ? 'Richiamo Agile (Scarico)' : `Blocco ${GOAL_TITLES[config.goal].replace('Mesociclo ', '')}`,
        durationSeconds: Math.max(900, (qualityMin - 20) * 60),
        zone: isDeload ? 'Z2' : qualityZone.id,
        targetBpmMin: (isDeload ? z2 : qualityZone).minBpm,
        targetBpmMax: (isDeload ? z2 : qualityZone).maxBpm,
        cadenceRpm: config.goal === 'strength' ? '50-55 rpm' : '90 rpm',
      },
      { id: `w${week}_s1_cd`, type: 'cooldown', label: 'Defaticamento', durationSeconds: 600, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
    ];

    if (config.allowCoreAddon) {
      qualityBlocks.push({
        id: `w${week}_s1_core`,
        type: 'exercise',
        label: 'Add-on Core & Mobilità (15′)',
        durationSeconds: 900,
        exerciseId: 'bw_04_plank_hold',
        zone: 'Z1',
        notes: 'Plank + Bird-Dog + Spider Lunges per stabilità post-uscita.',
      });
    }

    sessions.push({
      id: `plan_w${week}_quality`,
      discipline: 'cycling',
      cyclingProfile: config.cyclingProfile,
      title: `Sett. ${week}${isDeload ? ' (Scarico)' : ''} • Qualità`,
      subtitle: `${qualityMin} min • Target ${isDeload ? 'Z2' : qualityZone.id}`,
      durationMinutes: qualityMin + (config.allowCoreAddon ? 15 : 0),
      estimatedTrimp: Math.round(qualityMin * (isDeload ? 1.3 : 2.1)),
      intensity: isDeload ? 'low' : 'high',
      targetZone: isDeload ? 'Z2' : qualityZone.id,
      blocks: qualityBlocks,
    });

    // Sessione 2 (Pre-weekend Salva-Gambe)
    if (config.weekendGroupRideLock) {
      sessions.push({
        id: `plan_w${week}_presave`,
        discipline: 'cycling',
        cyclingProfile: config.cyclingProfile,
        title: `Sett. ${week} • Salva-Gambe Pre-Weekend`,
        subtitle: '35 min • Sgambata Z1 + Mobilità',
        durationMinutes: 35,
        estimatedTrimp: 35,
        intensity: 'low',
        targetZone: 'Z1',
        blocks: [
          { id: `w${week}_pre_1`, type: 'work', label: 'Sgambata Z1 Agile', durationSeconds: 1500, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm', notes: 'Zero acido lattico prima del lungo.' },
          { id: `w${week}_pre_2`, type: 'exercise', label: 'Sblocco Anche & Mobilità', durationSeconds: 600, exerciseId: 'bw_28_spider_lunges', zone: 'Z1' },
        ],
      });
    }

    // Sessione 3 (Lungo Weekend con nutrition_alert ogni 45 min)
    const baseLongMin = config.goal === 'century_100k' ? 120 : 90;
    const longMin = Math.round(baseLongMin * mult);
    const longBlocks: WorkoutBlock[] = [
      { id: `w${week}_l_wu`, type: 'warmup', label: 'Avvio Progressivo', durationSeconds: 600, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '88 rpm' },
    ];

    let remainingSec = Math.max(2700, (longMin - 20) * 60);
    let chunkIdx = 1;
    while (remainingSec > 0) {
      const seg = Math.min(2700, remainingSec); // 45 min
      longBlocks.push({
        id: `w${week}_l_seg_${chunkIdx}`,
        type: 'work',
        label: `Fondo Lungo Z2 (Tratta ${chunkIdx})`,
        durationSeconds: seg,
        zone: 'Z2',
        targetBpmMin: z2.minBpm,
        targetBpmMax: z2.maxBpm,
        cadenceRpm: '88-92 rpm',
      });
      remainingSec -= seg;
      if (remainingSec > 0) {
        longBlocks.push({
          id: `w${week}_l_nut_${chunkIdx}`,
          type: 'nutrition_alert',
          label: `Nutrizione & Sali (${chunkIdx * 45}′)`,
          durationSeconds: 30,
          zone: 'Z2',
          notes: 'Assumi 30-40g di carboidrati e 250ml di acqua/sali minerali.',
        });
      }
      chunkIdx++;
    }

    longBlocks.push({
      id: `w${week}_l_cd`,
      type: 'cooldown',
      label: 'Rientro Defaticante',
      durationSeconds: 600,
      zone: 'Z1',
      targetBpmMin: z1.minBpm,
      targetBpmMax: z1.maxBpm,
      cadenceRpm: '92 rpm',
    });

    sessions.push({
      id: `plan_w${week}_long`,
      discipline: 'cycling',
      cyclingProfile: config.cyclingProfile,
      title: `Sett. ${week}${isDeload ? ' (Scarico)' : ''} • Lungo Endurance`,
      subtitle: `${longMin} min • Avvisi nutrizione ogni 45′`,
      durationMinutes: longMin,
      estimatedTrimp: Math.round(longMin * 1.45),
      intensity: isDeload ? 'low' : 'moderate',
      targetZone: 'Z2',
      blocks: longBlocks,
    });
  }

  return {
    id: `plan_${config.goal}_${Date.now()}`,
    name: GOAL_TITLES[config.goal],
    discipline: 'cycling',
    goal: config.goal,
    weeksCount: 4,
    createdAt: new Date().toISOString(),
    source: 'generated',
    sessions,
  };
}
