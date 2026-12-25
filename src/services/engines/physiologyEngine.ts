import type {
  ActivityRecord,
  DailyVitalsRecord,
  Discipline,
  MorningReadiness,
  UserProfile,
} from '../../types/domain';
import type { StressAlertFlag } from '../../types/stress';
import type {
  ExecutionScoreResult,
  HeartRateZone,
  HeartRateZoneId,
  WorkoutBlock,
  WorkoutSession,
} from '../../types/training';
import { EXERCISE_CATALOG, getExerciseById } from '../../data/exerciseCatalog';

const ZONE_DEFS: Array<{
  id: HeartRateZoneId;
  name: string;
  minPct: number;
  maxPct: number;
  rpe: string;
  purpose: string;
}> = [
  { id: 'Z1', name: 'Recupero Attivo', minPct: 0.5, maxPct: 0.6, rpe: '1-2', purpose: 'Smaltimento metaboliti, capillarizzazione' },
  { id: 'Z2', name: 'Fondo / Endurance', minPct: 0.6, maxPct: 0.7, rpe: '3-4', purpose: 'Base aerobica, ossidazione lipidica' },
  { id: 'Z3', name: 'Medio / Tempo', minPct: 0.7, maxPct: 0.8, rpe: '5-6', purpose: 'Resistenza muscolare aerobica' },
  { id: 'Z4', name: 'Soglia Anaerobica', minPct: 0.8, maxPct: 0.9, rpe: '7-8', purpose: 'Tolleranza al lattato e soglia' },
  { id: 'Z5', name: 'VO2max / Fuorisoglia', minPct: 0.9, maxPct: 1.0, rpe: '9-10', purpose: 'Rilanci, sprint, picco aerobico' },
];

export function calculateKarvonenZones(
  profile: Pick<UserProfile, 'restingHr' | 'maxHr' | 'runningHrOffset'>,
  discipline: Discipline = 'cycling',
): HeartRateZone[] {
  const hrr = Math.max(30, profile.maxHr - profile.restingHr);
  const offset = discipline === 'running' ? profile.runningHrOffset : 0;

  return ZONE_DEFS.map((z) => {
    const minBpm = Math.min(
      profile.maxHr,
      Math.round(profile.restingHr + hrr * z.minPct + offset),
    );
    const maxBpm = Math.min(
      profile.maxHr,
      Math.round(profile.restingHr + hrr * z.maxPct + offset),
    );
    return {
      id: z.id,
      name: z.name,
      minPct: Math.round(z.minPct * 100),
      maxPct: Math.round(z.maxPct * 100),
      minBpm,
      maxBpm: Math.max(minBpm + 2, maxBpm),
      rpe: z.rpe,
      purpose: z.purpose,
    };
  });
}

export function getZoneBounds(
  zones: HeartRateZone[],
  zoneId: HeartRateZoneId,
): HeartRateZone {
  return zones.find((z) => z.id === zoneId) ?? zones[1];
}

