import "server-only";

import { createOpenRouter } from "@openrouter/ai-sdk-provider";

import { env } from "@/lib/env";

export const DEFAULT_OPENROUTER_MODEL = "~openai/gpt-luna-latest";
export const DEFAULT_OPENROUTER_DECISIONS_MODEL =
  "openai/gpt-6-luna-decisions";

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

export function getOpenRouterDecisionsModelId() {
  return (
    env.OPENROUTER_DECISIONS_MODEL ?? DEFAULT_OPENROUTER_DECISIONS_MODEL
  );
}
