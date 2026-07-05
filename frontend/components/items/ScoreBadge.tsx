"use client";

interface ScoreBadgeProps {
  score: number | null;
  label: string;
}

export default function ScoreBadge({ score, label }: ScoreBadgeProps) {
  if (score === null || score === undefined) return null;

  // Determine colors based on score value
  const getColorClasses = (val: number) => {
    if (val >= 85) return "bg-rose-500/10 border-rose-500/30 text-rose-400";
    if (val >= 70) return "bg-indigo-500/10 border-indigo-500/30 text-indigo-400";
    return "bg-slate-500/10 border-slate-500/30 text-slate-400";
  };

  return (
    <div className={`flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${getColorClasses(score)}`}>
      <span className="opacity-80 uppercase tracking-wider">{label}:</span>
      <span>{score}</span>
    </div>
  );
}
