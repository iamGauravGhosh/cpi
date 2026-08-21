import "server-only";

import { createOpenRouter } from "@openrouter/ai-sdk-provider";

import { env } from "@/lib/env";

export const DEFAULT_OPENROUTER_MODEL = "openai/gpt-4o-mini";

export function getOpenRouter() {
  if (!env.OPENROUTER_API_KEY) {
    return null;
  }

  return createOpenRouter({
    apiKey: env.OPENROUTER_API_KEY,
  });
}

export function getOpenRouterModelId() {
  return env.OPENROUTER_MODEL ?? DEFAULT_OPENROUTER_MODEL;
}