export function calculateMorningReadiness(
  profile: Pick<UserProfile, 'restingHr'>,
  vitals14d: DailyVitalsRecord[],
  activities: ActivityRecord[],
  now: Date = new Date(),
  stressAlertFlag: StressAlertFlag = 'none',
): MorningReadiness {
  const rhrValues = vitals14d
    .map((d) => d.rhr)
    .filter((v): v is number => typeof v === 'number' && v >= 30 && v <= 120);

  const rhrBaseline14d =
    rhrValues.length > 0
      ? Math.round(rhrValues.reduce((s, v) => s + v, 0) / rhrValues.length)
      : profile.restingHr;

  const latestWithRhr = [...vitals14d]
    .sort((a, b) => b.date.localeCompare(a.date))
    .find((d) => typeof d.rhr === 'number');

  const rhrToday = latestWithRhr?.rhr ?? profile.restingHr;
  const rhrDiff = Math.round(rhrToday - rhrBaseline14d);

  const cutoff28h = now.getTime() - 28 * 3600 * 1000;
  const recentHighLoad28h = activities.some(
    (a) => new Date(a.endTime).getTime() >= cutoff28h && a.trimp >= 140,
  );

  if (stressAlertFlag === 'illness_risk') {
    return {
      color: 'RED',
      label: 'Semaforo Rosso',
      reason: 'Allerta stress (3gg ≥ 70 con HRV bassa e respiro elevato): riposo prioritario',
      rhrToday,
      rhrBaseline14d,
      rhrDiff,
      recentHighLoad28h,
    };
  }

  if (rhrDiff > 7) {
    return {
      color: 'RED',
      label: 'Semaforo Rosso',
      reason: `RHR +${rhrDiff} bpm rispetto alla baseline 14gg (${rhrBaseline14d} bpm)`,
      rhrToday,
      rhrBaseline14d,
      rhrDiff,
      recentHighLoad28h,
    };
  }

  if (rhrDiff >= 4 || recentHighLoad28h) {
    const reason =
      rhrDiff >= 4
        ? `RHR +${rhrDiff} bpm rispetto alla baseline 14gg`
        : 'Sessione intensa (TRIMP ≥ 140) nelle ultime 28h';
    return {
      color: 'YELLOW',
      label: 'Semaforo Giallo',
      reason,
      rhrToday,
      rhrBaseline14d,
      rhrDiff,
      recentHighLoad28h,
    };
  }

  return {
    color: 'GREEN',
    label: 'Semaforo Verde',
    reason:
      rhrDiff <= 0
        ? `RHR stabile (${rhrToday} bpm vs baseline ${rhrBaseline14d} bpm)`
        : `RHR nella norma (+${rhrDiff} bpm), pronto per caricare`,
    rhrToday,
    rhrBaseline14d,
    rhrDiff,
    recentHighLoad28h,
  };
}

export function adaptWorkoutSessionForFatigue(
  session: WorkoutSession,
  readiness: MorningReadiness,
  profile: UserProfile,
): WorkoutSession {
  const zones = calculateKarvonenZones(profile, session.discipline);
  const z1 = getZoneBounds(zones, 'Z1');
  const z2 = getZoneBounds(zones, 'Z2');

  if (readiness.color === 'GREEN') {
    return {
      ...session,
      blocks: session.blocks.map((b) => attachZoneBpm(b, zones)),
    };
  }

  if (readiness.color === 'RED') {
    const mobilityExercises = EXERCISE_CATALOG.filter(
      (e) => e.muscleGroup === 'mobility' || e.muscleGroup === 'core_antirotation',
    ).slice(0, 4);

    const blocks: WorkoutBlock[] = [
      {
        id: `${session.id}_red_warmup`,
        type: 'warmup',
        label: 'Respirazione & Mobilità Dolce',
        durationSeconds: 300,
        zone: 'Z1',
        targetBpmMin: z1.minBpm,
        targetBpmMax: z1.maxBpm,
        rpe: '1-2',
        notes: 'Frequenza bassa, rilascia tensioni muscolari.',
      },
      ...mobilityExercises.map<WorkoutBlock>((ex, idx) => ({
        id: `${session.id}_red_mob_${idx}`,
        type: 'exercise',
        label: ex.variants.bodyweight.name,
        durationSeconds: 180,
        exerciseId: ex.id,
        executionMode: 'timed',
        sets: 2,
        repsOrSeconds: 40,
        zone: 'Z1',
        targetBpmMin: z1.minBpm,
        targetBpmMax: z1.maxBpm,
        rpe: '2',
        notes: ex.variants.bodyweight.cues,
      })),
      {
        id: `${session.id}_red_cool`,
        type: 'cooldown',
        label: 'Defaticamento Rigenerante',
        durationSeconds: 180,
        zone: 'Z1',
        targetBpmMin: z1.minBpm,
        targetBpmMax: z1.maxBpm,
        rpe: '1',
      },
    ];

    return {
      ...session,
      title: 'Rigenerazione & Mobilità Z1',
      subtitle: '20 min • Adattata per Semaforo Rosso',
      durationMinutes: 20,
      estimatedTrimp: 22,
      intensity: 'low',
      targetZone: 'Z1',
      isAdapted: true,
      adaptedReason: 'Convertita in mobilità Z1 per semaforo rosso',
      blocks,
    };
  }

  // YELLOW adaptation
  if (session.discipline === 'bodyweight') {
    const reducedBlocks = session.blocks
      .filter((_, idx) => {
        // Reduce ~30% of exercise volume in Tabata/circuits
        if (!session.isTabata) return true;
        return idx < Math.ceil(session.blocks.length * 0.72);
      })
      .map((b) => {
        const nextSets = b.sets ? Math.max(1, Math.round(b.sets * 0.7)) : b.sets;
        return attachZoneBpm(
          {
            ...b,
            sets: nextSets,
            zone: b.zone === 'Z4' || b.zone === 'Z5' ? 'Z2' : b.zone,
          },
          zones,
        );
      });

    return {
      ...session,
      durationMinutes: Math.max(10, Math.round(session.durationMinutes * 0.75)),
      estimatedTrimp: Math.round(session.estimatedTrimp * 0.7),
      intensity: 'moderate',
      isAdapted: true,
      adaptedReason: 'Ridotte le serie del 30% per fatica residua',
      blocks: reducedBlocks,
    };
  }

  // Cycling / Running YELLOW: convert Z4/Z5 blocks to Z2 agile
  const adaptedBlocks = session.blocks.map((b) => {
    if (b.zone === 'Z4' || b.zone === 'Z5') {
      return {
        ...b,
        zone: 'Z2' as HeartRateZoneId,
        targetBpmMin: z2.minBpm,
        targetBpmMax: z2.maxBpm,
        cadenceRpm: session.discipline === 'cycling' ? '90 rpm' : b.cadenceRpm,
        rpe: '3-4',
        notes:
          session.discipline === 'cycling'
            ? 'Convertito da Z4/Z5 a Z2 agile (90 rpm) per recupero.'
            : 'Convertito da Z4/Z5 a passo aerobico facile Z2.',
      };
    }
    return attachZoneBpm(b, zones);
  });

  return {
    ...session,
    intensity: 'moderate',
    targetZone: session.targetZone === 'Z4' || session.targetZone === 'Z5' ? 'Z2' : session.targetZone,
    estimatedTrimp: Math.round(session.estimatedTrimp * 0.75),
    isAdapted: true,
    adaptedReason:
      session.discipline === 'cycling'
        ? 'Blocchi Z4/Z5 convertiti in Z2 agile (90 rpm) per semaforo giallo'
        : 'Intensità ridotta in Z2 aerobico per fatica residua',
    blocks: adaptedBlocks,
  };
}

