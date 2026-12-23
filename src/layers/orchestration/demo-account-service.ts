import type {
  DemoAccountRecord,
  DemoRequestRecord,
  PlatformRepository,
} from "@/db/repository";
import { generateDemoAccessToken, hashAccessToken } from "@/lib/tokens";

const DEFAULT_DEMO_TTL_DAYS = 7;

export interface ProvisionedDemoAccount {
  account: DemoAccountRecord;
  rawAccessToken: string;
}

/**
 * Creates a scoped, time-bound demo account for a validated request.
 * Only the SHA-256 hash of the signed access token is persisted.
 */
export async function createDemoAccount(
  request: DemoRequestRecord,
  repository: PlatformRepository,
  ttlDays: number = DEFAULT_DEMO_TTL_DAYS,
): Promise<ProvisionedDemoAccount> {
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
  const rawAccessToken = generateDemoAccessToken({
    requestId: request.id,
    email: request.workEmail,
    exp: expiresAt.getTime(),
  });
  const accessTokenHash = hashAccessToken(rawAccessToken);

  const account = await repository.createDemoAccount({
    requestId: request.id,
    email: request.workEmail,
    accessTokenHash,
    status: "active",
    expiresAt,
  });

  await repository.appendLifecycleEvent({
    requestId: request.id,
    layer: "orchestration",
    eventType: "demo_account.created",
    actor: "system",
    payload: {
      demoAccountId: account.id,
      email: account.email,
      expiresAt: account.expiresAt.toISOString(),
    },
  });

  return { account, rawAccessToken };
}
