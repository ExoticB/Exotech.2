export type ProvisioningProviderKind = "local" | "vercel";

export interface AppEnv {
  appUrl: string;
  appSecret: string;
  databaseUrl?: string;
  provisioningProvider: ProvisioningProviderKind;
  resendApiKey?: string;
}

export function getEnv(): AppEnv {
  const rawProvider = process.env.PROVISIONING_PROVIDER;
  const provisioningProvider: ProvisioningProviderKind =
    rawProvider === "vercel" ? "vercel" : "local";

  return {
    appUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
    appSecret: process.env.APP_SECRET ?? "dev-exotech-secret-change-me",
    databaseUrl: process.env.DATABASE_URL?.trim() || undefined,
    provisioningProvider,
    resendApiKey: process.env.RESEND_API_KEY?.trim() || undefined,
  };
}
