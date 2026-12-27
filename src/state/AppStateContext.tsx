import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ActivityRecord,
  AppTab,
  CyclingProfile,
  EquipmentMode,
  MorningReadiness,
  RecoveryBatteryState,
  ThemeMode,
  UiPrefs,
  UserProfile,
  Vitals14dSnapshot,
  WeightEntry,
} from '../types/domain';
import type { CustomTrainingPlan, TrainingConfig, WorkoutSession } from '../types/training';
import type { StressAnalysisResult } from '../types/stress';
import {
  activitiesRepo,
  flagsRepo,
  gymWeightsRepo,
  plansRepo,
  profileRepo,
  stressRepo,
  trainingConfigRepo,
  uiPrefsRepo,
  vitalsRepo,
  weightRepo,
} from '../services/storage/repositories';
import { applyTheme, getInitialTheme } from '../services/themeService';
import { calculateRecoveryBattery } from '../services/engines/coachEngine';
import { calculateMorningReadiness } from '../services/engines/physiologyEngine';
import { buildStressAnalysis14d } from '../services/engines/stressEngine';
import {
  calculateBiologicalAge,
  type BiologicalAgeResult,
} from '../services/engines/bioAgeEngine';
import { healthConnectService } from '../services/native/healthConnect';
import { calculateClassicTrimp } from '../services/engines/trimp';
import { garminPersonalApiProvider } from '../services/providers/garminPersonalApi';
import { mergeVitalsSnapshots } from '../services/providers/mergeVitals';

