import type { RoutineCategory } from '../types/training';

export interface ProgramDaySlot {
  dayLabel: string; // e.g. "Giorno 1 • Lunedì"
  focus: string;
  routineId: string;
}

export interface BodyweightProgram {
  id: string;
  name: string;
  tagline: string;
  category: RoutineCategory;
  weeks: number;
  sessionsPerWeek: number;
  level: 'Tutti i livelli' | 'Intermedio' | 'Avanzato';
  goalSummary: string;
  weeklySchedule: ProgramDaySlot[];
  progressionNotes: string[];
}

export const BODYWEIGHT_PROGRAMS: BodyweightProgram[] = [
  {
    id: 'prog_skills_isometrics_4w',
    name: 'Skill, Leve & Controllo Scapolare',
    tagline: '4 settimane • 3 sedute/sett • Recupero attivo & tecnica',
    category: 'skills_isometrics',
    weeks: 4,
    sessionsPerWeek: 3,
    level: 'Tutti i livelli',
    goalSummary:
      'Costruisci spalle solide, core rigido (Hollow Hold) e progressioni di leva pulite senza accumulare fatica sistemica.',
    weeklySchedule: [
      { dayLabel: 'Giorno 1', focus: 'Scapole & Leve', routineId: 'skill_scapular_control' },
      { dayLabel: 'Giorno 2', focus: 'Isometrie Profonde', routineId: 'skill_isometric_holds' },
      { dayLabel: 'Giorno 3', focus: 'Skill & Equilibrio', routineId: 'skill_calisthenics_progressions' },
    ],
    progressionNotes: [
      'Sett. 1–2: cura l’allineamento scapolare e la respirazione costante in isometria.',
      'Sett. 3–4: aumenta la tenuta di +5″ o passa alle varianti più inclinate.',
    ],
  },
  {
    id: 'prog_active_ageing_4w',
    name: 'Active Ageing, Mobility & Longevità',
    tagline: '4 settimane • 4 sedute/sett • Anche, colonna & equilibrio',
    category: 'mobility_ageing',
    weeks: 4,
    sessionsPerWeek: 4,
    level: 'Tutti i livelli',
    goalSummary:
      'Sequenze anti-rigidità per sbloccare anche e torace, migliorare l’equilibrio monopodalico e proteggere le articolazioni negli anni.',
    weeklySchedule: [
      { dayLabel: 'Giorno 1', focus: 'Anche & Colonna', routineId: 'mobility_hips_spine_flow' },
      { dayLabel: 'Giorno 2', focus: 'Equilibrio & Longevità', routineId: 'mobility_active_ageing_balance' },
      { dayLabel: 'Giorno 3', focus: 'Pilates Core', routineId: 'mobility_pilates_trunk_control' },
      { dayLabel: 'Giorno 4', focus: 'Decompressione Totale', routineId: 'mobility_longevity_reset_16m' },
    ],
    progressionNotes: [
      'Sett. 1–2: movimenti lenti e controllati senza mai forzare oltre la soglia di comfort.',
      'Sett. 3–4: amplia l’escursione articolare (ROM) e prova il 90/90 senza mani a terra.',
    ],
  },
  {
    id: 'prog_micro_snacks_4w',
    name: 'Costanza Zero-Scuse (Micro-Workout)',
    tagline: '4 settimane • 5 snack/sett • 6–12 min tra lavoro e spostamenti',
    category: 'micro_snack',
    weeks: 4,
    sessionsPerWeek: 5,
    level: 'Tutti i livelli',
    goalSummary:
      'Mantieni ritmo metabolico, postura e mobilità anche nelle settimane più piene con blocchi lampo da 6 a 12 minuti.',
    weeklySchedule: [
      { dayLabel: 'Lunedì', focus: 'Reset Schiena 6′', routineId: 'micro_desk_reset_6m' },
      { dayLabel: 'Martedì', focus: 'Core Express 8′', routineId: 'micro_core_express_8m' },
      { dayLabel: 'Mercoledì', focus: 'Sblocco Anche 9′', routineId: 'micro_hips_spine_9m' },
      { dayLabel: 'Giovedì', focus: 'Scapole & Postura 7′', routineId: 'micro_posture_scapular_7m' },
      { dayLabel: 'Venerdì', focus: 'Richiamo Metabolico 12′', routineId: 'micro_power_booster_12m' },
    ],
    progressionNotes: [
      'Perfetto al mattino appena svegli o in pausa pranzo: zero attrezzatura.',
      'Nei giorni con più energia puoi concatenare 2 snack consecutivi (es. Mobilità + Core).',
    ],
  },
  {
    id: 'prog_hybrid_race_4w',
    name: 'Preparazione Gara Ibrida Corpo Libero',
    tagline: '4 settimane • 3–4 sedute/sett • Engine, forza & chipper',
    category: 'hybrid_race',
    weeks: 4,
    sessionsPerWeek: 4,
    level: 'Intermedio',
    goalSummary:
      'Allena forza resistente, esplosività orizzontale (Broad Jumps) e gestione della fatica in stile gara ibrida senza palestra.',
    weeklySchedule: [
      { dayLabel: 'Giorno 1', focus: 'Engine & Forza', routineId: 'hybrid_hyrox_bodyweight' },
      { dayLabel: 'Giorno 2', focus: 'Recupero Attivo Skill', routineId: 'skill_scapular_control' },
      { dayLabel: 'Giorno 3', focus: 'Chipper 200 Reps', routineId: 'hybrid_chipper_scaled' },
      { dayLabel: 'Giorno 4', focus: 'Simulazione Gara', routineId: 'hybrid_race_simulation_26m' },
    ],
    progressionNotes: [
      'Sett. 1–2: mantieni ritmo costante senza andare fuori giri nei primi 2 round.',
      'Sett. 3–4: aumenta la densità nei Broad Jumps e riduci le pause di transizione.',
    ],
  },
];
