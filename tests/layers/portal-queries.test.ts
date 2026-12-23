import { describe, expect, it } from "vitest";
import { MemoryRepository } from "@/db/repositories/memory-repository";
import {
  getSandboxPortalByToken,
  listSandboxesWithRequests,
} from "@/layers/orchestration/portal-queries";
import { OrchestrationWorkflow } from "@/layers/orchestration/workflow";
import { SandboxLifecycleService } from "@/layers/provisioning/lifecycle-service";
import { LocalSandboxProvider } from "@/layers/provisioning/providers/local-sandbox";
import { ConsoleMailer } from "@/lib/mailer";
import { generateDemoAccessToken } from "@/lib/tokens";

function buildTestContext() {
  const repository = new MemoryRepository();
  const provider = new LocalSandboxProvider("http://localhost:3000");
  const lifecycleService = new SandboxLifecycleService(provider, repository);
  const mailer = new ConsoleMailer();
  const workflow = new OrchestrationWorkflow({
    repository,
    lifecycleService,
    mailer,
  });
  return { repository, workflow };
}

describe("Portal query helpers", () => {
  it("loads sandbox, request, demo account, and chronological events for a valid token", async () => {
    const { repository, workflow } = buildTestContext();

    const intake = await workflow.processIntake({
      fullName: "Elena Cruz",
      workEmail: "elena@meridian.io",
      companyName: "Meridian Ops",
      projectCategory: "software_system",
      projectSummary:
        "Need a unified dispatch and analytics platform with automated onboarding sandboxes.",
      timeline: "1_3_months",
    });

    const lookup = await getSandboxPortalByToken(
      intake.demoAccessToken!,
      repository,
    );

    expect(lookup.ok).toBe(true);
    if (lookup.ok) {
      expect(lookup.request.id).toBe(intake.request.id);
      expect(lookup.sandbox.id).toBe(intake.sandbox.id);
      expect(lookup.demoAccount.email).toBe("elena@meridian.io");
      expect(lookup.events.map((e) => e.eventType)).toEqual([
        "request.received",
        "demo_account.created",
        "sandbox.ready",
        "access.dispatched",
      ]);
    }
  });

  it("rejects tampered and expired tokens cleanly", async () => {
    const { repository, workflow } = buildTestContext();

    const intake = await workflow.processIntake({
      fullName: "Samira Rao",
      workEmail: "samira@kestrel.dev",
      companyName: "Kestrel AI",
      projectCategory: "ai_automation",
      projectSummary:
        "Automating inbound lead classification and sandbox setup for enterprise prospects.",
      timeline: "immediate",
    });

    const tampered = await getSandboxPortalByToken(
      `${intake.demoAccessToken!}x`,
      repository,
    );
    expect(tampered).toEqual({ ok: false, reason: "invalid_or_expired" });

    const expiredToken = generateDemoAccessToken({
      requestId: intake.request.id,
      email: intake.request.workEmail,
      exp: Date.now() - 10_000,
    });
    const expired = await getSandboxPortalByToken(expiredToken, repository);
    expect(expired).toEqual({ ok: false, reason: "invalid_or_expired" });
  });

  it("lists sandboxes joined with requests newest first and reflects lifecycle updates", async () => {
    const { repository, workflow } = buildTestContext();

    const first = await workflow.processIntake({
      fullName: "First User",
      workEmail: "first@alpha.io",
      companyName: "Alpha Systems",
      projectCategory: "website",
      projectSummary:
        "Modern marketing site with integrated intake and client portal workflows.",
      timeline: "exploratory",
    });

    // Ensure strictly later timestamp for deterministic ordering check
    await new Promise((resolve) => setTimeout(resolve, 10));

    const second = await workflow.processIntake({
      fullName: "Second User",
      workEmail: "second@beta.io",
      companyName: "Beta Corp",
      projectCategory: "web_app",
      projectSummary:
        "Internal operations web application with approval and teardown workflow tracking.",
      timeline: "1_3_months",
    });

    await workflow.approveSandbox(first.sandbox.id, "admin");
    await workflow.rejectSandbox(second.sandbox.id, "admin", "Not a fit");

    const rows = await listSandboxesWithRequests(repository);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.sandbox.id).toBe(second.sandbox.id);
    expect(rows[0]!.sandbox.status).toBe("torn_down");
    expect(rows[0]!.request?.companyName).toBe("Beta Corp");
    expect(rows[1]!.sandbox.id).toBe(first.sandbox.id);
    expect(rows[1]!.sandbox.status).toBe("promoted");
    expect(rows[1]!.request?.companyName).toBe("Alpha Systems");
  });
});