interface AppStateContextValue {
  profile: UserProfile;
  updateProfile: (next: UserProfile) => void;
  vitals: Vitals14dSnapshot;
  activities: ActivityRecord[];
  recordCompletedSession: (session: WorkoutSession, elapsedSeconds: number) => void;
  stress: StressAnalysisResult;
  battery: RecoveryBatteryState;
  readiness: MorningReadiness;
  bioAge: BiologicalAgeResult;
  weightHistory: WeightEntry[];
  logWeight: (weightKg: number, date?: string) => void;
  uiPrefs: UiPrefs;
  setTab: (tab: AppTab) => void;
  toggleTheme: () => void;
  setEquipmentMode: (mode: EquipmentMode) => void;
  setCyclingProfile: (cp: CyclingProfile) => void;
  trainingConfig: TrainingConfig;
  updateTrainingConfig: (next: TrainingConfig) => void;
  customPlans: CustomTrainingPlan[];
  addCustomPlan: (plan: CustomTrainingPlan) => void;
  removeCustomPlan: (id: string) => void;
  gymWeights: Record<string, number>;
  setGymWeight: (exerciseId: string, kg: number) => void;
  healthConnected: boolean;
  isSyncingHealth: boolean;
  syncError: string | null;
  garminSyncNotice: string | null;
  syncHealthConnect: (interactive?: boolean) => Promise<void>;
  activePlayerSession: WorkoutSession | null;
  openPlayer: (session: WorkoutSession) => void;
  closePlayer: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  reloadAllFromStorage: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(() => profileRepo.get());
  const [vitals, setVitals] = useState<Vitals14dSnapshot>(() => vitalsRepo.get());
  const [activities, setActivities] = useState<ActivityRecord[]>(() => activitiesRepo.getAll());
  const [uiPrefs, setUiPrefs] = useState<UiPrefs>(() => {
    const saved = uiPrefsRepo.get();
    return { ...saved, theme: getInitialTheme() };
  });
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>(() =>
    trainingConfigRepo.get(),
  );
  const [customPlans, setCustomPlans] = useState<CustomTrainingPlan[]>(() => plansRepo.getAll());
  const [gymWeights, setGymWeights] = useState<Record<string, number>>(() =>
    gymWeightsRepo.getAll(),
  );
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>(() => {
    const saved = weightRepo.getAll();
    if (saved.length > 0) return saved;
    const p = profileRepo.get();
    const today = new Date().toISOString().slice(0, 10);
    return [{ date: today, weightKg: p.weightKg }];
  });
  const [healthConnected, setHealthConnected] = useState<boolean>(() =>
    flagsRepo.isHealthConnected(),
  );
  const [isSyncingHealth, setIsSyncingHealth] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [garminSyncNotice, setGarminSyncNotice] = useState<string | null>(null);
  const [activePlayerSession, setActivePlayerSession] = useState<WorkoutSession | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tickMinute, setTickMinute] = useState(0);

  // Apply initial theme
  useEffect(() => {
    applyTheme(uiPrefs.theme);
  }, [uiPrefs.theme]);

  // Refresh live recovery battery every 60s
  useEffect(() => {
    const id = setInterval(() => setTickMinute((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const syncHealthConnect = useCallback(
    async (interactive = false) => {
      setIsSyncingHealth(true);
      setSyncError(null);
      setGarminSyncNotice(null);
      try {
        let baseDays = vitals.days;
        let hcError: string | null = null;

        try {
          const res = await healthConnectService.syncAll(profile, activities);
          if (res.permissionsRequired) {
            hcError = 'Concedi i permessi in Health Connect per sincronizzare i dati.';
            if (interactive) {
              await healthConnectService.openSettings();
            }
          } else {
            if (res.vitals.days.length > 0) {
              baseDays = res.vitals.days;
            }
            if (res.newActivities.length > 0) {
              const mergedActs = activitiesRepo.upsertMany(res.newActivities);
              setActivities(mergedActs);
            }
            flagsRepo.setHealthConnected(true);
            setHealthConnected(true);
          }
        } catch (err) {
          hcError =
            err instanceof Error ? err.message : 'Errore sincronizzazione Health Connect';
        }

        // Enrich with pluggable external biometrics provider (Garmin Personal API) if configured
        let finalVitals =
          baseDays.length > 0
            ? mergeVitalsSnapshots(baseDays, [], 30)
            : vitals;

        if (garminPersonalApiProvider.isConfigured(profile)) {
          try {
            const garminRes = await garminPersonalApiProvider.fetchLastDays(profile, 14);
            if (garminRes.days.length > 0) {
              finalVitals = mergeVitalsSnapshots(baseDays, garminRes.days, 30);
            }
            if (garminRes.weights.length > 0) {
              const nextWeights = weightRepo.mergeExternal(garminRes.weights);
              setWeightHistory(nextWeights);
              const latest = nextWeights[nextWeights.length - 1];
              if (latest && latest.weightKg !== profile.weightKg) {
                const updatedProfile = { ...profile, weightKg: latest.weightKg };
                profileRepo.save(updatedProfile);
                setProfile(updatedProfile);
              }
            }
            const metricTags: string[] = [];
            if (garminRes.days.some((d) => d.hrvRmssd !== undefined)) metricTags.push('HRV');
            if (garminRes.days.some((d) => d.respiratoryRate !== undefined)) metricTags.push('Respiro');
            if (garminRes.days.some((d) => d.spo2 !== undefined)) metricTags.push('SpO2');
            if (garminRes.days.some((d) => d.externalStressAvg !== undefined)) metricTags.push('Stress');
            if (garminRes.weights.length > 0) metricTags.push('Peso');
            setGarminSyncNotice(
              `Garmin sincronizzato (${garminRes.days.length}gg${metricTags.length > 0 ? `: ${metricTags.join(', ')}` : ''}).`,
            );
          } catch (gErr) {
            const msg = gErr instanceof Error ? gErr.message : 'Errore sync Garmin';
            setGarminSyncNotice(`Garmin: ${msg}`);
          }
        }

        if (finalVitals.days.length > 0) {
          vitalsRepo.save(finalVitals);
          setVitals(finalVitals);
        }

        if (hcError && !garminPersonalApiProvider.isConfigured(profile)) {
          setSyncError(hcError);
        } else if (hcError) {
          setSyncError(hcError);
        }
      } finally {
        setIsSyncingHealth(false);
      }
    },
    [activities, profile, vitals],
  );

  // Initial sync on first launch if vitals empty
  useEffect(() => {
    if (vitals.days.length === 0) {
      void syncHealthConnect(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateProfile = useCallback((next: UserProfile) => {
    profileRepo.save(next);
    setProfile(next);
  }, []);

  const setTab = useCallback((tab: AppTab) => {
    const next = uiPrefsRepo.save({ lastTab: tab });
    setUiPrefs(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setUiPrefs((prev) => {
      const nextTheme: ThemeMode = prev.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      return { ...prev, theme: nextTheme };
    });
  }, []);

  const setEquipmentMode = useCallback((mode: EquipmentMode) => {
    const next = uiPrefsRepo.save({ equipmentMode: mode });
    setUiPrefs(next);
  }, []);

  const setCyclingProfile = useCallback((cp: CyclingProfile) => {
    const next = uiPrefsRepo.save({ cyclingProfile: cp });
    setUiPrefs(next);
  }, []);

  const updateTrainingConfig = useCallback((next: TrainingConfig) => {
    trainingConfigRepo.save(next);
    setTrainingConfig(next);
  }, []);

  const addCustomPlan = useCallback((plan: CustomTrainingPlan) => {
    const next = plansRepo.add(plan);
    setCustomPlans(next);
  }, []);

  const removeCustomPlan = useCallback((id: string) => {
    const next = plansRepo.remove(id);
    setCustomPlans(next);
  }, []);

  const setGymWeight = useCallback((exerciseId: string, kg: number) => {
    const next = gymWeightsRepo.setWeight(exerciseId, kg);
    setGymWeights(next);
  }, []);

  const logWeight = useCallback(
    (weightKg: number, date?: string) => {
      if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 220) return;
      const rounded = Math.round(weightKg * 10) / 10;
      const entryDate = date ?? new Date().toISOString().slice(0, 10);
      const nextHistory = weightRepo.upsert({ date: entryDate, weightKg: rounded });
      setWeightHistory(nextHistory);
      const latest = nextHistory[nextHistory.length - 1];
      if (latest) {
        const nextProfile = { ...profile, weightKg: latest.weightKg };
        profileRepo.save(nextProfile);
        setProfile(nextProfile);
      }
    },
    [profile],
  );

  const recordCompletedSession = useCallback(
    (session: WorkoutSession, elapsedSeconds: number) => {
      const durMin = Math.max(1, Math.round(elapsedSeconds / 60));
      const now = new Date();
      const start = new Date(now.getTime() - elapsedSeconds * 1000);
      const estAvgHr =
        session.intensity === 'high'
          ? Math.round(profile.restingHr + (profile.maxHr - profile.restingHr) * 0.8)
          : session.intensity === 'moderate'
            ? Math.round(profile.restingHr + (profile.maxHr - profile.restingHr) * 0.68)
            : Math.round(profile.restingHr + (profile.maxHr - profile.restingHr) * 0.56);

      const trimp = calculateClassicTrimp(durMin, estAvgHr, profile.restingHr, profile.maxHr);
      const sportLabels = {
        bodyweight: 'Corpo Libero',
        cycling: 'Ciclismo',
        running: 'Corsa',
      };
      const record: ActivityRecord = {
        id: `player_${Date.now()}`,
        discipline: session.discipline,
        sportLabel: sportLabels[session.discipline],
        title: session.title,
        startTime: start.toISOString(),
        endTime: now.toISOString(),
        durationMinutes: durMin,
        caloriesKcal: Math.round(durMin * (session.intensity === 'high' ? 10 : 7)),
        avgHr: estAvgHr,
        trimp,
        trimpMethod: 'classic',
        executionScore: Math.min(100, Math.max(40, Math.round((durMin / Math.max(1, session.durationMinutes)) * 100))),
        plannedSessionId: session.id,
        source: 'player',
      };
      const merged = activitiesRepo.upsertMany([record]);
      setActivities(merged);
    },
    [profile],
  );

  const reloadAllFromStorage = useCallback(() => {
    setProfile(profileRepo.get());
    setVitals(vitalsRepo.get());
    setActivities(activitiesRepo.getAll());
    setUiPrefs(uiPrefsRepo.get());
    setTrainingConfig(trainingConfigRepo.get());
    setCustomPlans(plansRepo.getAll());
    setGymWeights(gymWeightsRepo.getAll());
    setWeightHistory(weightRepo.getAll());
    setHealthConnected(flagsRepo.isHealthConnected());
  }, []);

  const stress = useMemo(() => {
    return buildStressAnalysis14d({
      vitals14d: vitals.days,
      activities,
      fallbackRestingHr: profile.restingHr,
    });
  }, [vitals.days, activities, profile.restingHr]);

  useEffect(() => {
    if (stress.history14d.length > 0) {
      stressRepo.saveAll(stress.history14d);
    }
  }, [stress.history14d]);

  const battery = useMemo(() => {
    void tickMinute;
    return calculateRecoveryBattery(profile, vitals.days, activities, new Date(), stress.today);
  }, [profile, vitals.days, activities, tickMinute, stress.today]);

  const readiness = useMemo(
    () => calculateMorningReadiness(profile, vitals.days, activities, new Date(), stress.alertFlag),
    [profile, vitals.days, activities, stress.alertFlag],
  );

  const bioAge = useMemo(
    () =>
      calculateBiologicalAge({
        profile,
        vitals14d: vitals.days,
        activities,
        stress,
      }),
    [profile, vitals.days, activities, stress],
  );

  const value: AppStateContextValue = {
    profile,
    updateProfile,
    vitals,
    activities,
    recordCompletedSession,
    stress,
    battery,
    readiness,
    bioAge,
    weightHistory,
    logWeight,
    uiPrefs,
    setTab,
    toggleTheme,
    setEquipmentMode,
    setCyclingProfile,
    trainingConfig,
    updateTrainingConfig,
    customPlans,
    addCustomPlan,
    removeCustomPlan,
    gymWeights,
    setGymWeight,
    healthConnected,
    isSyncingHealth,
    syncError,
    garminSyncNotice,
    syncHealthConnect,
    activePlayerSession,
    openPlayer: setActivePlayerSession,
    closePlayer: () => setActivePlayerSession(null),
    settingsOpen,
    setSettingsOpen,
    reloadAllFromStorage,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
