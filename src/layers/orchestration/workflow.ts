import { getRepository } from "@/db";
import type {
  DemoAccountRecord,
  DemoRequestRecord,
  PlatformRepository,
  SandboxRecord,
} from "@/db/repository";
import { submitDemoRequest } from "@/layers/entry/intake-service";
import { notifyClientDemoAccess } from "@/layers/orchestration/access-notifier";
import { createDemoAccount } from "@/layers/orchestration/demo-account-service";
import { assertTransition } from "@/layers/orchestration/state-machine";
import { SandboxLifecycleService } from "@/layers/provisioning/lifecycle-service";
import type { PromoteSandboxOptions } from "@/layers/provisioning/provider";
import { getLocalSandboxProviderSingleton } from "@/layers/provisioning/providers/local-sandbox";
import { ConsoleMailer, type Mailer } from "@/lib/mailer";

export interface ProcessIntakeOutput {
  request: DemoRequestRecord;
  demoAccount: DemoAccountRecord;
  sandbox: SandboxRecord;
  deduplicated: boolean;
  demoAccessToken?: string;
}

export interface OrchestrationWorkflowDeps {
  repository: PlatformRepository;
  lifecycleService: SandboxLifecycleService;
  mailer: Mailer;
}

/**
 * Layer 2 — Orchestration Workflow
 * Coordinates Entry -> Demo Account -> Provisioning -> Client Access Notification
 * and enforces state-machine guards on approval (promote) and rejection (teardown).
 */
export class OrchestrationWorkflow {
  private readonly repository: PlatformRepository;
  private readonly lifecycleService: SandboxLifecycleService;
  private readonly mailer: Mailer;

  constructor(deps: OrchestrationWorkflowDeps) {
    this.repository = deps.repository;
    this.lifecycleService = deps.lifecycleService;
    this.mailer = deps.mailer;
  }

  async processIntake(rawInput: unknown): Promise<ProcessIntakeOutput> {
    const intake = await submitDemoRequest(rawInput, this.repository);

    if (intake.deduplicated) {
      const existingAccount = await this.repository.getDemoAccountByRequestId(
        intake.request.id,
      );
      const existingSandbox = await this.repository.getSandboxByRequestId(
        intake.request.id,
      );
      const accountIsActive =
        existingAccount !== null &&
        existingAccount.status === "active" &&
        existingAccount.expiresAt.getTime() > Date.now();
      if (accountIsActive && existingSandbox) {
        return {
          request: intake.request,
          demoAccount: existingAccount,
          sandbox: existingSandbox,
          deduplicated: true,
        };
      }
    }

    let request = intake.request;

    try {
      // received -> validated
      assertTransition(request.status, "validated");
      request = await this.repository.updateDemoRequestStatus(
        request.id,
        "validated",
      );

      // validated -> account_created
      const { account: demoAccount, rawAccessToken } = await createDemoAccount(
        request,
        this.repository,
      );
      assertTransition(request.status, "account_created");
      request = await this.repository.updateDemoRequestStatus(
        request.id,
        "account_created",
      );

      // account_created -> provisioning
      assertTransition(request.status, "provisioning");
      request = await this.repository.updateDemoRequestStatus(
        request.id,
        "provisioning",
      );

      const sandbox = await this.lifecycleService.provisionSandbox(
        request,
        demoAccount,
      );

      // provisioning -> ready (when adapter finishes synchronously)
      if (sandbox.status === "ready") {
        assertTransition(request.status, "ready");
        request = await this.repository.updateDemoRequestStatus(
          request.id,
          "ready",
        );

        await notifyClientDemoAccess(
          { request, demoAccount, sandbox, rawAccessToken },
          this.mailer,
        );

        await this.repository.appendLifecycleEvent({
          requestId: request.id,
          sandboxId: sandbox.id,
          layer: "orchestration",
          eventType: "access.dispatched",
          actor: "system",
          payload: {
            email: demoAccount.email,
            previewUrl: sandbox.previewUrl,
          },
        });
      }

      return {
        request,
        demoAccount,
        sandbox,
        deduplicated: false,
        demoAccessToken: rawAccessToken,
      };
    } catch (error) {
      await this.repository.updateDemoRequestStatus(request.id, "failed");
      await this.repository.appendLifecycleEvent({
        requestId: request.id,
        layer: "orchestration",
        eventType: "workflow.failed",
        actor: "system",
        payload: {
          message: error instanceof Error ? error.message : String(error),
        },
      });
      throw error;
    }
  }

  async approveSandbox(
    sandboxId: string,
    actor: string = "admin",
    options?: PromoteSandboxOptions,
  ): Promise<{ request: DemoRequestRecord; sandbox: SandboxRecord }> {
    const sandbox = await this.repository.getSandboxById(sandboxId);
    if (!sandbox) {
      throw new Error(`Sandbox not found: ${sandboxId}`);
    }

    assertTransition(sandbox.status, "approved");
    const approvedSandbox = await this.repository.updateSandbox(
      sandbox.id,
      { status: "approved" },
    );
    await this.repository.updateDemoRequestStatus(
      sandbox.requestId,
      "approved",
    );

    assertTransition(approvedSandbox.status, "promoted");
    const promotedSandbox = await this.lifecycleService.promoteToProduction(
      approvedSandbox,
      actor,
      options,
    );
    const updatedRequest = await this.repository.updateDemoRequestStatus(
      sandbox.requestId,
      "promoted",
    );
    await this.repository.updateDemoAccountStatus(
      sandbox.demoAccountId,
      "converted",
    );

    return { request: updatedRequest, sandbox: promotedSandbox };
  }

  async rejectSandbox(
    sandboxId: string,
    actor: string = "admin",
    reason?: string,
  ): Promise<{ request: DemoRequestRecord; sandbox: SandboxRecord }> {
    const sandbox = await this.repository.getSandboxById(sandboxId);
    if (!sandbox) {
      throw new Error(`Sandbox not found: ${sandboxId}`);
    }

    assertTransition(sandbox.status, "rejected");
    const rejectedSandbox = await this.repository.updateSandbox(
      sandbox.id,
      { status: "rejected" },
    );
    await this.repository.updateDemoRequestStatus(
      sandbox.requestId,
      "rejected",
    );

    assertTransition(rejectedSandbox.status, "torn_down");
    const tornDownSandbox = await this.lifecycleService.teardownSandbox(
      rejectedSandbox,
      actor,
      reason,
    );
    const updatedRequest = await this.repository.updateDemoRequestStatus(
      sandbox.requestId,
      "torn_down",
    );
    await this.repository.updateDemoAccountStatus(
      sandbox.demoAccountId,
      "revoked",
    );

    return { request: updatedRequest, sandbox: tornDownSandbox };
  }
}

export function createDefaultWorkflow(): OrchestrationWorkflow {
  const repository = getRepository();
  const provider = getLocalSandboxProviderSingleton();
  const lifecycleService = new SandboxLifecycleService(provider, repository);
  const mailer = new ConsoleMailer();
  return new OrchestrationWorkflow({ repository, lifecycleService, mailer });
}
