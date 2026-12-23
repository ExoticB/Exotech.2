import { z } from "zod";

export const ProjectCategorySchema = z.enum([
  "website",
  "web_app",
  "software_system",
  "ai_automation",
  "other",
]);

export const ProjectTimelineSchema = z.enum([
  "immediate",
  "1_3_months",
  "3_6_months",
  "exploratory",
]);

export const DiscoveryAnswersSchema = z.object({
  problem: z.string().trim().max(1000).optional().default(""),
  users: z.string().trim().max(600).optional().default(""),
  features: z.string().trim().max(1000).optional().default(""),
  styleOrGoal: z.string().trim().max(600).optional().default(""),
});

export const DemoRequestInputSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    workEmail: z.string().trim().email("Enter a valid work email").max(200),
    companyName: z.string().trim().min(2, "Company name is required").max(120),
    projectCategory: ProjectCategorySchema,
    customCategory: z.string().trim().max(120).optional(),
    projectSummary: z
      .string()
      .trim()
      .min(20, "Please share at least 20 characters describing your goals")
      .max(2000),
    discoveryAnswers: DiscoveryAnswersSchema.optional(),
    timeline: ProjectTimelineSchema,
    preferredDemoSlug: z.string().trim().max(64).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.projectCategory === "other" &&
      (!data.customCategory || data.customCategory.trim().length < 2)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["customCategory"],
        message: "Please specify your project category",
      });
    }
  });

export type DemoRequestInput = z.input<typeof DemoRequestInputSchema>;
export type ParsedDemoRequestInput = z.output<typeof DemoRequestInputSchema>;

/**
 * Normalizes a company or custom slug into a URL-safe lowercase identifier.
 */
export function normalizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return cleaned || "demo-sandbox";
}
