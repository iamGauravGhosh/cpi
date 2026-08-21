import "server-only";

import { generateObject, generateText } from "ai";

import { getOpenRouter, getOpenRouterModelId } from "@/lib/ai/openrouter";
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

export function fallbackAnalysis(input: {
  description: string;
  address?: string | null;
  area?: string | null;
}): IssueAnalysis {
  const category = inferCategory(input.description);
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
}): Promise<{ analysis: IssueAnalysis; source: "ai" | "fallback" }> {
  const fallback = fallbackAnalysis(input);
  const openrouter = getOpenRouter();

  if (!openrouter) {
    return { analysis: fallback, source: "fallback" };
  }

  try {
    const prompt = [
      "You are the CivicResolve grievance engine.",
      "Classify a citizen civic complaint and draft an official letter they can file on the correct government portal.",
      "Do not invent a fake local portal URL. If the city portal is unknown, use https://pgportal.gov.in (CPGRAMS).",
      "Keep the generated complaint formal, specific, and ready to paste.",
      `Citizen description: ${input.description}`,
      `Address: ${input.address || "not provided"}`,
      `Area: ${input.area || "not provided"}`,
    ].join("\n");

    const { object } = await generateObject({
      model: openrouter(getOpenRouterModelId()),
      schema: analysisSchema,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            ...(input.photoUrl
              ? [{ type: "image" as const, image: input.photoUrl }]
              : []),
          ],
        },
      ],
    });

    return { analysis: object, source: "ai" };
  } catch (error) {
    console.error("OpenRouter analysis failed, using fallback", error);
    return { analysis: fallback, source: "fallback" };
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
}): Promise<{ draft: string; source: "ai" | "fallback" }> {
  const place = input.address || "the reported location";
  const reference = input.officialReference
    ? `Official reference: ${input.officialReference}.`
    : "No official reference number has been recorded yet.";
  const fallback =
    input.kind === "rti"
      ? [
          `Subject: Request for information under the Right to Information Act regarding ${input.title}`,
          "",
          `This is a request for information about the action taken on the civic complaint concerning ${place}.`,
          input.description,
          reference,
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
          `Subject: Escalation of unresolved complaint – ${input.title}`,
          "",
          `This is to escalate an unresolved civic complaint at ${place} to ${input.authority || "the higher authority"}.`,
          input.description,
          reference,
          `The prescribed waiting period has passed (${input.daysPending} days pending) without a satisfactory resolution.`,
          "Kindly take over the matter, inspect the site, and inform the undersigned of the action taken.",
        ].join("\n");

  const openrouter = getOpenRouter();
  if (!openrouter) {
    return { draft: fallback, source: "fallback" };
  }

  try {
    const { text } = await generateText({
      model: openrouter(getOpenRouterModelId()),
      prompt: [
        "Draft a concise official letter for an Indian civic grievance.",
        input.kind === "rti"
          ? "This should be an RTI-style request for action-taken information, not a new complaint."
          : "This should escalate an unresolved complaint to a higher authority.",
        "No markdown. Plain text with a subject line.",
        `Title: ${input.title}`,
        `Description: ${input.description}`,
        `Location: ${place}`,
        `Authority: ${input.authority || "higher authority"}`,
        `Official reference: ${input.officialReference || "none"}`,
        `Days pending: ${input.daysPending}`,
      ].join("\n"),
    });

    return { draft: text.trim(), source: "ai" };
  } catch (error) {
    console.error("OpenRouter draft failed, using fallback", error);
    return { draft: fallback, source: "fallback" };
  }
}
