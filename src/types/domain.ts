export type Discipline = 'bodyweight' | 'cycling' | 'running';
export type AppTab = 'dash' | Discipline;
export type EquipmentMode = 'bodyweight' | 'tai_chi' | 'home_weights_bands' | 'full_gym_machines';
export type CyclingProfile = 'bdc' | 'gravel' | 'mtb' | 'ebike';
export type ThemeMode = 'dark' | 'light';

export interface UserProfile {
  restingHr: number;
  maxHr: number;
  runningHrOffset: number;
  weightKg: number;
  birthYear?: number;
  heightCm?: number;
  targetWeightKg?: number;
  geminiApiKey?: string;
  garminPersonalApiKey?: string;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
  source?: 'manual' | 'garmin';
}

export interface HrHistogramBin {
  bpm: number;
  minutes: number;
}

export interface ActivityRecord {
  id: string;
  discipline: Discipline | 'other';
  sportLabel: string;
  title: string;
  startTime: string; // ISO
  endTime: string; // ISO
  durationMinutes: number;
  distanceKm?: number;
  elevationGainM?: number;
  caloriesKcal?: number;
  avgHr?: number;
  maxHr?: number;
  avgSpeedKmh?: number;
  hrHistogram?: HrHistogramBin[];
  trimp: number;
  trimpMethod: 'integral' | 'classic';
  executionScore?: number; // 10..100
  plannedSessionId?: string;
  source: 'health_connect' | 'manual' | 'player';
}

export interface SleepDayRecord {
  date: string; // YYYY-MM-DD
  totalMinutes: number;
  deepMinutes: number;
  remMinutes: number;
  lightMinutes: number;
  awakeMinutes: number;
  qualityScore: number; // 20..100
}

export interface DailyVitalsRecord {
  date: string; // YYYY-MM-DD
  rhr?: number; // bpm
  hrvRmssd?: number; // ms
  spo2?: number; // %
  respiratoryRate?: number; // breaths/min
  steps?: number;
  sleep?: SleepDayRecord;
  /** Native stress average from external wearable provider (e.g. Garmin 0-100), kept separate for comparison */
  externalStressAvg?: number;
  externalStressPeak?: number;
  bodyBatteryHigh?: number;
  bodyBatteryLow?: number;
  dataSource?: 'health_connect' | 'garmin' | 'merged';
}

export interface Vitals14dSnapshot {
  updatedAt: string;
  days: DailyVitalsRecord[];
  today: DailyVitalsRecord | null;
}

export type ReadinessColor = 'GREEN' | 'YELLOW' | 'RED';

export interface MorningReadiness {
  color: ReadinessColor;
  label: string;
  reason: string;
  rhrToday?: number;
  rhrBaseline14d?: number;
  rhrDiff: number;
  recentHighLoad28h: boolean;
}

export type BatteryStatus = 'OPTIMAL' | 'MODERATE' | 'CRITICAL_FATIGUE';
export type TrainingReactivity = 'PEAK' | 'REBUILDING' | 'DETRAINING' | 'RECOVERY';

export interface RecoveryBatteryState {
  recoveryScore: number; // 0..100
  trainingReadinessScore: number; // 0..100 (4 pillars: Sleep 30%, Recovery&Stress 30%, TRIMP rec 20%, ACWR 20%)
  batteryStatus: BatteryStatus;
  trainingLevelScore: number; // 0..100
  reactivity: TrainingReactivity;
  reactivityLabel: string;
  trimp3d: number;
  trimp14d: number;
  acwr: number;
  hoursSinceLastSession: number | null;
  suggestedMaxZone: 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5';
  suggestedMaxTrimp: number;
  sleepImpact: number;
  vitalsImpact: number;
  stressImpact: number;
  summary: string;
}

export interface UiPrefs {
  theme: ThemeMode;
  equipmentMode: EquipmentMode;
  cyclingProfile: CyclingProfile;
  lastTab: AppTab;
}
