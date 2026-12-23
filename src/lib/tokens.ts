import crypto from "node:crypto";
import { getEnv } from "@/lib/env";

export interface DemoAccessTokenPayload {
  requestId: string;
  email: string;
  exp: number; // unix epoch ms
}

export function hashAccessToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateDemoAccessToken(
  payload: DemoAccessTokenPayload,
  secret: string = getEnv().appSecret,
): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyDemoAccessToken(
  token: string,
  secret: string = getEnv().appSecret,
): DemoAccessTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as DemoAccessTokenPayload;
    if (
      typeof parsed.requestId !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }
    // Normalize if a token was ever issued with seconds instead of milliseconds.
    const expMs = parsed.exp < 1_000_000_000_000 ? parsed.exp * 1000 : parsed.exp;
    if (Date.now() >= expMs) return null;
    return { ...parsed, exp: expMs };
  } catch {
    return null;
  }
}
