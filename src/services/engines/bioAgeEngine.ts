import type {
  ActivityRecord,
  DailyVitalsRecord,
  UserProfile,
} from '../../types/domain';
import type { StressAnalysisResult } from '../../types/stress';

export interface BioAgeFactor {
  id: 'sport' | 'rhr' | 'hrv' | 'stress_sleep' | 'neat_bmi';
  label: string;
  deltaYears: number; // negative = younger, positive = older
  detail: string;
}

export interface BiologicalAgeResult {
  chronologicalAge: number;
  biologicalAge: number;
  deltaYears: number; // biologicalAge - chronologicalAge
  headline: string;
  motivationTip: string;
  bmi: number | null;
  factors: BioAgeFactor[];
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function roundHalf(val: number): number {
  return Math.round(val * 2) / 2;
}

/**
 * Calcola l'Età Biologica (stile Garmin Fitness Age) combinando:
 * 1. Attività sportiva (TRIMP 14gg + frequenza sessioni)
 * 2. FC a riposo (RHR media 14gg)
 * 3. HRV RMSSD rispetto alla norma per fascia d'età
 * 4. Stress SNA (media 7gg) & Qualità Sonno
 * 5. Passi giornalieri (NEAT) & BMI
 */
export function calculateBiologicalAge(params: {
  profile: UserProfile;
  vitals14d: DailyVitalsRecord[];
  activities: ActivityRecord[];
  stress: StressAnalysisResult;
  now?: Date;
}): BiologicalAgeResult {
  const { profile, vitals14d, activities, stress, now = new Date() } = params;
  const birthYear = profile.birthYear ?? 1974;
  const chronologicalAge = Math.max(16, Math.min(95, now.getFullYear() - birthYear));
  const nowMs = now.getTime();
  const ms14d = 14 * 24 * 3600 * 1000;

  const recent14Acts = activities.filter(
    (a) => nowMs - new Date(a.endTime).getTime() <= ms14d,
  );
  const trimp14d = Math.round(recent14Acts.reduce((s, a) => s + a.trimp, 0));
  const sessions14d = recent14Acts.length;

  // 1. Sport & Carico Aerobico (-3.5 a +2.5 anni)
  let sportDelta = 0;
  if (trimp14d >= 550 && sessions14d >= 4) sportDelta = -3.5;
  else if (trimp14d >= 350 && sessions14d >= 3) sportDelta = -2.5;
  else if (trimp14d >= 180 && sessions14d >= 2) sportDelta = -1.0;
  else if (trimp14d >= 80) sportDelta = 0.5;
  else sportDelta = 2.5;

  // 2. RHR media 14gg (-3.0 a +3.0 anni, riferimento 62 bpm)
  const rhrAvg =
    avg(vitals14d.map((d) => d.rhr).filter((v): v is number => typeof v === 'number')) ??
    profile.restingHr;
  const rhrDelta = roundHalf(Math.max(-3.0, Math.min(3.0, (rhrAvg - 62) * 0.2)));

  // 3. HRV RMSSD media 14gg vs norma attesa per età (-2.0 a +2.0 anni)
  const hrvAvg = avg(
    vitals14d.map((d) => d.hrvRmssd).filter((v): v is number => typeof v === 'number'),
  );
  const expectedHrv = Math.max(28, 72 - (chronologicalAge - 25) * 0.7);
  let hrvDelta = 0;
  if (hrvAvg !== null) {
    hrvDelta = roundHalf(Math.max(-2.0, Math.min(2.0, ((expectedHrv - hrvAvg) / 14))));
  }

  // 4. Stress SNA (media 7gg) & Sonno (-1.5 a +2.0 anni)
  const sleepAvgQ = avg(
    vitals14d
      .map((d) => d.sleep?.qualityScore)
      .filter((v): v is number => typeof v === 'number'),
  );
  let stressSleepDelta = 0;
  if (stress.avg7d <= 35) stressSleepDelta -= 1.0;
  else if (stress.avg7d >= 65) stressSleepDelta += 1.5;
  else if (stress.avg7d >= 52) stressSleepDelta += 0.5;

  if (sleepAvgQ !== null) {
    if (sleepAvgQ >= 78) stressSleepDelta -= 0.5;
    else if (sleepAvgQ < 55) stressSleepDelta += 0.5;
  }
  stressSleepDelta = roundHalf(Math.max(-1.5, Math.min(2.0, stressSleepDelta)));

  // 5. NEAT Passi & BMI (-1.5 a +2.0 anni)
  const stepsAvg = avg(
    vitals14d.map((d) => d.steps).filter((v): v is number => typeof v === 'number'),
  );
  const heightCm = profile.heightCm ?? 175;
  const heightM = heightCm > 0 ? heightCm / 100 : 1.75;
  const bmi =
    profile.weightKg > 0 && heightM > 0
      ? Number((profile.weightKg / (heightM * heightM)).toFixed(1))
      : null;

  let neatBmiDelta = 0;
  if (stepsAvg !== null) {
    if (stepsAvg >= 8500) neatBmiDelta -= 1.0;
    else if (stepsAvg >= 6000) neatBmiDelta -= 0.5;
    else if (stepsAvg < 3500) neatBmiDelta += 1.0;
  }
  if (bmi !== null) {
    if (bmi >= 18.5 && bmi <= 24.9) neatBmiDelta -= 0.5;
    else if (bmi >= 30) neatBmiDelta += 1.5;
    else if (bmi >= 26.5) neatBmiDelta += 0.5;
  }
  neatBmiDelta = roundHalf(Math.max(-1.5, Math.min(2.0, neatBmiDelta)));

  const factors: BioAgeFactor[] = [
    {
      id: 'sport',
      label: 'Attività Sportiva',
      deltaYears: sportDelta,
      detail: `${sessions14d} sessioni / ${trimp14d} TRIMP (14gg)`,
    },
    {
      id: 'rhr',
      label: 'Cuore a Riposo',
      deltaYears: rhrDelta,
      detail: `RHR media ${Math.round(rhrAvg)} bpm`,
    },
    {
      id: 'hrv',
      label: 'HRV (RMSSD)',
      deltaYears: hrvDelta,
      detail: hrvAvg !== null ? `${Math.round(hrvAvg)} ms vs norma ${Math.round(expectedHrv)}` : 'In attesa dati HRV',
    },
    {
      id: 'stress_sleep',
      label: 'Stress & Sonno',
      deltaYears: stressSleepDelta,
      detail: `Stress 7gg ${stress.avg7d}${sleepAvgQ !== null ? ` • Sonno ${Math.round(sleepAvgQ)}/100` : ''}`,
    },
    {
      id: 'neat_bmi',
      label: 'Passi & BMI',
      deltaYears: neatBmiDelta,
      detail: `${stepsAvg !== null ? `${Math.round(stepsAvg).toLocaleString('it-IT')} passi/g` : 'Passi --'}${bmi !== null ? ` • BMI ${bmi}` : ''}`,
    },
  ];

  const totalDelta = roundHalf(
    Math.max(-10, Math.min(10, factors.reduce((s, f) => s + f.deltaYears, 0))),
  );
  const biologicalAge = Math.max(18, Math.min(90, roundHalf(chronologicalAge + totalDelta)));
  const actualDelta = roundHalf(biologicalAge - chronologicalAge);

  const headline =
    actualDelta <= -1
      ? `Più giovane di ${Math.abs(actualDelta)} anni rispetto alla tua età!`
      : actualDelta >= 1
        ? `Margine di miglioramento: +${actualDelta} anni`
        : 'In linea con la tua età cronologica';

  // Pick the factor with highest (worst) delta to generate an actionable motivational tip
  const worst = [...factors].sort((a, b) => b.deltaYears - a.deltaYears)[0];
  let motivationTip = 'Ottimo ritmo! Mantieni costanza con 3–4 sessioni a settimana per conservare il vantaggio biologico.';
  if (worst && worst.deltaYears > 0) {
    if (worst.id === 'sport') {
      motivationTip = 'Aggiungi 2–3 sessioni aerobiche o Core nei prossimi 14gg per abbassare l’età biologica fino a -3 anni.';
    } else if (worst.id === 'stress_sleep') {
      motivationTip = 'Riduci lo stress SNA con una sessione di Tai-Chi o mobilità Z1 e cura la regolarità del sonno.';
    } else if (worst.id === 'neat_bmi') {
      motivationTip = 'Porta la media giornaliera sopra 8.000 passi e monitora il peso per guadagnare -1.5 anni biologici.';
    } else if (worst.id === 'rhr') {
      motivationTip = 'Il fondo aerobico in Z2 abbassa progressivamente la FC a riposo e ringiovanisce il sistema cardiovascolare.';
    } else if (worst.id === 'hrv') {
      motivationTip = 'Alterna giorni di carico e scarico per far risalire la HRV sopra la norma della tua fascia d’età.';
    }
  }

  return {
    chronologicalAge,
    biologicalAge,
    deltaYears: actualDelta,
    headline,
    motivationTip,
    bmi,
    factors,
  };
}
