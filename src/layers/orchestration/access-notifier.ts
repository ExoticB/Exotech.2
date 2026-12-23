import type {
  DemoAccountRecord,
  DemoRequestRecord,
  SandboxRecord,
} from "@/db/repository";
import type { Mailer } from "@/lib/mailer";

export interface NotifyClientDemoAccessParams {
  request: DemoRequestRecord;
  demoAccount: DemoAccountRecord;
  sandbox: SandboxRecord;
  rawAccessToken: string;
}

export async function notifyClientDemoAccess(
  params: NotifyClientDemoAccessParams,
  mailer: Mailer,
): Promise<void> {
  await mailer.sendDemoAccess({
    to: params.demoAccount.email,
    fullName: params.request.fullName,
    companyName: params.request.companyName,
    sandboxSlug: params.sandbox.slug,
    previewUrl: params.sandbox.previewUrl,
    accessToken: params.rawAccessToken,
    expiresAt: params.demoAccount.expiresAt,
  });
}
