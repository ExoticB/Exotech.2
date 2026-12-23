import { describe, expect, it } from "vitest";
import { MemoryRepository } from "@/db/repositories/memory-repository";
import { DemoRequestInputSchema, normalizeSlug } from "@/layers/entry/schema";
import {
  assertTransition,
  InvalidStateTransitionError,
} from "@/layers/orchestration/state-machine";
import { OrchestrationWorkflow } from "@/layers/orchestration/workflow";
import { SandboxLifecycleService } from "@/layers/provisioning/lifecycle-service";
import { LocalSandboxProvider } from "@/layers/provisioning/providers/local-sandbox";
import { ConsoleMailer } from "@/lib/mailer";
import { verifyDemoAccessToken } from "@/lib/tokens";

function buildTestWorkflow() {
  const repository = new MemoryRepository();
  const provider = new LocalSandboxProvider("http://localhost:3000");
  const lifecycleService = new SandboxLifecycleService(provider, repository);
  const mailer = new ConsoleMailer();
  const workflow = new OrchestrationWorkflow({
    repository,
    lifecycleService,
    mailer,
  });
  return { repository, provider, mailer, workflow };
}

describe("Entry Layer validation", () => {
  it("normalizes slugs and rejects malformed demo requests", () => {
    expect(normalizeSlug("  Northstar Labs, Inc.! ")).toBe("northstar-labs-inc");

    const invalid = DemoRequestInputSchema.safeParse({
      fullName: "A",
      workEmail: "not-an-email",
      companyName: "",
      projectCategory: "web_app",
      projectSummary: "Too short",
      timeline: "immediate",
    });

    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("Orchestration state machine", () => {
  it("allows valid lifecycle steps and rejects illegal jumps", () => {
    expect(() => assertTransition("received", "validated")).not.toThrow();
    expect(() => assertTransition("ready", "approved")).not.toThrow();
    expect(() => assertTransition("approved", "promoted")).not.toThrow();
    expect(() => assertTransition("received", "promoted")).toThrow(
      InvalidStateTransitionError,
    );
    expect(() => assertTransition("torn_down", "ready")).toThrow(
      InvalidStateTransitionError,
    );
  });
});

describe("Full 3-layer local sandbox lifecycle", () => {
  it("deduplicates active requests, provisions sandbox, sends token, and promotes on approval", async () => {
    const { repository, provider, mailer, workflow } = buildTestWorkflow();

    const payload = {
      fullName: "Maya Lin",
      workEmail: "Maya.Lin@Northstar.io",
      companyName: "Northstar Labs",
      projectCategory: "web_app" as const,
      projectSummary:
        "We need a custom operations portal and client dashboard with automated onboarding.",
      timeline: "1_3_months" as const,
    };

    const first = await workflow.processIntake(payload);
    expect(first.deduplicated).toBe(false);
    expect(first.request.status).toBe("ready");
    expect(first.request.workEmail).toBe("maya.lin@northstar.io");
    expect(first.sandbox.status).toBe("ready");
    expect(first.sandbox.previewUrl).toBe(
      "http://localhost:3000/demo/northstar-labs",
    );

    // Mailer received a verifiable signed demo access token
    expect(mailer.sent).toHaveLength(1);
    expect(first.demoAccessToken).toBe(mailer.sent[0]!.accessToken);
    const verified = verifyDemoAccessToken(mailer.sent[0]!.accessToken);
    expect(verified?.requestId).toBe(first.request.id);
    expect(verified?.email).toBe("maya.lin@northstar.io");

    // Duplicate active submission returns the existing records
    const duplicate = await workflow.processIntake(payload);
    expect(duplicate.deduplicated).toBe(true);
    expect(duplicate.demoAccessToken).toBeUndefined();
    expect(duplicate.request.id).toBe(first.request.id);
    expect(duplicate.sandbox.id).toBe(first.sandbox.id);
    expect(mailer.sent).toHaveLength(1);

    // Approve -> promote to production
    const approved = await workflow.approveSandbox(first.sandbox.id, "reviewer");
    expect(approved.request.status).toBe("promoted");
    expect(approved.sandbox.status).toBe("promoted");
    expect(approved.sandbox.productionUrl).toBe(
      "https://northstar-labs.exotech.app",
    );
    expect(await provider.getStatus(first.sandbox.externalId)).toBe("promoted");

    const account = await repository.getDemoAccountByRequestId(first.request.id);
    expect(account?.status).toBe("converted");
  });

  it("tears down sandbox and revokes demo account on rejection", async () => {
    const { repository, provider, workflow } = buildTestWorkflow();

    const intake = await workflow.processIntake({
      fullName: "Devon Patel",
      workEmail: "devon@cobalt.dev",
      companyName: "Cobalt Systems",
      projectCategory: "ai_automation",
      projectSummary:
        "Internal triage automation integrating intake forms with SLA routing and notifications.",
      timeline: "immediate",
    });

    const rejected = await workflow.rejectSandbox(
      intake.sandbox.id,
      "reviewer",
      "Out of current scope",
    );
    expect(rejected.request.status).toBe("torn_down");
    expect(rejected.sandbox.status).toBe("torn_down");
    expect(rejected.sandbox.tornDownAt).toBeInstanceOf(Date);
    expect(await provider.getStatus(intake.sandbox.externalId)).toBeNull();

    const account = await repository.getDemoAccountByRequestId(intake.request.id);
    expect(account?.status).toBe("revoked");

    const events = await repository.listLifecycleEvents(intake.request.id);
    expect(events.map((e) => e.eventType)).toEqual([
      "request.received",
      "demo_account.created",
      "sandbox.ready",
      "access.dispatched",
      "sandbox.torn_down",
    ]);
  });

  it("requires customCategory when projectCategory is other and persists discoveryAnswers", async () => {
    const missingCustom = DemoRequestInputSchema.safeParse({
      fullName: "Alex Rivera",
      workEmail: "alex@atlas.io",
      companyName: "Atlas Studio",
      projectCategory: "other",
      projectSummary:
        "Custom booking engine with SMS reminders and automated invoicing.",
      timeline: "immediate",
    });
    expect(missingCustom.success).toBe(false);

    const { repository, workflow } = buildTestWorkflow();
    const intake = await workflow.processIntake({
      fullName: "Alex Rivera",
      workEmail: "alex@atlas.io",
      companyName: "Atlas Studio",
      projectCategory: "other",
      customCategory: "Booking Platform",
      projectSummary:
        "Custom booking engine with SMS reminders and automated invoicing.",
      discoveryAnswers: {
        problem: "Manual calendar coordination across studios",
        users: "Clients, instructors, admins",
        features: "Live booking, Stripe billing, SMS alerts",
        styleOrGoal: "Minimal dark UI",
      },
      timeline: "immediate",
    });

    expect(intake.request.customCategory).toBe("Booking Platform");
    expect(intake.request.discoveryAnswers?.users).toBe(
      "Clients, instructors, admins",
    );

    // Expired demo account must NOT be reused as a stale deduplicated request.
    await repository.updateDemoAccountStatus(intake.demoAccount.id, "expired");
    const fresh = await workflow.processIntake({
      fullName: "Alex Rivera",
      workEmail: "alex@atlas.io",
      companyName: "Atlas Studio",
      projectCategory: "other",
      customCategory: "Booking Platform",
      projectSummary:
        "Custom booking engine with SMS reminders and automated invoicing.",
      timeline: "immediate",
    });
    expect(fresh.deduplicated).toBe(false);
    expect(fresh.demoAccessToken).toBeDefined();
    expect(fresh.request.id).not.toBe(intake.request.id);
  });
});
