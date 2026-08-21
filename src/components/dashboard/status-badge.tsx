import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type IssueStatus } from "@/lib/civic/constants";
import { cn } from "@/lib/utils";

const tone: Record<IssueStatus, string> = {
  reported:
    "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  filed:
    "border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  in_progress:
    "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  escalated:
    "border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  resolved:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export function StatusBadge({
  status,
  className,
}: {
  status: IssueStatus;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(tone[status], className)}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
