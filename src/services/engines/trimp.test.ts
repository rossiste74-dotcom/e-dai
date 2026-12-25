import { describe, expect, it } from 'vitest';
import {
  calculateClassicTrimp,
  calculateTrimpFromHistogram,
  classifyTrimp,
} from './trimp';

describe('trimp engine', () => {
  it('computes classic Banister TRIMP accurately', () => {
    const val = calculateClassicTrimp(60, 145, 55, 185);
    expect(val).toBeGreaterThan(95);
    expect(val).toBeLessThan(115);
  });

  it('uses integral method when histogram coverage >= 50%', () => {
    const res = calculateTrimpFromHistogram(
      60,
      [
        { bpm: 130, minutes: 30 },
        { bpm: 160, minutes: 20 },
      ],
      140,
      55,
      185,
    );
    expect(res.method).toBe('integral');
    expect(res.trimp).toBeGreaterThan(80);
  });

  it('falls back to classic method when histogram coverage < 50%', () => {
    const res = calculateTrimpFromHistogram(
      60,
      [{ bpm: 150, minutes: 10 }],
      145,
      55,
      185,
    );
    expect(res.method).toBe('classic');
    expect(res.trimp).toBe(calculateClassicTrimp(60, 145, 55, 185));
  });

  it('classifies TRIMP ranges correctly', () => {
    expect(classifyTrimp(40).level).toBe('recovery');
    expect(classifyTrimp(100).level).toBe('moderate');
    expect(classifyTrimp(180).level).toBe('hard');
    expect(classifyTrimp(260).level).toBe('exhaustive');
  });
});
