import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { createDefaultWorkflow } from "@/layers/orchestration/workflow";
import { getEnv } from "@/lib/env";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  try {
    const workflow = createDefaultWorkflow();
    const result = await workflow.processIntake(body);

    const isLocalMailer = !getEnv().resendApiKey;
    const portalPath =
      isLocalMailer && result.demoAccessToken
        ? `/demo/${encodeURIComponent(result.demoAccessToken)}`
        : undefined;

    return NextResponse.json(
      {
        request: result.request,
        sandbox: result.sandbox,
        demoAccountId: result.demoAccount.id,
        deduplicated: result.deduplicated,
        ...(portalPath
          ? { demoAccessToken: result.demoAccessToken, portalPath }
          : {}),
      },
      { status: result.deduplicated ? 200 : 201 },
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: error.issues,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to process intake",
      },
      { status: 500 },
    );
  }
}
