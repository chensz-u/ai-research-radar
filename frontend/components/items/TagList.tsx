"use client";

interface TagListProps {
  tags: string[];
  activeTag?: string;
  onTagClick?: (tag: string) => void;
}

export default function TagList({ tags, activeTag, onTagClick }: TagListProps) {
  if (!tags || tags.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => {
        const isSelected = activeTag?.toLowerCase() === tag.toLowerCase();
        return (
          <button
            key={tag}
            type="button"
            disabled={!onTagClick}
            onClick={() => onTagClick?.(tag)}
            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide transition-all ${
              onTagClick 
                ? "cursor-pointer hover:scale-105" 
                : "cursor-default"
            } ${
              isSelected
                ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/20"
                : "bg-slate-800/80 text-slate-300 border border-slate-700/40 hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
}
