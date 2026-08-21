import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone?: "default" | "warn";
}) {
  return (
    <Card className={tone === "warn" && value > 0 ? "border-amber-500/30" : undefined}>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardDescription>{label}</CardDescription>
          <CardTitle className="font-heading text-3xl">{value}</CardTitle>
        </div>
        <span className="rounded-lg bg-muted p-2 text-muted-foreground">
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">{hint}</CardContent>
    </Card>
  );
}
