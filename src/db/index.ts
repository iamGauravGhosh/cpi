import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { env } from "@/lib/env";
import * as schema from "./schema";

const FETCH_ATTEMPTS = 3;

function isRetryableFetchError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }
  const name = "name" in error ? String(error.name) : "";
  if (name === "AbortError") {
    return false;
  }
  return (
    name === "TypeError" ||
    name === "NeonDbError" ||
    ("message" in error &&
      /fetch failed|ECONNRESET|ETIMEDOUT|UND_ERR|socket/i.test(
        String(error.message),
      ))
  );
}

async function neonFetch(input: RequestInfo | URL, init?: RequestInit) {
  let lastError: unknown;
  for (let attempt = 0; attempt < FETCH_ATTEMPTS; attempt++) {
    try {
      return await fetch(input, { ...init, cache: "no-store" });
    } catch (error) {
      lastError = error;
      if (!isRetryableFetchError(error) || attempt === FETCH_ATTEMPTS - 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** attempt));
    }
  }
  throw lastError;
}

neonConfig.fetchFunction = neonFetch;

// HTTP driver: Next.js is unreliable over long-lived Neon WebSockets.
// Interactive db.transaction() is not supported; use db.batch() instead.
const sql = neon(env.DATABASE_URL, {
  fetchOptions: { cache: "no-store" },
});

export const db = drizzle({ client: sql, schema });
export type Database = typeof db;
export * from "./schema";
