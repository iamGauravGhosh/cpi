import type { IssueStatus } from "@/lib/civic/constants";

export function daysSince(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  return Math.max(0, Math.floor((Date.now() - value.getTime()) / 86_400_000));
}

export function formatDate(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  return value.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function isEscalationDue(input: {
  status: IssueStatus;
  createdAt: Date | string;
  waitDays: number;
  escalatedAt?: Date | string | null;
}) {
  if (input.status === "resolved") {
    return false;
  }

  const start = input.escalatedAt ?? input.createdAt;
  return daysSince(start) >= input.waitDays;
}

export function affectedCount(supportCount: number) {
  return supportCount + 1;
}
