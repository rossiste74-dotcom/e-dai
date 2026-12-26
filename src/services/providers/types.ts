import type { DailyVitalsRecord, UserProfile, WeightEntry } from '../../types/domain';

export type ExternalProviderId = 'garmin';

export interface ExternalBiometricsResult {
  providerId: ExternalProviderId;
  providerLabel: string;
  days: DailyVitalsRecord[];
  weights: WeightEntry[];
  fetchedAt: string;
  warnings: string[];
}

export interface ProviderTestResult {
  ok: boolean;
  message: string;
}

/**
 * Pluggable interface for external wearable biometrics providers
 * (e.g. Garmin Personal API, Oura Personal Token, Polar, Fitbit).
 * All providers normalize their data into e-Dai's standard domain types.
 */
export interface ExternalBiometricsProvider {
  id: ExternalProviderId;
  label: string;
  isConfigured(profile: UserProfile): boolean;
  testConnection(apiKey: string): Promise<ProviderTestResult>;
  fetchLastDays(profile: UserProfile, daysCount?: number): Promise<ExternalBiometricsResult>;
}
