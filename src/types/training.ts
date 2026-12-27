import type { CyclingProfile, Discipline } from './domain';

export type HeartRateZoneId = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5';

export interface HeartRateZone {
  id: HeartRateZoneId;
  name: string;
  minPct: number;
  maxPct: number;
  minBpm: number;
  maxBpm: number;
  rpe: string;
  purpose: string;
}

export type MuscleGroup =
  | 'quads'
  | 'posterior_chain'
  | 'calves'
  | 'core_antirotation'
  | 'upper_posture'
  | 'mobility';

export interface ExerciseVariant {
  name: string;
  cues: string;
  repsLabel: string;
  image?: string;
}

export type ExerciseVariantKey = 'bodyweight' | 'home_weights_bands' | 'full_gym_machines';

export interface DrylandExercise {
  id: string;
  cardNumber: number;
  image: string;
  muscleGroup: MuscleGroup;
  executionMode: 'reps' | 'timed';
  isIsometric?: boolean;
  sets: number;
  repsOrSeconds: number;
  restSeconds: number;
  benefitTip: string;
  variants: Record<ExerciseVariantKey, ExerciseVariant>;
}

export type RoutineCategory =
  | 'skills_isometrics'
  | 'mobility_ageing'
  | 'micro_snack'
  | 'hybrid_race'
  | 'tabata'
  | 'circuit'
  | 'advanced'
  | 'cycling_strength'
  | 'tai_chi';

export interface TabataRoutine {
  id: string;
  name: string;
  category: RoutineCategory;
  protocolLabel: string;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  durationMinutes: number;
  intensity: 'low' | 'moderate' | 'high';
  description: string;
  exerciseIds: string[];
}

export type BlockType =
  | 'warmup'
  | 'work'
  | 'rest'
  | 'cooldown'
  | 'exercise'
  | 'nutrition_alert';

export interface WorkoutBlock {
  id: string;
  type: BlockType;
  label: string;
  durationSeconds: number;
  zone?: HeartRateZoneId;
  targetBpmMin?: number;
  targetBpmMax?: number;
  cadenceRpm?: string;
  rpe?: string;
  exerciseId?: string;
  sets?: number;
  repsOrSeconds?: number;
  executionMode?: 'reps' | 'timed';
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  discipline: Discipline;
  title: string;
  subtitle?: string;
  durationMinutes: number;
  estimatedTrimp: number;
  intensity: 'low' | 'moderate' | 'high';
  targetZone?: HeartRateZoneId;
  cyclingProfile?: CyclingProfile;
  adaptedReason?: string;
  isAdapted?: boolean;
  isTabata?: boolean;
  workSeconds?: number;
  restSeconds?: number;
  rounds?: number;
  blocks: WorkoutBlock[];
}

export type TrainingGoal =
  | 'strength'
  | 'endurance'
  | 'climbing'
  | 'century_100k'
  | 'mtb_explosiveness';

export interface TrainingConfig {
  goal: TrainingGoal;
  cyclingProfile: CyclingProfile;
  weekendGroupRideLock: boolean;
  allowCoreAddon: boolean;
  weeklySessions: number;
}

export interface CustomTrainingPlan {
  id: string;
  name: string;
  discipline: Discipline;
  goal?: TrainingGoal;
  weeksCount: number;
  createdAt: string;
  source: 'generated' | 'json_import' | 'zwo_import' | 'ai_import';
  sessions: WorkoutSession[];
}

export interface ExecutionScoreResult {
  score: number; // 10..100
  label: string;
  durationDeltaPct: number;
  hrDeltaBpm?: number;
}

export interface WorkoutAiAnalysis {
  rating: number; // 1..5
  headline: string;
  comparisonWithHistory: string;
  physiologicalSummary: string;
  recoveryAdvice: string;
  nutritionAdvice: string;
  source: 'gemini' | 'offline_expert';
}

export interface DailyRecommendation {
  discipline: Discipline;
  session: WorkoutSession;
  reason: string;
  adaptationNote?: string;
}
