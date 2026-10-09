import "server-only";

import { generateObject, generateText } from "ai";

import {
  ANALYZE_LLM_BUDGET,
  LETTER_LLM_BUDGET,
  consumeLlmBudget,
  isAllowedEvidenceUrl,
  looksLikePromptAbuse,
  sanitizeCivicText,
  wrapUntrustedCivicData,
  type LlmBudget,
} from "@/lib/ai/guard";
import { evaluateCivicCategory } from "@/lib/ai/decisions";
import { getOpenRouter, getOpenRouterModelId } from "@/lib/ai/openrouter";
import {
  ANALYSIS_SYSTEM_PROMPT,
  LETTER_SYSTEM_PROMPT,
} from "@/lib/ai/prompts";
import {
  analysisSchema,
  type IssueAnalysis,
} from "@/lib/civic/analysis";
import {
  CATEGORY_CHANNELS,
  CATEGORY_LABELS,
  type IssueCategory,
} from "@/lib/civic/constants";

export type { IssueAnalysis };

const ANALYSIS_MAX_OUTPUT_TOKENS = 900;
const LETTER_MAX_OUTPUT_TOKENS = 500;
const LLM_TIMEOUT_MS = 20_000;
const DESCRIPTION_FOR_MODEL = 1500;
const ADDRESS_FOR_MODEL = 300;
const AREA_FOR_MODEL = 80;

const analysisDraftSchema = analysisSchema.pick({
  title: true,
  generatedSubject: true,
  generatedBody: true,
});

const KEYWORD_RULES: { category: IssueCategory; pattern: RegExp }[] = [
  { category: "pothole", pattern: /\b(pothole|pot hole|crater|broken road|road damage)\b/i },
  { category: "garbage", pattern: /\b(garbage|trash|waste|dump|litter|sanitation|rubbish)\b/i },
  { category: "streetlight", pattern: /\b(streetlight|street light|lamp post|dark street|pole light)\b/i },
  { category: "drainage", pattern: /\b(drain|drainage|sewage|sewer|flood|waterlog|stagnant)\b/i },
  { category: "water", pattern: /\b(water supply|no water|tap water|pipeline|leakage|contaminated water)\b/i },
  {
    category: "government_service",
    pattern: /\b(ration card|birth certificate|delay(ed)? (service|file|application)|aadhaar|license)\b/i,
  },
];

function inferCategory(description: string): IssueCategory {
  for (const rule of KEYWORD_RULES) {
    if (rule.pattern.test(description)) {
      return rule.category;
    }
  }
  return "other";
}

function locationLabel(address?: string | null, area?: string | null) {
  return [area, address].filter(Boolean).join(", ") || "the reported location";
}

function abortAfter(ms: number) {
  return AbortSignal.timeout(ms);
}

function shouldSkipLlm(
  userId: string,
  kind: "analyze" | "letter",
  budget: LlmBudget,
  text: string,
) {
  if (looksLikePromptAbuse(text)) {
    return true;
  }
  return !consumeLlmBudget(`${kind}:${userId}`, budget);
}

export function fallbackAnalysis(input: {
  description: string;
  address?: string | null;
  area?: string | null;
  category?: IssueCategory;
}): IssueAnalysis {
  const category = input.category ?? inferCategory(input.description);
  const channel = CATEGORY_CHANNELS[category];
  const place = locationLabel(input.address, input.area);
  const label = CATEGORY_LABELS[category];
  const title = `${label} – ${input.area || input.address || "Reported location"}`;

  return {
    issue: label,
    category,
    title,
    department: channel.department,
    authority: channel.authority,
    officialPortal: channel.officialPortal,
    officialPortalUrl: channel.officialPortalUrl,
    filingInstructions: channel.filingInstructions,
    requiredInformation: channel.requiredInformation,
    expectedProcess: channel.expectedProcess,
    waitDays: channel.waitDays,
    generatedSubject: `Complaint regarding ${label.toLowerCase()} at ${place}`,
    generatedBody: [
      `A ${label.toLowerCase()} issue has been observed at ${place}.`,
      input.description.trim(),
      "This is causing inconvenience and safety concerns for residents. Kindly inspect the site and take corrective action at the earliest.",
    ].join("\n\n"),
    areaGuess: input.area ?? undefined,
  };
}

