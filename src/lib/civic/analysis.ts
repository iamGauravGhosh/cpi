import { z } from "zod";

import { ISSUE_CATEGORIES } from "@/lib/civic/constants";

export const analysisSchema = z.object({
  issue: z.string().describe("Short name of the civic problem"),
  category: z.enum(ISSUE_CATEGORIES),
  title: z
    .string()
    .describe("Short title for the dashboard, e.g. Pothole – XYZ Road"),
  department: z.string(),
  authority: z.string(),
  officialPortal: z.string(),
  officialPortalUrl: z.string(),
  filingInstructions: z.string(),
  requiredInformation: z.string(),
  expectedProcess: z.string(),
  waitDays: z.number().int().min(3).max(30),
  generatedSubject: z.string(),
  generatedBody: z.string(),
  areaGuess: z.string().optional(),
});

export type IssueAnalysis = z.infer<typeof analysisSchema>;
