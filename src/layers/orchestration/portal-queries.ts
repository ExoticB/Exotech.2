import crypto from "node:crypto";
import { getRepository } from "@/db";
import type {
  DemoAccountRecord,
  DemoRequestRecord,
  LifecycleEventRecord,
  PlatformRepository,
  SandboxRecord,
} from "@/db/repository";
import { hashAccessToken, verifyDemoAccessToken } from "@/lib/tokens";

export type SandboxPortalLookupResult =
  | {
      ok: true;
      request: DemoRequestRecord;
      demoAccount: DemoAccountRecord;
      sandbox: SandboxRecord;
      events: LifecycleEventRecord[];
    }
  | {
      ok: false;
      reason: "invalid_or_expired" | "not_found";
    };

export interface SandboxWithRequest {
  sandbox: SandboxRecord;
  request: DemoRequestRecord | null;
  demoAccount: DemoAccountRecord | null;
}

/**
 * Deterministic UTC timestamp string to avoid server/client hydration drift.
 */
export function formatUtcTimestamp(date: Date): string {
  return `${date.toISOString().replace("T", " ").slice(0, 16)} UTC`;
}

function safeDecodeToken(rawToken: string): string {
  try {
    return decodeURIComponent(rawToken);
  } catch {
    return rawToken;
  }
}

function hashesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies a signed demo access token and loads the associated request,
 * demo account, sandbox, and chronologically sorted lifecycle events.
 */
export async function getSandboxPortalByToken(
  rawToken: string,
  repository: PlatformRepository = getRepository(),
): Promise<SandboxPortalLookupResult> {
  const token = safeDecodeToken(rawToken).trim();
  if (!token) {
    return { ok: false, reason: "invalid_or_expired" };
  }

  const verified = verifyDemoAccessToken(token);
  if (!verified) {
    return { ok: false, reason: "invalid_or_expired" };
  }

  const [request, demoAccount, sandbox] = await Promise.all([
    repository.getDemoRequestById(verified.requestId),
    repository.getDemoAccountByRequestId(verified.requestId),
    repository.getSandboxByRequestId(verified.requestId),
  ]);

  if (!request || !demoAccount || !sandbox) {
    return { ok: false, reason: "not_found" };
  }

  const providedHash = hashAccessToken(token);
  if (!hashesMatch(providedHash, demoAccount.accessTokenHash)) {
    return { ok: false, reason: "invalid_or_expired" };
  }

  if (
    sandbox.status !== "promoted" &&
    demoAccount.expiresAt.getTime() <= Date.now()
  ) {
    return { ok: false, reason: "invalid_or_expired" };
  }

  const events = (await repository.listLifecycleEvents(request.id)).sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );

  return {
    ok: true,
    request,
    demoAccount,
    sandbox,
    events,
  };
}

/**
 * Returns all sandboxes joined with their demo_request and demo_account,
 * ordered newest first.
 */
export async function listSandboxesWithRequests(
  repository: PlatformRepository = getRepository(),
): Promise<SandboxWithRequest[]> {
  const sandboxes = (await repository.listSandboxes()).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );

  return Promise.all(
    sandboxes.map(async (sandbox) => {
      const [request, demoAccount] = await Promise.all([
        repository.getDemoRequestById(sandbox.requestId),
        repository.getDemoAccountByRequestId(sandbox.requestId),
      ]);
      return { sandbox, request, demoAccount };
    }),
  );
}
