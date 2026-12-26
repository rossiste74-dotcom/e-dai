import { z } from 'zod';

export const userProfileSchema = z.object({
  restingHr: z.number().int().min(30).max(110),
  maxHr: z.number().int().min(120).max(230),
  runningHrOffset: z.number().int().min(-10).max(25),
  weightKg: z.number().min(30).max(220),
  birthYear: z.number().int().min(1925).max(2015),
  heightCm: z.number().int().min(120).max(230),
  targetWeightKg: z.number().min(35).max(200).optional(),
  geminiApiKey: z.string().optional(),
  garminPersonalApiKey: z.string().optional(),
});

export const weightEntrySchema = z.object({
  date: z.string(),
  weightKg: z.number().min(30).max(220),
  source: z.enum(['manual', 'garmin']).optional(),
});

export const weightHistorySchema = z.array(weightEntrySchema);

export const hrHistogramBinSchema = z.object({
  bpm: z.number().min(35).max(230),
  minutes: z.number().min(0),
});

export const activityRecordSchema = z.object({
  id: z.string().min(1),
  discipline: z.enum(['bodyweight', 'cycling', 'running', 'other']),
  sportLabel: z.string(),
  title: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  durationMinutes: z.number().min(0),
  distanceKm: z.number().min(0).optional(),
  elevationGainM: z.number().min(0).optional(),
  caloriesKcal: z.number().min(0).optional(),
  avgHr: z.number().min(35).max(230).optional(),
  maxHr: z.number().min(35).max(230).optional(),
  avgSpeedKmh: z.number().min(0).optional(),
  hrHistogram: z.array(hrHistogramBinSchema).optional(),
  trimp: z.number().min(0),
  trimpMethod: z.enum(['integral', 'classic']),
  executionScore: z.number().min(10).max(100).optional(),
  plannedSessionId: z.string().optional(),
  source: z.enum(['health_connect', 'manual', 'player']),
});

export const workoutBlockSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['warmup', 'work', 'rest', 'cooldown', 'exercise', 'nutrition_alert']),
  label: z.string().min(1),
  durationSeconds: z.number().min(5),
  zone: z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']).optional(),
  targetBpmMin: z.number().optional(),
  targetBpmMax: z.number().optional(),
  cadenceRpm: z.string().optional(),
  rpe: z.string().optional(),
  exerciseId: z.string().optional(),
  sets: z.number().int().min(1).optional(),
  repsOrSeconds: z.number().min(1).optional(),
  executionMode: z.enum(['reps', 'timed']).optional(),
  notes: z.string().optional(),
});

export const workoutSessionSchema = z.object({
  id: z.string().min(1),
  discipline: z.enum(['bodyweight', 'cycling', 'running']),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  durationMinutes: z.number().min(1),
  estimatedTrimp: z.number().min(0),
  intensity: z.enum(['low', 'moderate', 'high']),
  targetZone: z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']).optional(),
  cyclingProfile: z.enum(['bdc', 'gravel', 'mtb', 'ebike']).optional(),
  adaptedReason: z.string().optional(),
  isAdapted: z.boolean().optional(),
  isTabata: z.boolean().optional(),
  workSeconds: z.number().optional(),
  restSeconds: z.number().optional(),
  rounds: z.number().optional(),
  blocks: z.array(workoutBlockSchema).min(1),
});

export const customTrainingPlanSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  discipline: z.enum(['bodyweight', 'cycling', 'running']),
  goal: z
    .enum(['strength', 'endurance', 'climbing', 'century_100k', 'mtb_explosiveness'])
    .optional(),
  weeksCount: z.number().int().min(1).max(16).default(4),
  createdAt: z.string(),
  source: z.enum(['generated', 'json_import', 'zwo_import', 'ai_import']),
  sessions: z.array(workoutSessionSchema).min(1),
});

export const workoutAiAnalysisSchema = z.object({
  rating: z.number().int().min(1).max(5),
  headline: z.string().min(1),
  comparisonWithHistory: z.string().min(1),
  physiologicalSummary: z.string().min(1),
  recoveryAdvice: z.string().min(1),
  nutritionAdvice: z.string().min(1),
});

export const stressBucketSchema = z.object({
  timestamp: z.string(),
  durationMinutes: z.number().min(1),
  score: z.number().min(0).max(100),
  zone: z.enum(['rest', 'low', 'medium', 'high']),
  source: z.enum(['tier1_intraday', 'tier2_daily', 'tier3_proxy']),
  isSleepWindow: z.boolean().optional(),
});

export const dailyStressSummarySchema = z.object({
  date: z.string(),
  avgScore: z.number().min(0).max(100),
  peakScore: z.number().min(0).max(100),
  restMinutes: z.number().min(0),
  lowMinutes: z.number().min(0),
  mediumMinutes: z.number().min(0),
  highMinutes: z.number().min(0),
  overnightScore: z.number().min(0).max(100).optional(),
  tier: z.enum(['tier1_intraday', 'tier2_daily', 'tier3_proxy']),
  alertFlag: z.enum(['none', 'elevated_load', 'illness_risk']),
  buckets: z.array(stressBucketSchema).optional(),
});

export const stressHistorySchema = z.array(dailyStressSummarySchema);

export const backupPayloadSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  app: z.literal('e-Dai'),
  data: z.record(z.string(), z.string()),
});