export async function analyzeCivicIssue(input: {
  description: string;
  address?: string | null;
  area?: string | null;
  photoUrl?: string | null;
  userId: string;
}): Promise<{ analysis: IssueAnalysis; source: "ai" | "fallback" }> {
  const description = sanitizeCivicText(input.description, DESCRIPTION_FOR_MODEL);
  const address = input.address
    ? sanitizeCivicText(input.address, ADDRESS_FOR_MODEL)
    : "";
  const area = input.area ? sanitizeCivicText(input.area, AREA_FOR_MODEL) : "";
  const fallback = fallbackAnalysis({
    description,
    address: address || null,
    area: area || null,
  });
  const openrouter = getOpenRouter();

  if (
    !openrouter ||
    shouldSkipLlm(input.userId, "analyze", ANALYZE_LLM_BUDGET, description)
  ) {
    return { analysis: fallback, source: "fallback" };
  }

  let evaluated = fallback;
  let usedAi = false;

  try {
    const decision = await evaluateCivicCategory({
      description,
      address,
      area,
      signal: abortAfter(LLM_TIMEOUT_MS),
    });
    evaluated = fallbackAnalysis({
      description,
      address: address || null,
      area: area || null,
      category: decision.category,
    });
    usedAi = true;
  } catch (error) {
    console.error(
      "OpenRouter Decisions evaluation failed, using rule-based category",
      error,
    );
  }

  try {
    const photoUrl =
      input.photoUrl && isAllowedEvidenceUrl(input.photoUrl)
        ? input.photoUrl
        : null;

    const { object } = await generateObject({
      model: openrouter(getOpenRouterModelId()),
      schema: analysisDraftSchema,
      system: ANALYSIS_SYSTEM_PROMPT,
      maxOutputTokens: ANALYSIS_MAX_OUTPUT_TOKENS,
      maxRetries: 1,
      temperature: 0.2,
      abortSignal: abortAfter(LLM_TIMEOUT_MS),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: wrapUntrustedCivicData({
                evaluated_category: evaluated.category,
                description,
                address: address || "not provided",
                area: area || "not provided",
              }),
            },
            ...(photoUrl
              ? [{ type: "image" as const, image: photoUrl }]
              : []),
          ],
        },
      ],
    });

    return {
      analysis: { ...evaluated, ...object },
      source: "ai",
    };
  } catch (error) {
    console.error("OpenRouter drafting failed, using deterministic draft", error);
    return { analysis: evaluated, source: usedAi ? "ai" : "fallback" };
  }
}

export async function draftEscalationLetter(input: {
  title: string;
  description: string;
  address?: string | null;
  officialReference?: string | null;
  authority?: string | null;
  daysPending: number;
  kind: "escalation" | "rti";
  userId: string;
}): Promise<{ draft: string; source: "ai" | "fallback" }> {
  const title = sanitizeCivicText(input.title, 200);
  const description = sanitizeCivicText(input.description, DESCRIPTION_FOR_MODEL);
  const place = sanitizeCivicText(input.address || "the reported location", ADDRESS_FOR_MODEL);
  const authority = sanitizeCivicText(input.authority || "the higher authority", 200);
  const reference = input.officialReference
    ? sanitizeCivicText(input.officialReference, 80)
    : "";
  const fallback =
    input.kind === "rti"
      ? [
          `Subject: Request for information under the Right to Information Act regarding ${title}`,
          "",
          `This is a request for information about the action taken on the civic complaint concerning ${place}.`,
          description,
          reference
            ? `Official reference: ${reference}.`
            : "No official reference number has been recorded yet.",
          `The matter has remained unresolved for ${input.daysPending} days.`,
          "",
          "Please provide:",
          "1. The current status of the complaint",
          "2. The officer responsible and inspection dates, if any",
          "3. The expected date of resolution",
          "",
          "Kindly furnish the information within the statutory period.",
        ].join("\n")
      : [
          `Subject: Escalation of unresolved complaint – ${title}`,
          "",
          `This is to escalate an unresolved civic complaint at ${place} to ${authority}.`,
          description,
          reference
            ? `Official reference: ${reference}.`
            : "No official reference number has been recorded yet.",
          `The prescribed waiting period has passed (${input.daysPending} days pending) without a satisfactory resolution.`,
          "Kindly take over the matter, inspect the site, and inform the undersigned of the action taken.",
        ].join("\n");

  const openrouter = getOpenRouter();
  if (
    !openrouter ||
    shouldSkipLlm(
      input.userId,
      "letter",
      LETTER_LLM_BUDGET,
      `${title}\n${description}`,
    )
  ) {
    return { draft: fallback, source: "fallback" };
  }

  try {
    const { text } = await generateText({
      model: openrouter(getOpenRouterModelId()),
      system: LETTER_SYSTEM_PROMPT,
      maxOutputTokens: LETTER_MAX_OUTPUT_TOKENS,
      maxRetries: 1,
      temperature: 0.2,
      abortSignal: abortAfter(LLM_TIMEOUT_MS),
      prompt: wrapUntrustedCivicData({
        kind: input.kind === "rti" ? "rti-action-taken-request" : "escalation",
        title,
        description,
        location: place,
        authority,
        official_reference: reference || "none",
        days_pending: String(input.daysPending),
      }),
    });

    const draft = text.trim().slice(0, 2500);
    if (!draft || looksLikePromptAbuse(draft)) {
      return { draft: fallback, source: "fallback" };
    }
    return { draft, source: "ai" };
  } catch (error) {
    console.error("OpenRouter draft failed, using fallback", error);
    return { draft: fallback, source: "fallback" };
  }
}
