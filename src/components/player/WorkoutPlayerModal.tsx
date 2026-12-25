import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Pause, Play, SkipForward, Square, X } from 'lucide-react';
import type { WorkoutSession } from '../../types/training';
import { useAppState } from '../../state/AppStateContext';
import { getExerciseById, resolveExerciseImage, resolveExerciseVariant } from '../../data/exerciseCatalog';
import { playWebTone, workoutServiceBridge } from '../../services/native/workoutServiceBridge';
import { cn } from '../../utils/cn';

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function WorkoutPlayerModal({ session }: { session: WorkoutSession }) {
  const { closePlayer, recordCompletedSession, uiPrefs } = useAppState();
  const [blockIndex, setBlockIndex] = useState(0);
  const [remaining, setRemaining] = useState(session.blocks[0]?.durationSeconds ?? 60);
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const startedNativeRef = useRef(false);

  const currentBlock = session.blocks[blockIndex];
  const currentExercise = currentBlock?.exerciseId
    ? getExerciseById(currentBlock.exerciseId)
    : undefined;
  const upcomingExercise = useMemo(() => {
    if (currentExercise) return undefined;
    const nextWithEx = session.blocks
      .slice(blockIndex + 1)
      .find((b) => typeof b.exerciseId === 'string');
    return nextWithEx?.exerciseId ? getExerciseById(nextWithEx.exerciseId) : undefined;
  }, [currentExercise, session.blocks, blockIndex]);

  const displayedExercise = currentExercise ?? upcomingExercise;
  const isPreviewExercise = !currentExercise && Boolean(upcomingExercise);
  const variant = displayedExercise
    ? resolveExerciseVariant(displayedExercise, uiPrefs.equipmentMode)
    : undefined;

  const totalSeconds = useMemo(
    () => session.blocks.reduce((sum, b) => sum + b.durationSeconds, 0),
    [session.blocks],
  );

  // Start native foreground service if on Android
  useEffect(() => {
    if (!startedNativeRef.current) {
      startedNativeRef.current = true;
      void workoutServiceBridge.start(session);
    }

    let cleanupTick: (() => void) | undefined;
    let cleanupEnd: (() => void) | undefined;

    void workoutServiceBridge.onTick((ev) => {
      setBlockIndex(ev.blockIndex);
      setRemaining(ev.remainingSeconds);
      setElapsed(ev.elapsedSeconds);
      setIsPaused(ev.isPaused);
    }).then((h) => {
      if (h) cleanupTick = () => void h.remove();
    });

    void workoutServiceBridge.onFinished(() => {
      setIsFinished(true);
    }).then((h) => {
      if (h) cleanupEnd = () => void h.remove();
    });

    return () => {
      cleanupTick?.();
      cleanupEnd?.();
      void workoutServiceBridge.stop();
    };
  }, [session]);

  // Web/local timer fallback
  useEffect(() => {
    if (workoutServiceBridge.isNative() || isPaused || isFinished) return;

    const id = setInterval(() => {
      setElapsed((e) => e + 1);
      setRemaining((prev) => {
        if (prev <= 4 && prev > 1) playWebTone(660, 80);
        if (prev <= 1) {
          playWebTone(990, 160);
          if (blockIndex + 1 < session.blocks.length) {
            const nextIdx = blockIndex + 1;
            setBlockIndex(nextIdx);
            return session.blocks[nextIdx].durationSeconds;
          } else {
            setIsFinished(true);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [blockIndex, isPaused, isFinished, session.blocks]);

  const handlePauseToggle = () => {
    const next = !isPaused;
    setIsPaused(next);
    if (next) void workoutServiceBridge.pause();
    else void workoutServiceBridge.resume();
  };

  const handleSkip = () => {
    if (workoutServiceBridge.isNative()) {
      void workoutServiceBridge.skip();
      return;
    }
    if (blockIndex + 1 < session.blocks.length) {
      const nextIdx = blockIndex + 1;
      setBlockIndex(nextIdx);
      setRemaining(session.blocks[nextIdx].durationSeconds);
    } else {
      setIsFinished(true);
      setRemaining(0);
    }
  };

  const handleFinishAndSave = () => {
    void workoutServiceBridge.stop();
    if (elapsed >= 10) {
      recordCompletedSession(session, elapsed);
    }
    closePlayer();
  };

  const progressPct = totalSeconds > 0 ? Math.min(100, Math.round((elapsed / totalSeconds) * 100)) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Player allenamento ${session.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-zinc-100 pt-safe pb-safe"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold text-zinc-100">{session.title}</h2>
          <p className="text-[11px] text-zinc-400">
            Blocco {Math.min(blockIndex + 1, session.blocks.length)} / {session.blocks.length} • {progressPct}%
          </p>
        </div>
        <button
          type="button"
          onClick={handleFinishAndSave}
          aria-label="Chiudi player"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-zinc-900">
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        {isFinished ? (
          <div className="mx-auto flex max-w-sm flex-col items-center py-10 text-center">
            <CheckCircle2 className="h-16 w-16 text-emerald-400" />
            <h3 className="mt-4 text-2xl font-bold">Sessione Completata!</h3>
            <p className="mt-1 text-sm text-zinc-400">
              Tempo totale: {formatClock(elapsed)}
            </p>
            <button
              type="button"
              onClick={handleFinishAndSave}
              className="mt-6 w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-zinc-950"
            >
              Salva & Chiudi
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-md space-y-4 text-center">
            <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase text-emerald-400">
              {currentBlock?.type === 'rest'
                ? 'Recupero'
                : currentBlock?.type === 'nutrition_alert'
                  ? 'Nutrizione'
                  : currentBlock?.zone ?? 'Lavoro'}
            </span>

            <h3 className="text-2xl font-extrabold text-zinc-100">
              {currentExercise && variant ? variant.name : currentBlock?.label}
            </h3>

            {/* Countdown */}
            <div className="font-mono text-6xl font-black tracking-tight text-emerald-400 tabular-nums">
              {formatClock(remaining)}
            </div>

            {/* Targets */}
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-300">
              {currentBlock?.targetBpmMin && currentBlock?.targetBpmMax && (
                <span className="rounded-lg bg-zinc-900 px-2.5 py-1">
                  Target FC: <strong>{currentBlock.targetBpmMin}–{currentBlock.targetBpmMax} bpm</strong>
                </span>
              )}
              {currentBlock?.cadenceRpm && (
                <span className="rounded-lg bg-zinc-900 px-2.5 py-1">
                  Cadenza: <strong>{currentBlock.cadenceRpm}</strong>
                </span>
              )}
              {currentExercise && variant?.repsLabel && (
                <span className="rounded-lg bg-zinc-900 px-2.5 py-1">
                  Volume: <strong>{variant.repsLabel}</strong>
                </span>
              )}
            </div>

            {/* Exercise Visual (attivo o anteprima del prossimo esercizio) */}
            {displayedExercise && (
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
                {isPreviewExercise && (
                  <div className="bg-zinc-900 px-3 py-1.5 text-left text-[11px] font-semibold text-emerald-400">
                    Prossimo esercizio: {variant?.name}
                  </div>
                )}
                <img
                  src={resolveExerciseImage(displayedExercise, uiPrefs.equipmentMode)}
                  alt={variant?.name ?? currentBlock?.label}
                  className="mx-auto max-h-60 w-full bg-white object-contain p-2"
                />
                {variant?.cues && (
                  <p className="p-3 text-left text-xs text-zinc-300">{variant.cues}</p>
                )}
              </div>
            )}

            {!displayedExercise && currentBlock?.notes && (
              <p className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs text-zinc-300">
                {currentBlock.notes}
              </p>
            )}

            {/* Upcoming blocks */}
            <div className="space-y-1.5 text-left">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Sequenza blocchi
              </div>
              {session.blocks.slice(blockIndex, blockIndex + 4).map((b, offset) => (
                <div
                  key={b.id}
                  className={cn(
                    'flex items-center justify-between rounded-xl px-3 py-2 text-xs',
                    offset === 0
                      ? 'border border-emerald-500/40 bg-emerald-500/10 font-semibold text-emerald-300'
                      : 'bg-zinc-900/70 text-zinc-400',
                  )}
                >
                  <span className="truncate">{offset === 0 ? '▶ ' : '⏳ '}{b.label}</span>
                  <span className="ml-2 shrink-0 tabular-nums">{formatClock(b.durationSeconds)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      {!isFinished && (
        <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-4">
          <div className="mx-auto flex max-w-md items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleFinishAndSave}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400"
              aria-label="Termina allenamento"
            >
              <Square className="h-5 w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={handlePauseToggle}
              className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-bold text-zinc-950"
            >
              {isPaused ? <Play className="h-5 w-5 fill-current" /> : <Pause className="h-5 w-5" />}
              {isPaused ? 'Riprendi' : 'Pausa'}
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-200"
              aria-label="Salta blocco"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
