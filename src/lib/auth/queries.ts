import "server-only";

import { count, desc, eq } from "drizzle-orm";

import { db, user } from "@/db";
import { parseUserRole, USER_ROLES, type UserRole } from "@/lib/auth/roles";

export async function getUserRoleCounts() {
  const [roleRows, bannedRows] = await Promise.all([
    db
      .select({
        role: user.role,
        total: count(),
      })
      .from(user)
      .groupBy(user.role),
    db
      .select({ total: count() })
      .from(user)
      .where(eq(user.banned, true)),
  ]);

  const byRole = Object.fromEntries(USER_ROLES.map((role) => [role, 0])) as Record<
    UserRole,
    number
  >;

  let total = 0;
  for (const row of roleRows) {
    const role = parseUserRole(row.role);
    const n = Number(row.total);
    byRole[role] += n;
    total += n;
  }

  return {
    total,
    banned: Number(bannedRows[0]?.total ?? 0),
    byRole,
  };
}

export async function getRecentUsers(limit = 8) {
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
    })
    .from(user)
    .orderBy(desc(user.createdAt))
    .limit(limit);
}
