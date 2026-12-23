import type { ProjectCategory } from "@/db/repository";

export type RemoteSandboxStatus = "provisioning" | "ready" | "promoted" | "torn_down" | "failed";

export interface ProvisionSandboxInput {
  requestId: string;
  demoAccountId: string;
  slug: string;
  projectCategory: ProjectCategory;
  companyName: string;
  expiresAt: Date;
}

export interface ProvisionSandboxResult {
  provider: string;
  externalId: string;
  slug: string;
  previewUrl: string;
  status: "provisioning" | "ready";
}

export interface PromoteSandboxOptions {
  customDomain?: string;
}

export interface PromoteSandboxResult {
  externalId: string;
  productionUrl: string;
  promotedAt: Date;
}

export interface TeardownSandboxResult {
  externalId: string;
  tornDownAt: Date;
}

/**
 * Layer 3 — Provisioning Provider Contract
 * Implemented by LocalSandboxProvider for zero-setup dev/testing, and ready
 * for VercelProvisioningProvider (Vercel REST API) in production.
 */
export interface ProvisioningProvider {
  readonly name: string;
  provision(input: ProvisionSandboxInput): Promise<ProvisionSandboxResult>;
  getStatus(externalId: string): Promise<RemoteSandboxStatus | null>;
  promoteToProduction(
    externalId: string,
    options?: PromoteSandboxOptions,
  ): Promise<PromoteSandboxResult>;
  teardown(externalId: string): Promise<TeardownSandboxResult>;
}
