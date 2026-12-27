import type {
  ActivityRecord,
  CyclingProfile,
  Discipline,
  EquipmentMode,
  MorningReadiness,
  RecoveryBatteryState,
  UserProfile,
} from '../../types/domain';
import type { DailyRecommendation, WorkoutSession } from '../../types/training';
import { TABATA_ROUTINES, buildWorkoutSessionFromRoutine } from '../../data/tabata';
import {
  adaptWorkoutSessionForFatigue,
  calculateKarvonenZones,
  getZoneBounds,
} from './physiologyEngine';

export function getCyclingPresets(
  profile: UserProfile,
  cyclingProfile: CyclingProfile,
): WorkoutSession[] {
  const zones = calculateKarvonenZones(profile, 'cycling');
  const z1 = getZoneBounds(zones, 'Z1');
  const z2 = getZoneBounds(zones, 'Z2');
  const z3 = getZoneBounds(zones, 'Z3');
  const z4 = getZoneBounds(zones, 'Z4');
  const z5 = getZoneBounds(zones, 'Z5');

  const labelMap: Record<CyclingProfile, string> = {
    bdc: 'BDC',
    gravel: 'Gravel',
    mtb: 'MTB',
    ebike: 'e-Bike',
  };
  const tag = labelMap[cyclingProfile];

  return [
    {
      id: `cyc_z2_endurance_${cyclingProfile}`,
      discipline: 'cycling',
      cyclingProfile,
      title: `Fondo Aerobico Z2 (${tag})`,
      subtitle: '60 min • Cadenza agile 90 rpm',
      durationMinutes: 60,
      estimatedTrimp: 85,
      intensity: 'moderate',
      targetZone: 'Z2',
      blocks: [
        { id: 'c1_wu', type: 'warmup', label: 'Riscaldamento Progressivo', durationSeconds: 600, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '85-90 rpm' },
        { id: 'c1_m1', type: 'work', label: 'Fondo Costante Z2', durationSeconds: 2400, zone: 'Z2', targetBpmMin: z2.minBpm, targetBpmMax: z2.maxBpm, cadenceRpm: '90 rpm' },
        { id: 'c1_nut', type: 'nutrition_alert', label: 'Idratazione & Sali', durationSeconds: 30, zone: 'Z2', notes: 'Bevi 200ml acqua con sali + 25g carboidrati.' },
        { id: 'c1_cd', type: 'cooldown', label: 'Defaticamento Agile', durationSeconds: 570, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
      ],
    },
    {
      id: `cyc_sfr_strength_${cyclingProfile}`,
      discipline: 'cycling',
      cyclingProfile,
      title: `Forza Resistente SFR (${tag})`,
      subtitle: '50 min • 4×5′ Z3 bassa cadenza',
      durationMinutes: 50,
      estimatedTrimp: 115,
      intensity: 'high',
      targetZone: 'Z3',
      blocks: [
        { id: 'c2_wu', type: 'warmup', label: 'Riscaldamento', durationSeconds: 600, zone: 'Z2', targetBpmMin: z2.minBpm, targetBpmMax: z2.maxBpm, cadenceRpm: '90 rpm' },
        { id: 'c2_w1', type: 'work', label: 'SFR #1 Salita Forza', durationSeconds: 300, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm, cadenceRpm: '50-55 rpm' },
        { id: 'c2_r1', type: 'rest', label: 'Recupero Agile', durationSeconds: 180, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
        { id: 'c2_w2', type: 'work', label: 'SFR #2 Salita Forza', durationSeconds: 300, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm, cadenceRpm: '50-55 rpm' },
        { id: 'c2_r2', type: 'rest', label: 'Recupero Agile', durationSeconds: 180, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
        { id: 'c2_w3', type: 'work', label: 'SFR #3 Salita Forza', durationSeconds: 300, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm, cadenceRpm: '50-55 rpm' },
        { id: 'c2_r3', type: 'rest', label: 'Recupero Agile', durationSeconds: 180, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
        { id: 'c2_w4', type: 'work', label: 'SFR #4 Salita Forza', durationSeconds: 300, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm, cadenceRpm: '50-55 rpm' },
        { id: 'c2_cd', type: 'cooldown', label: 'Defaticamento', durationSeconds: 660, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
      ],
    },
    {
      id: `cyc_over_under_${cyclingProfile}`,
      discipline: 'cycling',
      cyclingProfile,
      title: `Over-Under Soglia (${tag})`,
      subtitle: '55 min • 3×(3′ Z3 + 1′ Z4)',
      durationMinutes: 55,
      estimatedTrimp: 145,
      intensity: 'high',
      targetZone: 'Z4',
      blocks: [
        { id: 'c3_wu', type: 'warmup', label: 'Riscaldamento Progressivo', durationSeconds: 720, zone: 'Z2', targetBpmMin: z2.minBpm, targetBpmMax: z2.maxBpm, cadenceRpm: '90 rpm' },
        { id: 'c3_w1', type: 'work', label: 'Under Z3 #1', durationSeconds: 180, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm, cadenceRpm: '85 rpm' },
        { id: 'c3_o1', type: 'work', label: 'Over Z4 #1 Fuorisella', durationSeconds: 60, zone: 'Z4', targetBpmMin: z4.minBpm, targetBpmMax: z4.maxBpm, cadenceRpm: '80 rpm' },
        { id: 'c3_r1', type: 'rest', label: 'Recupero Attivo', durationSeconds: 240, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
        { id: 'c3_w2', type: 'work', label: 'Under Z3 #2', durationSeconds: 180, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm, cadenceRpm: '85 rpm' },
        { id: 'c3_o2', type: 'work', label: 'Over Z4 #2 Fuorisella', durationSeconds: 60, zone: 'Z4', targetBpmMin: z4.minBpm, targetBpmMax: z4.maxBpm, cadenceRpm: '80 rpm' },
        { id: 'c3_r2', type: 'rest', label: 'Recupero Attivo', durationSeconds: 240, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
        { id: 'c3_w3', type: 'work', label: 'Under Z3 #3', durationSeconds: 180, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm, cadenceRpm: '85 rpm' },
        { id: 'c3_o3', type: 'work', label: 'Over Z4 #3 Fuorisella', durationSeconds: 60, zone: 'Z4', targetBpmMin: z4.minBpm, targetBpmMax: z4.maxBpm, cadenceRpm: '80 rpm' },
        { id: 'c3_cd', type: 'cooldown', label: 'Defaticamento', durationSeconds: 780, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '95 rpm' },
      ],
    },
    {
      id: `cyc_micro_vo2_${cyclingProfile}`,
      discipline: 'cycling',
      cyclingProfile,
      title: `Micro-Ripetute 40"/20" VO2max (${tag})`,
      subtitle: '45 min • Rilanci esplosivi Z5',
      durationMinutes: 45,
      estimatedTrimp: 135,
      intensity: 'high',
      targetZone: 'Z5',
      blocks: [
        { id: 'c4_wu', type: 'warmup', label: 'Riscaldamento', durationSeconds: 600, zone: 'Z2', targetBpmMin: z2.minBpm, targetBpmMax: z2.maxBpm, cadenceRpm: '90 rpm' },
        ...Array.from({ length: 8 }, (_, idx) => ([
          { id: `c4_w_${idx}`, type: 'work' as const, label: `Rilancio Z5 #${idx + 1}`, durationSeconds: 40, zone: 'Z5' as const, targetBpmMin: z5.minBpm, targetBpmMax: z5.maxBpm, cadenceRpm: '100 rpm' },
          { id: `c4_r_${idx}`, type: 'rest' as const, label: `Recupero #${idx + 1}`, durationSeconds: 20, zone: 'Z1' as const, targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '85 rpm' },
        ])).flat(),
        { id: 'c4_cd', type: 'cooldown', label: 'Defaticamento', durationSeconds: 600, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '90 rpm' },
      ],
    },
    {
      id: `cyc_recovery_z1_${cyclingProfile}`,
      discipline: 'cycling',
      cyclingProfile,
      title: `Sgambata Rigenerante Z1 (${tag})`,
      subtitle: '35 min • Zero acido lattico',
      durationMinutes: 35,
      estimatedTrimp: 35,
      intensity: 'low',
      targetZone: 'Z1',
      blocks: [
        { id: 'c5_main', type: 'work', label: 'Pedalata Agile Z1', durationSeconds: 2100, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm, cadenceRpm: '90-95 rpm' },
      ],
    },
  ];
}

export function getRunningPresets(profile: UserProfile): WorkoutSession[] {
  const zones = calculateKarvonenZones(profile, 'running');
  const z1 = getZoneBounds(zones, 'Z1');
  const z2 = getZoneBounds(zones, 'Z2');
  const z3 = getZoneBounds(zones, 'Z3');
  const z4 = getZoneBounds(zones, 'Z4');

  return [
    {
      id: 'run_z2_base',
      discipline: 'running',
      title: 'Fondo Aerobico Z2',
      subtitle: `45 min • ${z2.minBpm}–${z2.maxBpm} bpm (+${profile.runningHrOffset} offset)`,
      durationMinutes: 45,
      estimatedTrimp: 78,
      intensity: 'moderate',
      targetZone: 'Z2',
      blocks: [
        { id: 'r1_wu', type: 'warmup', label: 'Avvio Facile & Mobilità', durationSeconds: 480, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
        { id: 'r1_m', type: 'work', label: 'Corsa Facile Z2', durationSeconds: 1920, zone: 'Z2', targetBpmMin: z2.minBpm, targetBpmMax: z2.maxBpm, notes: 'Respirazione nasale/conversazionale.' },
        { id: 'r1_cd', type: 'cooldown', label: 'Defaticamento Camminato', durationSeconds: 300, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
      ],
    },
    {
      id: 'run_tempo_hills',
      discipline: 'running',
      title: 'Tempo Run & Collinare',
      subtitle: `40 min • Blocchi in Z3 (${z3.minBpm}–${z3.maxBpm} bpm)`,
      durationMinutes: 40,
      estimatedTrimp: 112,
      intensity: 'high',
      targetZone: 'Z3',
      blocks: [
        { id: 'r2_wu', type: 'warmup', label: 'Riscaldamento Z1/Z2', durationSeconds: 600, zone: 'Z2', targetBpmMin: z2.minBpm, targetBpmMax: z2.maxBpm },
        { id: 'r2_t1', type: 'work', label: 'Tempo Z3 #1', durationSeconds: 600, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm },
        { id: 'r2_r1', type: 'rest', label: 'Recupero Facile', durationSeconds: 180, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
        { id: 'r2_t2', type: 'work', label: 'Tempo Z3 #2', durationSeconds: 600, zone: 'Z3', targetBpmMin: z3.minBpm, targetBpmMax: z3.maxBpm },
        { id: 'r2_cd', type: 'cooldown', label: 'Defaticamento', durationSeconds: 420, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
      ],
    },
    {
      id: 'run_speed_intervals',
      discipline: 'running',
      title: 'Richiami di Velocità Z4',
      subtitle: `38 min • 5×2′ Soglia (${z4.minBpm}–${z4.maxBpm} bpm)`,
      durationMinutes: 38,
      estimatedTrimp: 128,
      intensity: 'high',
      targetZone: 'Z4',
      blocks: [
        { id: 'r3_wu', type: 'warmup', label: 'Riscaldamento + Allunghi', durationSeconds: 600, zone: 'Z2', targetBpmMin: z2.minBpm, targetBpmMax: z2.maxBpm },
        ...Array.from({ length: 5 }, (_, idx) => ([
          { id: `r3_w_${idx}`, type: 'work' as const, label: `Ripetuta Soglia #${idx + 1}`, durationSeconds: 120, zone: 'Z4' as const, targetBpmMin: z4.minBpm, targetBpmMax: z4.maxBpm },
          { id: `r3_r_${idx}`, type: 'rest' as const, label: `Recupero Jog #${idx + 1}`, durationSeconds: 90, zone: 'Z1' as const, targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
        ])).flat(),
        { id: 'r3_cd', type: 'cooldown', label: 'Defaticamento', durationSeconds: 480, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
      ],
    },
    {
      id: 'run_recovery_z1',
      discipline: 'running',
      title: 'Recupero Rigenerante + Core',
      subtitle: '25 min • Passo leggerissimo Z1',
      durationMinutes: 25,
      estimatedTrimp: 32,
      intensity: 'low',
      targetZone: 'Z1',
      blocks: [
        { id: 'r4_run', type: 'work', label: 'Corsa Rigenerante Z1', durationSeconds: 1200, zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
        { id: 'r4_core', type: 'exercise', label: 'Bird-Dog & Mobilità Anche', durationSeconds: 300, exerciseId: 'bw_37_bird_dog', zone: 'Z1', targetBpmMin: z1.minBpm, targetBpmMax: z1.maxBpm },
      ],
    },
  ];
}

export function buildDailyRecommendation(params: {
  discipline: Discipline;
  profile: UserProfile;
  battery: RecoveryBatteryState;
  readiness: MorningReadiness;
  activities: ActivityRecord[];
  equipmentMode: EquipmentMode;
  cyclingProfile: CyclingProfile;
}): DailyRecommendation {
  const { discipline, profile, battery, readiness, activities, equipmentMode, cyclingProfile } = params;
  const last48hMs = Date.now() - 48 * 3600 * 1000;
  const recentSameDiscipline = activities.some(
    (a) => a.discipline === discipline && new Date(a.endTime).getTime() >= last48hMs && a.trimp >= 100,
  );

  if (discipline === 'bodyweight') {
    if (equipmentMode === 'tai_chi') {
      let routine = TABATA_ROUTINES.find((r) => r.id === 'taichi_morning_flow')!;
      let reason = 'Sequenza Tai-Chi fluida per respiro diaframmatico, centratura e mobilità.';

      if (readiness.color === 'RED' || battery.batteryStatus === 'CRITICAL_FATIGUE') {
        routine = TABATA_ROUTINES.find((r) => r.id === 'taichi_recovery_mobility')!;
        reason = 'Batteria bassa / semaforo rosso: Tai-Chi scarico e mobilità profonda Z1.';
      } else if (battery.reactivity === 'PEAK' && readiness.color === 'GREEN') {
        routine = TABATA_ROUTINES.find((r) => r.id === 'taichi_balance_rooting')!;
        reason = 'Recupero ottimale: Tai-Chi equilibrio monopodalico e radicamento in posizione bassa.';
      }

      const baseSession = buildWorkoutSessionFromRoutine(routine, 'tai_chi');
      return {
        discipline,
        session: baseSession,
        reason,
      };
    }

    if (equipmentMode === 'full_gym_machines') {
      let routine = TABATA_ROUTINES.find((r) => r.id === 'tabata_posterior_glute_power')!;
      let reason = 'Routine Palestra adattata alle macchine per forza resistente e postura.';

      if (readiness.color === 'RED' || battery.batteryStatus === 'CRITICAL_FATIGUE') {
        routine = TABATA_ROUTINES.find((r) => r.id === 'tabata_cycling_mobility_flow')!;
        reason = 'Semaforo rosso: lavoro leggero di mobilità e decompressione ai cavi.';
      } else if (battery.reactivity === 'PEAK') {
        routine = TABATA_ROUTINES.find((r) => r.id === 'tabata_a_forza_massa')!;
        reason = 'Batteria al picco: seduta macchine orientata a forza e potenza.';
      }

      const baseSession = buildWorkoutSessionFromRoutine(routine, 'full_gym_machines');
      const adapted = adaptWorkoutSessionForFatigue(baseSession, readiness, profile);
      return {
        discipline,
        session: adapted,
        reason,
        adaptationNote: adapted.adaptedReason,
      };
    }

    let routine = TABATA_ROUTINES.find((r) => r.id === 'tabata_c_core_stabilita')!;
    let reason = 'Equilibrio ottimale tra stabilità del core e carico metabolico.';

    if (readiness.color === 'RED' || battery.batteryStatus === 'CRITICAL_FATIGUE') {
      routine = TABATA_ROUTINES.find((r) => r.id === 'mobility_hips_spine_flow')!;
      reason = 'Semaforo rosso / batteria critica: Mobility Flow per sblocco anche, colonna e scarico.';
    } else if (recentSameDiscipline || readiness.color === 'YELLOW') {
      routine = TABATA_ROUTINES.find((r) => r.id === 'skill_scapular_control')!;
      reason = 'Recupero attivo: stabilità scapolare, leve e skill leggere senza accumulare fatica.';
    } else if (battery.reactivity === 'PEAK') {
      routine = TABATA_ROUTINES.find((r) => r.id === 'hybrid_hyrox_bodyweight')!;
      reason = 'Batteria al picco e recupero ottimale: seduta ibrida stile gara ad alta densità.';
    } else if (battery.reactivity === 'DETRAINING') {
      routine = TABATA_ROUTINES.find((r) => r.id === 'micro_power_booster_12m')!;
      reason = 'Ripresa graduale: micro-workout da 12 minuti per riattivare costanza e metabolismo.';
    }

    const baseSession = buildWorkoutSessionFromRoutine(routine, equipmentMode);
    const adapted = adaptWorkoutSessionForFatigue(baseSession, readiness, profile);
    return {
      discipline,
      session: adapted,
      reason,
      adaptationNote: adapted.adaptedReason,
    };
  }

  if (discipline === 'cycling') {
    const presets = getCyclingPresets(profile, cyclingProfile);
    let chosen = presets[0]; // Z2
    let reason = 'Base aerobica in Z2 per consolidare il volume senza accumulare fatica eccessiva.';

    if (readiness.color === 'RED' || battery.batteryStatus === 'CRITICAL_FATIGUE') {
      chosen = presets[4]; // Recovery Z1
      reason = 'Batteria bassa o semaforo rosso: sgambata rigenerante Z1.';
    } else if (battery.reactivity === 'PEAK' && !recentSameDiscipline && readiness.color === 'GREEN') {
      chosen = presets[2]; // Over-under
      reason = 'Forma al picco e gambe fresche: finestra ideale per qualità in soglia Over-Under.';
    } else if (battery.reactivity === 'REBUILDING' && readiness.color === 'GREEN') {
      chosen = presets[1]; // SFR
      reason = 'Fase di costruzione: lavoro di forza resistente SFR controllato.';
    } else if (recentSameDiscipline) {
      chosen = presets[0];
      reason = 'Hai già spinto in bici nelle ultime 48h: oggi lavoro agile in Z2.';
    }

    const adapted = adaptWorkoutSessionForFatigue(chosen, readiness, profile);
    return {
      discipline,
      session: adapted,
      reason,
      adaptationNote: adapted.adaptedReason,
    };
  }

  // Running
  const runPresets = getRunningPresets(profile);
  let chosen = runPresets[0]; // Z2 base
  let reason = 'Fondo aerobico Z2 tarato con il tuo offset cardiaca corsa.';

  if (readiness.color === 'RED' || battery.batteryStatus === 'CRITICAL_FATIGUE') {
    chosen = runPresets[3]; // Recovery Z1
    reason = 'Recupero prioritario: corsa rigenerante Z1 con mobilità finale.';
  } else if (battery.reactivity === 'PEAK' && !recentSameDiscipline && readiness.color === 'GREEN') {
    chosen = runPresets[2]; // Z4 intervals
    reason = 'Recupero ottimale e reattività al picco: richiami di velocità in Z4.';
  } else if (battery.reactivity === 'REBUILDING' && !recentSameDiscipline && readiness.color === 'GREEN') {
    chosen = runPresets[1]; // Tempo
    reason = 'Fase di costruzione: blocco Tempo Run progressivo in Z3.';
  } else if (recentSameDiscipline) {
    chosen = runPresets[0];
    reason = 'Corsa intensa recente: oggi fondo facile Z2 per proteggere tendini e articolazioni.';
  }

  const adapted = adaptWorkoutSessionForFatigue(chosen, readiness, profile);
  return {
    discipline,
    session: adapted,
    reason,
    adaptationNote: adapted.adaptedReason,
  };
}
