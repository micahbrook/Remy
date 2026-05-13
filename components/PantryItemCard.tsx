"use client";

import { PantryItem, CATEGORY_EMOJI } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PantryItemCardProps {
  item: PantryItem;
  onTap?: () => void;
}

function getFillColor(level: number): string {
  if (level > 60) return "bg-success";
  if (level > 25) return "bg-accent";
  return "bg-error";
}

export function PantryItemCard({ item, onTap }: PantryItemCardProps) {
  return (
    <button
      onClick={onTap}
      className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:shadow-sm active:scale-[0.98] transition-all text-left"
    >
      <span className="text-2xl flex-shrink-0" role="img" aria-label={item.category}>
        {CATEGORY_EMOJI[item.category]}
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-foreground truncate">{item.name}</p>
        {item.brand && (
          <p className="text-xs text-text-secondary truncate">{item.brand}</p>
        )}
        <div className="mt-1.5 fill-bar">
          <div
            className={cn("fill-bar-inner", getFillColor(item.fill_level))}
            style={{ width: `${item.fill_level}%` }}
          />
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-medium text-foreground">
          {item.quantity} {item.unit !== "count" ? item.unit : ""}
        </p>
        <p className="text-xs text-text-secondary">{item.fill_level}%</p>
      </div>
    </button>
  );
}
