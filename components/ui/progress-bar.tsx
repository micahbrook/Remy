import { cn } from "@/lib/utils";

interface ProgressBarProps {
  step: number;
  total: number;
  className?: string;
}

export function ProgressBar({ step, total, className }: ProgressBarProps) {
  const pct = (step / total) * 100;
  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-text-secondary">
          Step {step} of {total}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-border overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
