import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin as adminPlugin } from "better-auth/plugins";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { ac, authRoles } from "@/lib/auth/permissions";
import { ADMIN_ROLE, DEFAULT_ROLE } from "@/lib/auth/roles";
import { env } from "@/lib/env";

function trustedOrigins(baseURL: string) {
  const origins = new Set([baseURL]);

  try {
    const url = new URL(baseURL);
    const alternateHost =
      url.hostname === "localhost"
        ? "127.0.0.1"
        : url.hostname === "127.0.0.1"
          ? "localhost"
          : null;

    if (alternateHost) {
      const port = url.port ? `:${url.port}` : "";
      origins.add(`${url.protocol}//${alternateHost}${port}`);
    }
  } catch {
    // BETTER_AUTH_URL is already validated by env.
  }

  return [...origins];
}

export const auth = betterAuth({
  appName: "CivicResolve",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: trustedOrigins(env.BETTER_AUTH_URL),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    // neon-http has no interactive transactions.
    transaction: false,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  databaseHooks: {
    user: {
      create: {
        async before(user) {
          if (
            env.ADMIN_EMAIL &&
            user.email.toLowerCase() === env.ADMIN_EMAIL.toLowerCase()
          ) {
            return { data: { ...user, role: ADMIN_ROLE } };
          }
        },
      },
    },
  },
  plugins: [
    adminPlugin({
      ac,
      roles: authRoles,
      defaultRole: DEFAULT_ROLE,
      adminRoles: [ADMIN_ROLE],
    }),
    nextCookies(),
  ],
  advanced: {
    database: {
      // Nested lateral joins over neon-http are flaky; two simple queries are
      // more reliable for session + user lookup.
      joins: false,
    },
  },
});

export type Session = typeof auth.$Infer.Session;
