"use client";

import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MatchStatus } from "@/lib/utils/matching";

interface MatchStatusBadgeProps {
  status: MatchStatus;
  confidence?: number | null;
  showConfidence?: boolean;
  className?: string;
}

export function MatchStatusBadge({
  status,
  confidence,
  showConfidence = false,
  className,
}: MatchStatusBadgeProps) {
  const configs: Record<
    MatchStatus,
    {
      label: string;
      icon: React.ReactNode;
      className: string;
    }
  > = {
    matched: {
      label: "Matched",
      icon: <CheckCircle2 className="h-3 w-3" />,
      className:
        "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
    },
    unmatched: {
      label: "Unmatched",
      icon: <Circle className="h-3 w-3" />,
      className:
        "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
    },
    suggested: {
      label: "Suggested",
      icon: <Sparkles className="h-3 w-3" />,
      className:
        "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
    },
  };

  const config = configs[status];

  return (
    <Badge
      variant="outline"
      className={cn(config.className, className)}
    >
      {config.icon}
      <span>{config.label}</span>
      {showConfidence && confidence !== null && confidence !== undefined && (
        <span className="ml-1 opacity-75">
          ({Math.round(confidence * 100)}%)
        </span>
      )}
    </Badge>
  );
}

interface ConfidenceBadgeProps {
  confidence: number;
  className?: string;
}

export function ConfidenceBadge({ confidence, className }: ConfidenceBadgeProps) {
  const percentage = Math.round(confidence * 100);

  let colorClass = "bg-red-100 text-red-800 border-red-200";
  if (percentage >= 90) {
    colorClass = "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400";
  } else if (percentage >= 80) {
    colorClass = "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400";
  } else if (percentage >= 70) {
    colorClass = "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400";
  }

  return (
    <Badge variant="outline" className={cn(colorClass, className)}>
      {percentage}% match
    </Badge>
  );
}