function attachZoneBpm(block: WorkoutBlock, zones: HeartRateZone[]): WorkoutBlock {
  if (!block.zone) return block;
  const z = getZoneBounds(zones, block.zone);
  const ex = block.exerciseId ? getExerciseById(block.exerciseId) : undefined;
  return {
    ...block,
    targetBpmMin: block.targetBpmMin ?? z.minBpm,
    targetBpmMax: block.targetBpmMax ?? z.maxBpm,
    notes: block.notes ?? ex?.variants.bodyweight.cues,
  };
}

export function calculateWorkoutExecutionScore(
  actual: Pick<ActivityRecord, 'durationMinutes' | 'avgHr'>,
  planned: Pick<WorkoutSession, 'durationMinutes' | 'targetZone' | 'discipline'>,
  profile: UserProfile,
): ExecutionScoreResult {
  const durationDeltaPct =
    planned.durationMinutes > 0
      ? Math.round(((actual.durationMinutes - planned.durationMinutes) / planned.durationMinutes) * 100)
      : 0;

  // Duration penalty: up to 50 pts
  const durPenalty = Math.min(50, Math.abs(durationDeltaPct) * 0.8);

  let hrPenalty = 0;
  let hrDeltaBpm: number | undefined;

  if (actual.avgHr && planned.targetZone) {
    const zones = calculateKarvonenZones(profile, planned.discipline);
    const target = getZoneBounds(zones, planned.targetZone);
    const midTarget = Math.round((target.minBpm + target.maxBpm) / 2);
    hrDeltaBpm = Math.round(actual.avgHr - midTarget);
    if (actual.avgHr < target.minBpm) {
      hrPenalty = Math.min(40, (target.minBpm - actual.avgHr) * 1.8);
    } else if (actual.avgHr > target.maxBpm) {
      hrPenalty = Math.min(40, (actual.avgHr - target.maxBpm) * 1.8);
    }
  }

  const score = Math.max(10, Math.min(100, Math.round(100 - durPenalty - hrPenalty)));
  const label =
    score >= 85
      ? 'Esecuzione Eccellente'
      : score >= 65
        ? 'Buona Aderenza'
        : score >= 45
          ? 'Aderenza Parziale'
          : 'Fuori Target';

  return {
    score,
    label,
    durationDeltaPct,
    hrDeltaBpm,
  };
}
