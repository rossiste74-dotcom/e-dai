import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { CheckCircle2, Download, KeyRound, RefreshCw, Shield, Upload, Watch, X } from 'lucide-react';
import { useAppState } from '../state/AppStateContext';
import { userProfileSchema } from '../types/schemas';
import { exportBackupJson, importBackupJson } from '../services/storage/repositories';
import { healthConnectService } from '../services/native/healthConnect';
import { kvStore } from '../services/storage/kvStore';
import { garminPersonalApiProvider } from '../services/providers/garminPersonalApi';

export function SettingsModal() {
  const {
    profile,
    updateProfile,
    settingsOpen,
    setSettingsOpen,
    syncHealthConnect,
    isSyncingHealth,
    reloadAllFromStorage,
  } = useAppState();

  const [restingHr, setRestingHr] = useState(String(profile.restingHr));
  const [maxHr, setMaxHr] = useState(String(profile.maxHr));
  const [runningHrOffset, setRunningHrOffset] = useState(String(profile.runningHrOffset));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [birthYear, setBirthYear] = useState(String(profile.birthYear ?? 1974));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm ?? 175));
  const [targetWeightKg, setTargetWeightKg] = useState(
    profile.targetWeightKg ? String(profile.targetWeightKg) : '',
  );
  const [geminiApiKey, setGeminiApiKey] = useState(profile.geminiApiKey ?? '');
  const [garminPersonalApiKey, setGarminPersonalApiKey] = useState(
    profile.garminPersonalApiKey ?? '',
  );
  const [testingGarmin, setTestingGarmin] = useState(false);
  const [garminTestMsg, setGarminTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [backupInput, setBackupInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!settingsOpen) return null;

  const handleSaveProfile = () => {
    setStatusMsg(null);
    const parsed = userProfileSchema.safeParse({
      restingHr: Number(restingHr),
      maxHr: Number(maxHr),
      runningHrOffset: Number(runningHrOffset),
      weightKg: Number(weightKg),
      birthYear: Number(birthYear),
      heightCm: Number(heightCm),
      targetWeightKg: targetWeightKg.trim() ? Number(targetWeightKg) : undefined,
      geminiApiKey: geminiApiKey.trim() || undefined,
      garminPersonalApiKey: garminPersonalApiKey.trim() || undefined,
    });
    if (!parsed.success) {
      setStatusMsg('Controlla i valori inseriti (FC, anno nascita 1925-2015, altezza 120-230 cm).');
      return;
    }
    updateProfile(parsed.data);
    setStatusMsg('Profilo e impostazioni salvati.');
  };

  const handleTestGarmin = async () => {
    const key = garminPersonalApiKey.trim();
    if (!key) {
      setGarminTestMsg({ ok: false, text: 'Inserisci prima la tua Garmin Personal API Key.' });
      return;
    }
    setTestingGarmin(true);
    setGarminTestMsg(null);
    const res = await garminPersonalApiProvider.testConnection(key);
    setGarminTestMsg({ ok: res.ok, text: res.message });
    setTestingGarmin(false);
  };

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `edai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON scaricato.');
  };

  const handleImportBackup = () => {
    try {
      const { importedKeys } = importBackupJson(backupInput);
      reloadAllFromStorage();
      setBackupInput('');
      setStatusMsg(`Backup importato correttamente (${importedKeys} chiavi).`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Backup JSON non valido.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Impostazioni e-Dai"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 p-5 sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-100">Impostazioni</h2>
            <p className="text-[11px] text-zinc-400">
              Storage: {kvStore.isEncryptedNative() ? 'SQLCipher Cifrato (Keystore)' : 'Web LocalStorage'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Chiudi impostazioni"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {statusMsg && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {statusMsg}
          </div>
        )}

        <div className="space-y-4">
          {/* Profilo Fisiologico */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Profilo Cardio & Fisico
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-zinc-300">
                <span>FC Riposo (bpm)</span>
                <input
                  type="number"
                  value={restingHr}
                  onChange={(e) => setRestingHr(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-300">
                <span>FC Max (bpm)</span>
                <input
                  type="number"
                  value={maxHr}
                  onChange={(e) => setMaxHr(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-300">
                <span>Offset Corsa (+bpm)</span>
                <input
                  type="number"
                  value={runningHrOffset}
                  onChange={(e) => setRunningHrOffset(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-300">
                <span>Peso (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-300">
                <span>Anno di Nascita</span>
                <input
                  type="number"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-300">
                <span>Altezza (cm)</span>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </label>
              <label className="col-span-2 space-y-1 text-xs text-zinc-300">
                <span>Peso Obiettivo (kg, opzionale)</span>
                <input
                  type="number"
                  step="0.1"
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  placeholder="Es. 70.0"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
                />
              </label>
            </div>
          </div>

          {/* Gemini BYOK */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
              Gemini 2.5 Flash (BYOK Opzionale)
            </div>
            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="Incolla la tua Gemini API Key (opzionale)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500"
            />
            <p className="text-[11px] text-zinc-500">
              Inviata solo via header sicuro <code>x-goog-api-key</code>. Senza chiave resta attivo il Coach Offline.
            </p>
          </div>

          {/* Garmin Connect Personal API */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Watch className="h-3.5 w-3.5 text-sky-400" />
                Garmin Connect Personal API
              </div>
              {profile.garminPersonalApiKey && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Attiva
                </span>
              )}
            </div>
            <input
              type="password"
              value={garminPersonalApiKey}
              onChange={(e) => setGarminPersonalApiKey(e.target.value)}
              placeholder="Incolla la tua Garmin Personal API Key"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500"
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-zinc-500">
                Importa HRV, Respiro, SpO2, Stress nativo, Body Battery, Sonno e Peso (attività da Health Connect).
              </p>
              <button
                type="button"
                disabled={testingGarmin || !garminPersonalApiKey.trim()}
                onClick={() => void handleTestGarmin()}
                className="shrink-0 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-semibold text-sky-300 disabled:opacity-40"
              >
                {testingGarmin ? 'Test...' : 'Testa'}
              </button>
            </div>
            {garminTestMsg && (
              <div
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] ${
                  garminTestMsg.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                {garminTestMsg.text}
              </div>
            )}
            <p className="text-[10px] text-zinc-500">
              Generala su Garmin Connect Web → Impostazioni Account → Personal API Key. Salvata solo in SQLCipher locale (esclusa dai backup JSON).
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveProfile}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-zinc-950"
          >
            Salva Profilo
          </button>

          {/* Health Connect / Apple HealthKit */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Shield className="h-3.5 w-3.5 text-sky-400" />
              {Capacitor.getPlatform() === 'ios'
                ? 'Apple Salute (HealthKit)'
                : 'Health Connect (Android 14+)'}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isSyncingHealth}
                onClick={() => void syncHealthConnect(true)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500/15 py-2 text-xs font-semibold text-sky-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Sincronizza Ora
              </button>
              <button
                type="button"
                onClick={() => void healthConnectService.openSettings()}
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 py-2 text-xs font-medium text-zinc-300"
              >
                Permessi Sistema
              </button>
            </div>
          </div>

          {/* Backup JSON */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Backup Locale Cifrato / JSON (Zod)
            </h3>
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 py-2 text-xs font-semibold text-zinc-200"
            >
              <Download className="h-3.5 w-3.5" /> Esporta Backup JSON
            </button>
            <textarea
              rows={3}
              value={backupInput}
              onChange={(e) => setBackupInput(e.target.value)}
              placeholder="Incolla qui un backup JSON e-Dai per ripristinare..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-100 placeholder:text-zinc-500"
            />
            <button
              type="button"
              disabled={!backupInput.trim()}
              onClick={handleImportBackup}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-800 py-2 text-xs font-semibold text-zinc-100 disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" /> Importa Backup JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
