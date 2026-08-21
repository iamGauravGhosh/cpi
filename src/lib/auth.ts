import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import * as schema from "@/db/schema";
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
    transaction: true,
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
  plugins: [nextCookies()],
  advanced: {
    database: {
      joins: true,
    },
  },
});

export type Session = typeof auth.$Infer.Session;
