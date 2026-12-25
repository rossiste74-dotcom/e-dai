export type StressTier = 'tier1_intraday' | 'tier2_daily' | 'tier3_proxy';
export type StressZone = 'rest' | 'low' | 'medium' | 'high';
export type StressAlertFlag = 'none' | 'elevated_load' | 'illness_risk';

export interface StressBucket {
  timestamp: string; // ISO 8601
  durationMinutes: number; // e.g. 15, 30 or 1440
  score: number; // 0-100
  zone: StressZone;
  source: StressTier;
  isSleepWindow?: boolean;
}

export interface DailyStressSummary {
  date: string; // YYYY-MM-DD
  avgScore: number; // 0-100
  peakScore: number; // 0-100
  restMinutes: number; // 0-25
  lowMinutes: number; // 26-50
  mediumMinutes: number; // 51-75
  highMinutes: number; // 76-100
  overnightScore?: number;
  tier: StressTier;
  alertFlag: StressAlertFlag;
  buckets?: StressBucket[];
}

export interface StressBaseline14d {
  hrvMean: number | null;
  hrvStd: number;
  rhrMean: number;
  rhrStd: number;
  rrMean: number | null;
  rrStd: number;
  stepsMean: number | null;
}

export interface StressAnalysisResult {
  today: DailyStressSummary;
  history14d: DailyStressSummary[];
  avg7d: number;
  trendDeltaVs7d: number; // positive = more stressed than 7d avg
  alertFlag: StressAlertFlag;
  explanation: string;
}
