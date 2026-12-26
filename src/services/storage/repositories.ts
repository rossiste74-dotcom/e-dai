import type {
  ActivityRecord,
  UiPrefs,
  UserProfile,
  Vitals14dSnapshot,
  WeightEntry,
} from '../../types/domain';
import type { CustomTrainingPlan, TrainingConfig } from '../../types/training';
import type { DailyStressSummary } from '../../types/stress';
import {
  backupPayloadSchema,
  stressHistorySchema,
  weightHistorySchema,
} from '../../types/schemas';
import { kvStore } from './kvStore';

export const STORAGE_KEYS = {
  PROFILE: 'edai_profile',
  VITALS_14D: 'edai_vitals_14d',
  STRESS_HISTORY: 'edai_stress_history',
  WEIGHT_HISTORY: 'edai_weight_history',
  ACTIVITIES: 'edai_activities',
  TRAINING_CONFIG: 'edai_training_config',
  CUSTOM_PLANS: 'edai_custom_plans',
  GYM_WEIGHTS: 'edai_gym_weights',
  UI_PREFS: 'edai_ui_prefs',
  HEALTH_CONNECTED: 'edai_health_connected',
  ONBOARDING_DONE: 'edai_onboarding_done',
} as const;

export const DEFAULT_PROFILE: UserProfile = {
  restingHr: 54,
  maxHr: 186,
  runningHrOffset: 8,
  weightKg: 72,
  birthYear: 1974,
  heightCm: 175,
};

export const DEFAULT_TRAINING_CONFIG: TrainingConfig = {
  goal: 'endurance',
  cyclingProfile: 'bdc',
  weekendGroupRideLock: true,
  allowCoreAddon: true,
  weeklySessions: 4,
};

export const DEFAULT_UI_PREFS: UiPrefs = {
  theme: 'dark',
  equipmentMode: 'bodyweight',
  cyclingProfile: 'bdc',
  lastTab: 'dash',
};

function readJson<T>(key: string, fallback: T): T {
  const raw = kvStore.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  kvStore.setItem(key, JSON.stringify(value));
}

export const profileRepo = {
  get(): UserProfile {
    return { ...DEFAULT_PROFILE, ...readJson<Partial<UserProfile>>(STORAGE_KEYS.PROFILE, {}) };
  },
  save(profile: UserProfile): void {
    writeJson(STORAGE_KEYS.PROFILE, profile);
  },
};

export const vitalsRepo = {
  get(): Vitals14dSnapshot {
    return readJson<Vitals14dSnapshot>(STORAGE_KEYS.VITALS_14D, {
      updatedAt: '',
      days: [],
      today: null,
    });
  },
  save(snapshot: Vitals14dSnapshot): void {
    writeJson(STORAGE_KEYS.VITALS_14D, snapshot);
  },
};

export const stressRepo = {
  getAll(): DailyStressSummary[] {
    const raw = readJson<unknown>(STORAGE_KEYS.STRESS_HISTORY, []);
    const parsed = stressHistorySchema.safeParse(raw);
    return parsed.success ? parsed.data : [];
  },
  saveAll(history: DailyStressSummary[]): void {
    const trimmed = [...history]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
    writeJson(STORAGE_KEYS.STRESS_HISTORY, trimmed);
  },
};

export const weightRepo = {
  getAll(): WeightEntry[] {
    const raw = readJson<unknown>(STORAGE_KEYS.WEIGHT_HISTORY, []);
    const parsed = weightHistorySchema.safeParse(raw);
    return parsed.success
      ? [...parsed.data].sort((a, b) => a.date.localeCompare(b.date))
      : [];
  },
  upsert(entry: WeightEntry): WeightEntry[] {
    const current = this.getAll().filter((e) => e.date !== entry.date);
    const next = [...current, entry]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-90);
    writeJson(STORAGE_KEYS.WEIGHT_HISTORY, next);
    return next;
  },
  mergeExternal(incoming: WeightEntry[]): WeightEntry[] {
    if (incoming.length === 0) return this.getAll();
    const byDate = new Map<string, WeightEntry>();
    for (const existing of this.getAll()) {
      byDate.set(existing.date, existing);
    }
    for (const entry of incoming) {
      const existing = byDate.get(entry.date);
      // Never overwrite a manual user entry on the same date
      if (existing && (existing.source ?? 'manual') === 'manual') {
        continue;
      }
      byDate.set(entry.date, { ...entry, source: entry.source ?? 'garmin' });
    }
    const next = Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-90);
    writeJson(STORAGE_KEYS.WEIGHT_HISTORY, next);
    return next;
  },
};

