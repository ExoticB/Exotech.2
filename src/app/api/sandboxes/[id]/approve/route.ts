import { NextResponse } from "next/server";
import { InvalidStateTransitionError } from "@/layers/orchestration/state-machine";
import { createDefaultWorkflow } from "@/layers/orchestration/workflow";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  let actor = "admin";
  let customDomain: string | undefined;

  try {
    const body = (await request.json()) as {
      actor?: string;
      customDomain?: string;
    };
    if (typeof body.actor === "string" && body.actor.trim()) {
      actor = body.actor.trim();
    }
    if (typeof body.customDomain === "string" && body.customDomain.trim()) {
      customDomain = body.customDomain.trim();
    }
  } catch {
    // Empty body is valid for approve calls.
  }

  try {
    const workflow = createDefaultWorkflow();
    const result = await workflow.approveSandbox(id, actor, { customDomain });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof InvalidStateTransitionError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to approve sandbox",
      },
      { status: 500 },
    );
  }
}
