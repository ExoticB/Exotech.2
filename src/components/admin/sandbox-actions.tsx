"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import type { DemoLifecycleStatus } from "@/db/repository";

export interface SandboxActionsProps {
  sandboxId: string;
  status: DemoLifecycleStatus;
}

export function SandboxActions({ sandboxId, status }: SandboxActionsProps) {
  const router = useRouter();
  const { dict } = useLocale();
  const [pendingAction, setPendingAction] = useState<
    "approve" | "reject" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const canPromote = status === "ready";
  const canTeardown =
    status === "ready" || status === "provisioning" || status === "failed";

  async function runAction(action: "approve" | "reject") {
    setError(null);
    setPendingAction(action);

    try {
      const response = await fetch(`/api/sandboxes/${sandboxId}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor: "admin" }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? dict.admin.actionError);
        return;
      }

      router.refresh();
    } catch {
      setError(dict.admin.networkError);
    } finally {
      setPendingAction(null);
    }
  }

  if (!canPromote && !canTeardown) {
    return (
      <span dir="ltr" className="font-mono text-[12px] text-ink-tertiary">
        {dict.statuses[status]}
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-2">
        {canPromote ? (
          <Button
            variant="primary"
            disabled={pendingAction !== null}
            onClick={() => runAction("approve")}
          >
            {pendingAction === "approve" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                <span>{dict.admin.promoting}</span>
              </>
            ) : (
              <span>{dict.admin.promote}</span>
            )}
          </Button>
        ) : null}

        {canTeardown ? (
          <Button
            variant="secondary"
            disabled={pendingAction !== null}
            onClick={() => runAction("reject")}
          >
            {pendingAction === "reject" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                <span>{dict.admin.removing}</span>
              </>
            ) : (
              <span>{dict.admin.teardown}</span>
            )}
          </Button>
        ) : null}
      </div>

      {error ? (
        <p
          role="alert"
          className="flex items-center gap-1 text-[12px] leading-[1.4] text-ink-muted"
        >
          <AlertCircle
            className="h-3 w-3 shrink-0 text-ink-subtle"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
