import type {
  DemoAccountRecord,
  DemoRequestRecord,
  PlatformRepository,
  SandboxRecord,
} from "@/db/repository";
import type {
  PromoteSandboxOptions,
  ProvisioningProvider,
} from "@/layers/provisioning/provider";

/**
 * Layer 3 — Sandbox Lifecycle Service
 * Coordinates ProvisioningProvider operations with repository state and audit events.
 */
export class SandboxLifecycleService {
  constructor(
    private readonly provider: ProvisioningProvider,
    private readonly repository: PlatformRepository,
  ) {}

  async provisionSandbox(
    request: DemoRequestRecord,
    demoAccount: DemoAccountRecord,
  ): Promise<SandboxRecord> {
    const result = await this.provider.provision({
      requestId: request.id,
      demoAccountId: demoAccount.id,
      slug: request.preferredDemoSlug,
      projectCategory: request.projectCategory,
      companyName: request.companyName,
      expiresAt: demoAccount.expiresAt,
    });

    const sandbox = await this.repository.createSandbox({
      requestId: request.id,
      demoAccountId: demoAccount.id,
      provider: result.provider,
      externalId: result.externalId,
      slug: result.slug,
      previewUrl: result.previewUrl,
      status: result.status,
      expiresAt: demoAccount.expiresAt,
    });

    await this.repository.appendLifecycleEvent({
      requestId: request.id,
      sandboxId: sandbox.id,
      layer: "provisioning",
      eventType: `sandbox.${result.status}`,
      actor: "system",
      payload: {
        provider: result.provider,
        externalId: result.externalId,
        previewUrl: result.previewUrl,
      },
    });

    return sandbox;
  }

  async promoteToProduction(
    sandbox: SandboxRecord,
    actor: string,
    options?: PromoteSandboxOptions,
  ): Promise<SandboxRecord> {
    const promoted = await this.provider.promoteToProduction(
      sandbox.externalId,
      options,
    );

    const updated = await this.repository.updateSandbox(sandbox.id, {
      status: "promoted",
      productionUrl: promoted.productionUrl,
      promotedAt: promoted.promotedAt,
    });

    await this.repository.appendLifecycleEvent({
      requestId: sandbox.requestId,
      sandboxId: sandbox.id,
      layer: "provisioning",
      eventType: "sandbox.promoted",
      actor,
      payload: {
        productionUrl: promoted.productionUrl,
        promotedAt: promoted.promotedAt.toISOString(),
      },
    });

    return updated;
  }

  async teardownSandbox(
    sandbox: SandboxRecord,
    actor: string,
    reason?: string,
  ): Promise<SandboxRecord> {
    const tornDown = await this.provider.teardown(sandbox.externalId);

    const updated = await this.repository.updateSandbox(sandbox.id, {
      status: "torn_down",
      tornDownAt: tornDown.tornDownAt,
    });

    await this.repository.appendLifecycleEvent({
      requestId: sandbox.requestId,
      sandboxId: sandbox.id,
      layer: "provisioning",
      eventType: "sandbox.torn_down",
      actor,
      payload: {
        reason: reason ?? "rejected",
        tornDownAt: tornDown.tornDownAt.toISOString(),
      },
    });

    return updated;
  }
}
