import { z } from "zod";

import { ISSUE_CATEGORIES } from "@/lib/civic/constants";

export const analysisSchema = z.object({
  issue: z.string().max(80).describe("Short name of the civic problem"),
  category: z.enum(ISSUE_CATEGORIES),
  title: z
    .string()
    .max(200)
    .describe("Short title for the dashboard, e.g. Pothole – XYZ Road"),
  department: z.string().max(200),
  authority: z.string().max(200),
  officialPortal: z.string().max(200),
  officialPortalUrl: z.string().max(500),
  filingInstructions: z.string().max(1000),
  requiredInformation: z.string().max(1000),
  expectedProcess: z.string().max(1000),
  waitDays: z.number().int().min(3).max(30),
  generatedSubject: z.string().max(300),
  generatedBody: z.string().max(2500),
  areaGuess: z.string().max(120).optional(),
});

export type IssueAnalysis = z.infer<typeof analysisSchema>;
