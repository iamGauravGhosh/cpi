export const USER_ROLES = ["user", "officer", "supervisor", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const DEFAULT_ROLE: UserRole = "user";
export const ADMIN_ROLE: UserRole = "admin";

export const ROLE_LABELS: Record<UserRole, string> = {
  user: "User",
  officer: "Officer",
  supervisor: "Supervisor",
  admin: "Admin",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  user: "Normal account. Report civic issues, track complaints, and escalate if an officer does not act.",
  officer: "First person to handle a civic complaint for a department.",
  supervisor:
    "Higher authority. Takes over when an officer does not resolve a complaint.",
  admin: "Manage users and assign roles. Not a civic complaint handler.",
};

export const COMPLAINT_PATH = [
  {
    title: "User reports the issue",
    body: "The complaint is assigned to an officer in the relevant department.",
  },
  {
    title: "Officer must act",
    body: "The officer inspects, updates status, and works toward a resolution.",
  },
  {
    title: "If the officer does not work",
    body: "After the waiting period, the user escalates to a Supervisor. The officer is not the last stop.",
  },
  {
    title: "If it is still unresolved",
    body: "CivicResolve points to the official grievance, appeal, or RTI path with a ready-to-edit draft.",
  },
] as const;

export function isUserRole(value: string): value is UserRole {
  return USER_ROLES.includes(value as UserRole);
}

export function parseUserRole(role?: string | null): UserRole {
  const primary = role?.split(",")[0]?.trim();
  if (primary === "citizen") {
    return DEFAULT_ROLE;
  }
  return primary && isUserRole(primary) ? primary : DEFAULT_ROLE;
}

export function isAdminRole(role?: string | null): boolean {
  return (role ?? "")
    .split(",")
    .map((value) => value.trim())
    .includes(ADMIN_ROLE);
}

export function isStaffRole(role?: string | null): boolean {
  const parsed = parseUserRole(role);
  return parsed === "officer" || parsed === "supervisor" || parsed === "admin";
}
