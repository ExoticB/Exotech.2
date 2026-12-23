export interface DemoAccessEmailPayload {
  to: string;
  fullName: string;
  companyName: string;
  sandboxSlug: string;
  previewUrl: string;
  accessToken: string;
  expiresAt: Date;
}

export interface Mailer {
  sendDemoAccess(payload: DemoAccessEmailPayload): Promise<void>;
}

/**
 * Local development mailer that records messages in memory and emits a concise log.
 * Swap for a Resend adapter when RESEND_API_KEY is configured.
 */
export class ConsoleMailer implements Mailer {
  public readonly sent: DemoAccessEmailPayload[] = [];

  async sendDemoAccess(payload: DemoAccessEmailPayload): Promise<void> {
    this.sent.push(payload);
    if (process.env.NODE_ENV !== "test") {
      console.info(
        `[exotech:mailer] Demo access dispatched to ${payload.to} for sandbox "${payload.sandboxSlug}" (${payload.previewUrl})`,
      );
    }
  }
}
