import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { WorkoutSession } from '../../types/training';

export interface WorkoutTickEvent {
  blockIndex: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  isPaused: boolean;
}

interface WorkoutServicePlugin {
  startWorkout(options: {
    title: string;
    discipline: string;
    blocks: Array<{
      id: string;
      label: string;
      durationSeconds: number;
      zone?: string;
      targetBpmMin?: number;
      targetBpmMax?: number;
      cadenceRpm?: string;
      notes?: string;
    }>;
  }): Promise<void>;
  pauseWorkout(): Promise<void>;
  resumeWorkout(): Promise<void>;
  skipBlock(): Promise<void>;
  stopWorkout(): Promise<void>;
  addListener(
    eventName: 'workoutTick',
    listenerFunc: (event: WorkoutTickEvent) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'workoutFinished',
    listenerFunc: () => void,
  ): Promise<PluginListenerHandle>;
}

const WorkoutService = registerPlugin<WorkoutServicePlugin>('WorkoutService');

export const workoutServiceBridge = {
  isNative(): boolean {
    return Capacitor.isNativePlatform();
  },

  async start(session: WorkoutSession): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await WorkoutService.startWorkout({
      title: session.title,
      discipline: session.discipline,
      blocks: session.blocks.map((b) => ({
        id: b.id,
        label: b.label,
        durationSeconds: b.durationSeconds,
        zone: b.zone,
        targetBpmMin: b.targetBpmMin,
        targetBpmMax: b.targetBpmMax,
        cadenceRpm: b.cadenceRpm,
        notes: b.notes,
      })),
    });
  },

  async pause(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await WorkoutService.pauseWorkout();
  },

  async resume(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await WorkoutService.resumeWorkout();
  },

  async skip(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await WorkoutService.skipBlock();
  },

  async stop(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await WorkoutService.stopWorkout();
  },

  async onTick(cb: (event: WorkoutTickEvent) => void): Promise<PluginListenerHandle | null> {
    if (!Capacitor.isNativePlatform()) return null;
    return WorkoutService.addListener('workoutTick', cb);
  },

  async onFinished(cb: () => void): Promise<PluginListenerHandle | null> {
    if (!Capacitor.isNativePlatform()) return null;
    return WorkoutService.addListener('workoutFinished', cb);
  },
};

export function playWebTone(frequency = 880, durationMs = 120): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close().catch(() => {});
    }, durationMs);
  } catch {
    // ignore audio restrictions
  }
}
