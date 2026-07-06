"use client";

interface TagListProps {
  tags: string[];
  activeTag?: string;
  onTagClick?: (tag: string) => void;
}

export default function TagList({ tags, activeTag, onTagClick }: TagListProps) {
  if (!tags || tags.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((tag) => {
        const isSelected = activeTag?.toLowerCase() === tag.toLowerCase();
        return (
          <button
            key={tag}
            type="button"
            disabled={!onTagClick}
            onClick={() => onTagClick?.(tag)}
            className={`rounded px-1.5 py-0.5 text-[9px] font-semibold tracking-wide transition-all ${
              onTagClick 
                ? "cursor-pointer" 
                : "cursor-default"
            } ${
              isSelected
                ? "bg-[#A75D34] text-white"
                : "bg-[#FAF7F2] text-[#6C6359] border border-[#E2DCD5] hover:bg-[#F5EFEB] hover:text-[#2D2A26]"
            }`}
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
}