export const activitiesRepo = {
  getAll(): ActivityRecord[] {
    const items = readJson<ActivityRecord[]>(STORAGE_KEYS.ACTIVITIES, []);
    return items.sort(
      (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
    );
  },
  saveAll(activities: ActivityRecord[]): void {
    const sorted = [...activities].sort(
      (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
    );
    writeJson(STORAGE_KEYS.ACTIVITIES, sorted);
  },
  upsertMany(incoming: ActivityRecord[]): ActivityRecord[] {
    const existing = this.getAll();
    const byId = new Map(existing.map((a) => [a.id, a]));
    for (const act of incoming) {
      byId.set(act.id, act);
    }
    const merged = Array.from(byId.values());
    this.saveAll(merged);
    return this.getAll();
  },
};

export const trainingConfigRepo = {
  get(): TrainingConfig {
    return {
      ...DEFAULT_TRAINING_CONFIG,
      ...readJson<Partial<TrainingConfig>>(STORAGE_KEYS.TRAINING_CONFIG, {}),
    };
  },
  save(config: TrainingConfig): void {
    writeJson(STORAGE_KEYS.TRAINING_CONFIG, config);
  },
};

export const plansRepo = {
  getAll(): CustomTrainingPlan[] {
    return readJson<CustomTrainingPlan[]>(STORAGE_KEYS.CUSTOM_PLANS, []);
  },
  saveAll(plans: CustomTrainingPlan[]): void {
    writeJson(STORAGE_KEYS.CUSTOM_PLANS, plans);
  },
  add(plan: CustomTrainingPlan): CustomTrainingPlan[] {
    const next = [plan, ...this.getAll().filter((p) => p.id !== plan.id)];
    this.saveAll(next);
    return next;
  },
  remove(id: string): CustomTrainingPlan[] {
    const next = this.getAll().filter((p) => p.id !== id);
    this.saveAll(next);
    return next;
  },
};

export const gymWeightsRepo = {
  getAll(): Record<string, number> {
    return readJson<Record<string, number>>(STORAGE_KEYS.GYM_WEIGHTS, {});
  },
  setWeight(exerciseId: string, kg: number): Record<string, number> {
    const all = this.getAll();
    if (kg <= 0) {
      delete all[exerciseId];
    } else {
      all[exerciseId] = kg;
    }
    writeJson(STORAGE_KEYS.GYM_WEIGHTS, all);
    return all;
  },
};

export const uiPrefsRepo = {
  get(): UiPrefs {
    return { ...DEFAULT_UI_PREFS, ...readJson<Partial<UiPrefs>>(STORAGE_KEYS.UI_PREFS, {}) };
  },
  save(prefs: Partial<UiPrefs>): UiPrefs {
    const next = { ...this.get(), ...prefs };
    writeJson(STORAGE_KEYS.UI_PREFS, next);
    return next;
  },
};

export const flagsRepo = {
  isHealthConnected(): boolean {
    return kvStore.getItem(STORAGE_KEYS.HEALTH_CONNECTED) === 'true';
  },
  setHealthConnected(connected: boolean): void {
    kvStore.setItem(STORAGE_KEYS.HEALTH_CONNECTED, connected ? 'true' : 'false');
  },
  isOnboardingDone(): boolean {
    return kvStore.getItem(STORAGE_KEYS.ONBOARDING_DONE) === 'true';
  },
  setOnboardingDone(done: boolean): void {
    kvStore.setItem(STORAGE_KEYS.ONBOARDING_DONE, done ? 'true' : 'false');
  },
};

export function exportBackupJson(): string {
  const entries = kvStore.getAllEntries();
  // Strip sensitive API keys from plaintext JSON exports
  if (entries[STORAGE_KEYS.PROFILE]) {
    try {
      const parsed = JSON.parse(entries[STORAGE_KEYS.PROFILE]) as Record<string, unknown>;
      delete parsed.geminiApiKey;
      delete parsed.garminPersonalApiKey;
      entries[STORAGE_KEYS.PROFILE] = JSON.stringify(parsed);
    } catch {
      // keep as-is if unparseable
    }
  }
  const payload = {
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    app: 'e-Dai' as const,
    data: entries,
  };
  return JSON.stringify(payload, null, 2);
}

export function importBackupJson(rawJson: string): { importedKeys: number } {
  const parsed = JSON.parse(rawJson);
  const validated = backupPayloadSchema.parse(parsed);
  let importedKeys = 0;
  for (const [k, v] of Object.entries(validated.data)) {
    if (k.startsWith('edai_')) {
      kvStore.setItem(k, v);
      importedKeys++;
    }
  }
  return { importedKeys };
}
