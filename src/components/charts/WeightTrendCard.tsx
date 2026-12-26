import { useMemo, useState } from 'react';
import { Plus, Scale } from 'lucide-react';
import { useAppState } from '../../state/AppStateContext';
import { cn } from '../../utils/cn';

export function WeightTrendCard() {
  const { profile, weightHistory, logWeight, bioAge } = useAppState();
  const [inputWeight, setInputWeight] = useState(String(profile.weightKg));
  const [savedFeedback, setSavedFeedback] = useState(false);

  const entries = useMemo(() => {
    if (weightHistory.length > 0) return weightHistory.slice(-30);
    return [{ date: new Date().toISOString().slice(0, 10), weightKg: profile.weightKg }];
  }, [weightHistory, profile.weightKg]);

  const latest = entries[entries.length - 1];
  const first = entries[0];
  const deltaKg = Number((latest.weightKg - first.weightKg).toFixed(1));

  // Build SVG polyline coordinates
  const chart = useMemo(() => {
    const w = 300;
    const h = 84;
    const padX = 10;
    const padY = 12;
    const vals = entries.map((e) => e.weightKg);
    if (profile.targetWeightKg) vals.push(profile.targetWeightKg);
    const minVal = Math.min(...vals) - 1;
    const maxVal = Math.max(...vals) + 1;
    const span = Math.max(1, maxVal - minVal);

    const toY = (kg: number) => h - padY - ((kg - minVal) / span) * (h - padY * 2);
    const points = entries.map((e, idx) => {
      const x =
        entries.length === 1
          ? w / 2
          : padX + (idx / (entries.length - 1)) * (w - padX * 2);
      return { x, y: toY(e.weightKg), entry: e };
    });

    const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath =
      points.length > 1
        ? `M ${points[0].x.toFixed(1)},${h - 4} L ${points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')} L ${points[points.length - 1].x.toFixed(1)},${h - 4} Z`
        : '';

    const targetY = profile.targetWeightKg ? toY(profile.targetWeightKg) : null;
    return { w, h, points, polyline, areaPath, targetY };
  }, [entries, profile.targetWeightKg]);

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(inputWeight.replace(',', '.'));
    if (!Number.isFinite(val) || val < 30 || val > 220) return;
    logWeight(val);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Andamento Peso</h2>
        </div>
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="font-bold text-zinc-100">{latest.weightKg.toFixed(1)} kg</span>
          {bioAge.bmi !== null && (
            <span className="rounded-md bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400">
              BMI {bioAge.bmi}
            </span>
          )}
          {entries.length > 1 && (
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                deltaKg < 0
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : deltaKg > 0
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'bg-zinc-800 text-zinc-400',
              )}
            >
              {deltaKg > 0 ? `+${deltaKg}` : deltaKg} kg
            </span>
          )}
        </div>
      </div>

      {/* SVG Line Chart */}
      <div className="rounded-xl bg-zinc-950/60 p-2">
        <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="h-24 w-full overflow-visible">
          {chart.targetY !== null && (
            <line
              x1="8"
              y1={chart.targetY}
              x2={chart.w - 8}
              y2={chart.targetY}
              stroke="#10b981"
              strokeWidth="1"
              strokeDasharray="4 4"
              opacity="0.6"
            />
          )}
          {chart.areaPath && <path d={chart.areaPath} fill="#38bdf8" opacity="0.14" />}
          {chart.points.length > 1 && (
            <polyline
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={chart.polyline}
            />
          )}
          {chart.points.map((p) => (
            <circle
              key={p.entry.date}
              cx={p.x}
              cy={p.y}
              r={p.entry.date === latest.date ? 4 : 2.8}
              fill={p.entry.date === latest.date ? '#10b981' : '#38bdf8'}
            >
              <title>{`${p.entry.date}: ${p.entry.weightKg} kg`}</title>
            </circle>
          ))}
        </svg>
        <div className="mt-1 flex items-center justify-between px-1 text-[10px] text-zinc-500">
          <span>{first.date}</span>
          {profile.targetWeightKg ? (
            <span className="text-emerald-400">Obiettivo: {profile.targetWeightKg} kg</span>
          ) : (
            <span>{entries.length} rilevazioni</span>
          )}
          <span>{latest.date}</span>
        </div>
      </div>

      {/* Aggiornamento rapido peso */}
      <form onSubmit={handleSaveWeight} className="flex items-center gap-2">
        <input
          type="number"
          step="0.1"
          min="30"
          max="220"
          value={inputWeight}
          onChange={(e) => setInputWeight(e.target.value)}
          aria-label="Peso di oggi in kg"
          placeholder="Peso oggi (kg)"
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-3.5 w-3.5" />
          {savedFeedback ? 'Salvato!' : 'Aggiorna'}
        </button>
      </form>
    </section>
  );
}
