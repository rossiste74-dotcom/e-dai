import type { HrHistogramBin } from '../../types/domain';

export interface TrimpClassification {
  level: 'recovery' | 'moderate' | 'hard' | 'exhaustive';
  label: string;
  recoveryHours: number;
}

export interface TrimpResult {
  trimp: number;
  method: 'integral' | 'classic';
  classification: TrimpClassification;
}

/**
 * Banister TRIMP classico:
 * TRIMP = Duration(min) * deltaHR * 0.64 * exp(1.92 * deltaHR)
 */
export function calculateClassicTrimp(
  durationMinutes: number,
  avgHr: number,
  restingHr: number,
  maxHr: number,
): number {
  if (durationMinutes <= 0) return 0;
  const hrr = Math.max(30, maxHr - restingHr);
  const deltaHr = Math.max(0, Math.min(1.15, (avgHr - restingHr) / hrr));
  if (deltaHr <= 0) return 0;
  const raw = durationMinutes * deltaHr * 0.64 * Math.exp(1.92 * deltaHr);
  return Math.round(raw);
}

/**
 * Banister TRIMP integrale da istogramma FC a bin di 2 bpm.
 * Fallback automatico al classico se la copertura dei campioni è < 50%.
 */
export function calculateTrimpFromHistogram(
  durationMinutes: number,
  histogram: HrHistogramBin[] | undefined,
  avgHr: number | undefined,
  restingHr: number,
  maxHr: number,
): TrimpResult {
  const hrr = Math.max(30, maxHr - restingHr);
  const validBins = (histogram ?? []).filter(
    (b) => b.minutes > 0 && b.bpm >= 35 && b.bpm <= 230,
  );
  const coveredMinutes = validBins.reduce((sum, b) => sum + b.minutes, 0);

  if (durationMinutes > 0 && validBins.length > 0 && coveredMinutes >= durationMinutes * 0.5) {
    let total = 0;
    for (const bin of validBins) {
      const deltaHr = Math.max(0, Math.min(1.15, (bin.bpm - restingHr) / hrr));
      if (deltaHr > 0) {
        total += bin.minutes * deltaHr * 0.64 * Math.exp(1.92 * deltaHr);
      }
    }
    const trimp = Math.round(total);
    return {
      trimp,
      method: 'integral',
      classification: classifyTrimp(trimp),
    };
  }

  const fallbackHr = avgHr ?? Math.round(restingHr + hrr * 0.62);
  const trimp = calculateClassicTrimp(durationMinutes, fallbackHr, restingHr, maxHr);
  return {
    trimp,
    method: 'classic',
    classification: classifyTrimp(trimp),
  };
}

export function classifyTrimp(trimp: number): TrimpClassification {
  if (trimp < 60) {
    return { level: 'recovery', label: 'Recupero', recoveryHours: 12 };
  }
  if (trimp < 140) {
    return { level: 'moderate', label: 'Medio', recoveryHours: 24 };
  }
  if (trimp < 240) {
    return { level: 'hard', label: 'Impegnativo', recoveryHours: 48 };
  }
  return { level: 'exhaustive', label: 'Esaustivo', recoveryHours: 72 };
}
