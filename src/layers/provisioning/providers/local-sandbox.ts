import crypto from "node:crypto";
import type {
  PromoteSandboxOptions,
  PromoteSandboxResult,
  ProvisioningProvider,
  ProvisionSandboxInput,
  ProvisionSandboxResult,
  RemoteSandboxStatus,
  TeardownSandboxResult,
} from "@/layers/provisioning/provider";
import { getEnv } from "@/lib/env";

interface LocalSandboxEntry {
  externalId: string;
  slug: string;
  previewUrl: string;
  productionUrl: string | null;
  status: RemoteSandboxStatus;
  createdAt: Date;
  expiresAt: Date;
}

/**
 * Isolated in-memory sandbox adapter for local development and tests.
 * Simulates the full lifecycle (provision -> ready -> promoted | torn_down)
 * with zero external cloud dependencies.
 */
export class LocalSandboxProvider implements ProvisioningProvider {
  public readonly name = "local";
  private readonly appUrl: string;
  private readonly sandboxes = new Map<string, LocalSandboxEntry>();

  constructor(appUrl: string = getEnv().appUrl) {
    this.appUrl = appUrl.replace(/\/+$/, "");
  }

  async provision(input: ProvisionSandboxInput): Promise<ProvisionSandboxResult> {
    const externalId = `local_${crypto.randomUUID().slice(0, 12)}`;
    const previewUrl = `${this.appUrl}/demo/${input.slug}`;

    this.sandboxes.set(externalId, {
      externalId,
      slug: input.slug,
      previewUrl,
      productionUrl: null,
      status: "ready",
      createdAt: new Date(),
      expiresAt: input.expiresAt,
    });

    return {
      provider: this.name,
      externalId,
      slug: input.slug,
      previewUrl,
      status: "ready",
    };
  }

  async getStatus(externalId: string): Promise<RemoteSandboxStatus | null> {
    return this.sandboxes.get(externalId)?.status ?? null;
  }

  async promoteToProduction(
    externalId: string,
    options?: PromoteSandboxOptions,
  ): Promise<PromoteSandboxResult> {
    const entry = this.sandboxes.get(externalId);
    if (!entry) {
      throw new Error(`Local sandbox not found: ${externalId}`);
    }

    const productionUrl = options?.customDomain
      ? `https://${options.customDomain.replace(/^https?:\/\//, "")}`
      : `https://${entry.slug}.exotech.app`;
    const promotedAt = new Date();

    this.sandboxes.set(externalId, {
      ...entry,
      productionUrl,
      status: "promoted",
    });

    return {
      externalId,
      productionUrl,
      promotedAt,
    };
  }

  async teardown(externalId: string): Promise<TeardownSandboxResult> {
    const existed = this.sandboxes.delete(externalId);
    if (!existed) {
      throw new Error(`Local sandbox not found: ${externalId}`);
    }
    return {
      externalId,
      tornDownAt: new Date(),
    };
  }
}

const globalForLocalProvider = globalThis as typeof globalThis & {
  __exotechLocalSandboxProvider?: LocalSandboxProvider;
};

export function getLocalSandboxProviderSingleton(): LocalSandboxProvider {
  if (!globalForLocalProvider.__exotechLocalSandboxProvider) {
    globalForLocalProvider.__exotechLocalSandboxProvider =
      new LocalSandboxProvider();
  }
  return globalForLocalProvider.__exotechLocalSandboxProvider;
}
