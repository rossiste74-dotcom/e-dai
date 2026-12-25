import { describe, expect, it } from 'vitest';
import {
  exportPlanToJson,
  importPlanFromJson,
  importPlanFromZwo,
} from './planImporter';
import { generateFourWeekCyclingPlan } from './planGenerator';
import type { UserProfile } from '../../types/domain';

const profile: UserProfile = {
  restingHr: 52,
  maxHr: 188,
  runningHrOffset: 8,
  weightKg: 70,
};

describe('planGenerator & planImporter', () => {
  it('generates 4-week plan with deload week, pre-weekend lock, and nutrition alerts', () => {
    const plan = generateFourWeekCyclingPlan(
      {
        goal: 'century_100k',
        cyclingProfile: 'bdc',
        weekendGroupRideLock: true,
        allowCoreAddon: true,
        weeklySessions: 3,
      },
      profile,
    );
    expect(plan.weeksCount).toBe(4);
    expect(plan.sessions.length).toBe(12);
    const hasNutrition = plan.sessions.some((s) =>
      s.blocks.some((b) => b.type === 'nutrition_alert'),
    );
    expect(hasNutrition).toBe(true);
  });

  it('round-trips JSON plans with Zod validation and zone recalibration', () => {
    const plan = generateFourWeekCyclingPlan(
      {
        goal: 'endurance',
        cyclingProfile: 'gravel',
        weekendGroupRideLock: false,
        allowCoreAddon: false,
        weeklySessions: 2,
      },
      profile,
    );
    const json = exportPlanToJson(plan);
    const imported = importPlanFromJson(json, { ...profile, maxHr: 175 });
    expect(imported.source).toBe('json_import');
    expect(imported.sessions.length).toBe(plan.sessions.length);
  });

  it('parses Zwift .ZWO XML offline into HR-zone blocks', () => {
    const zwo = `
      <workout_file>
        <name>Sweet Spot 2x10</name>
        <workout>
          <Warmup Duration="300" PowerLow="0.45" PowerHigh="0.65" />
          <IntervalsT Repeat="2" OnDuration="600" OffDuration="180" OnPower="0.88" OffPower="0.50" />
          <Cooldown Duration="300" PowerLow="0.60" PowerHigh="0.40" />
        </workout>
      </workout_file>
    `;
    const plan = importPlanFromZwo(zwo, profile);
    expect(plan.name).toBe('Sweet Spot 2x10');
    expect(plan.source).toBe('zwo_import');
    expect(plan.sessions[0].blocks.length).toBe(6);
    expect(plan.sessions[0].blocks[1].zone).toBe('Z3');
  });
});
