import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";
import { isAdminRole, isStaffRole } from "@/lib/auth/roles";

export const getSession = cache(async () => {
  return auth.api.getSession({
    headers: await headers(),
    query: {
      disableCookieCache: true,
    },
  });
});

export async function requireSession() {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  return session;
}

export async function requireAdmin() {
  const session = await requireSession();

  if (!isAdminRole(session.user.role)) {
    redirect("/dashboard");
  }

  return session;
}

export async function requireStaff() {
  const session = await requireSession();

  if (!isStaffRole(session.user.role)) {
    redirect("/dashboard");
  }

  return session;
}
