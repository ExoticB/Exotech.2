import type {
  DemoRequestRecord,
  PlatformRepository,
} from "@/db/repository";
import { DemoRequestInputSchema, normalizeSlug } from "@/layers/entry/schema";

export interface IntakeResult {
  request: DemoRequestRecord;
  deduplicated: boolean;
}

/**
 * Layer 1 — Entry Service
 * Validates consultation / demo requests, normalizes identifiers, deduplicates
 * active submissions for the same email + company, and emits request.received.
 */
export async function submitDemoRequest(
  rawInput: unknown,
  repository: PlatformRepository,
): Promise<IntakeResult> {
  const parsed = DemoRequestInputSchema.parse(rawInput);
  const workEmail = parsed.workEmail.toLowerCase();
  const companyName = parsed.companyName.trim();
  const customCategory =
    parsed.projectCategory === "other" && parsed.customCategory
      ? parsed.customCategory.trim()
      : null;
  const preferredDemoSlug = normalizeSlug(
    parsed.preferredDemoSlug && parsed.preferredDemoSlug.length > 0
      ? parsed.preferredDemoSlug
      : companyName,
  );

  const existing = await repository.findActiveDemoRequestByEmailAndCompany(
    workEmail,
    companyName,
  );
  if (existing) {
    return { request: existing, deduplicated: true };
  }

  const request = await repository.createDemoRequest({
    fullName: parsed.fullName,
    workEmail,
    companyName,
    projectCategory: parsed.projectCategory,
    customCategory,
    projectSummary: parsed.projectSummary,
    discoveryAnswers: parsed.discoveryAnswers ?? null,
    timeline: parsed.timeline,
    preferredDemoSlug,
    status: "received",
  });

  await repository.appendLifecycleEvent({
    requestId: request.id,
    layer: "entry",
    eventType: "request.received",
    actor: workEmail,
    payload: {
      projectCategory: request.projectCategory,
      customCategory: request.customCategory,
      timeline: request.timeline,
      preferredDemoSlug: request.preferredDemoSlug,
    },
  });

  return { request, deduplicated: false };
}
