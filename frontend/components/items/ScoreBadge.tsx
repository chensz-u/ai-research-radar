"use client";

interface ScoreBadgeProps {
  score: number | null;
  label: string;
}

export default function ScoreBadge({ score, label }: ScoreBadgeProps) {
  if (score === null || score === undefined) return null;

  // Determine warm minimalist colors based on score value
  const getColorClasses = (val: number) => {
    if (val >= 85) return "bg-[#FDF2F0] border-[#FADCD8] text-[#C95B50]";
    if (val >= 70) return "bg-[#FFF9E6] border-[#FCE8B2] text-[#B45309]";
    return "bg-[#F5F5F3] border-[#E5E5E0] text-[#71716B]";
  };

  return (
    <div className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold ${getColorClasses(score)}`}>
      <span className="opacity-75 uppercase tracking-wide">{label}:</span>
      <span>{score}</span>
    </div>
  );
}
