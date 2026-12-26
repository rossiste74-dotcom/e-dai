import { useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles, Trophy } from 'lucide-react';
import { useAppState } from '../../state/AppStateContext';
import { cn } from '../../utils/cn';

export function BiologicalAgeCard() {
  const { bioAge, setSettingsOpen } = useAppState();
  const [showFactors, setShowFactors] = useState(false);

  const isYounger = bioAge.deltaYears <= -0.5;
  const isOlder = bioAge.deltaYears >= 0.5;

  const badgeTone = isYounger
    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
    : isOlder
      ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
      : 'border-sky-500/40 bg-sky-500/15 text-sky-400';

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Età Biologica vs Reale</h2>
        </div>
        <span className={cn('rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums', badgeTone)}>
          {bioAge.deltaYears > 0 ? `+${bioAge.deltaYears}` : bioAge.deltaYears} anni
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-3">
          <div className="text-[11px] text-zinc-400">Età Biologica</div>
          <div
            className={cn(
              'mt-0.5 text-3xl font-extrabold tabular-nums',
              isYounger ? 'text-emerald-400' : isOlder ? 'text-amber-400' : 'text-sky-400',
            )}
          >
            {bioAge.biologicalAge}
            <span className="ml-1 text-xs font-normal text-zinc-400">anni</span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-zinc-400">Età Reale</span>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="text-[10px] font-medium text-emerald-400 hover:underline"
            >
              Modifica
            </button>
          </div>
          <div className="mt-0.5 text-3xl font-extrabold tabular-nums text-zinc-200">
            {bioAge.chronologicalAge}
            <span className="ml-1 text-xs font-normal text-zinc-400">anni</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs text-zinc-300">
        <div className="flex items-center gap-1.5 font-semibold text-zinc-100">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>{bioAge.headline}</span>
        </div>
        <p className="mt-1 text-zinc-400">{bioAge.motivationTip}</p>
      </div>

      <button
        type="button"
        onClick={() => setShowFactors((v) => !v)}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-200"
      >
        {showFactors ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {showFactors ? 'Nascondi dettaglio 5 fattori' : 'Mostra dettaglio 5 fattori'}
      </button>

      {showFactors && (
        <div className="space-y-1.5 border-t border-zinc-800 pt-2.5">
          {bioAge.factors.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between rounded-xl bg-zinc-950/70 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-zinc-200">{f.label}</div>
                <div className="text-[11px] text-zinc-500">{f.detail}</div>
              </div>
              <span
                className={cn(
                  'ml-2 shrink-0 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums',
                  f.deltaYears < 0
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : f.deltaYears > 0
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-zinc-800 text-zinc-400',
                )}
              >
                {f.deltaYears > 0 ? `+${f.deltaYears}` : f.deltaYears}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
