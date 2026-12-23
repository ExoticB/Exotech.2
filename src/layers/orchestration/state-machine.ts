import type { DemoLifecycleStatus } from "@/db/repository";

export const ALLOWED_TRANSITIONS: Record<
  DemoLifecycleStatus,
  readonly DemoLifecycleStatus[]
> = {
  received: ["validated", "failed"],
  validated: ["account_created", "failed"],
  account_created: ["provisioning", "failed"],
  provisioning: ["ready", "rejected", "failed"],
  ready: ["approved", "rejected", "failed"],
  approved: ["promoted", "failed"],
  promoted: [],
  rejected: ["torn_down", "failed"],
  torn_down: [],
  failed: ["rejected"],
};

export class InvalidStateTransitionError extends Error {
  public readonly from: DemoLifecycleStatus;
  public readonly to: DemoLifecycleStatus;

  constructor(from: DemoLifecycleStatus, to: DemoLifecycleStatus) {
    super(`Invalid demo lifecycle transition: "${from}" -> "${to}"`);
    this.name = "InvalidStateTransitionError";
    this.from = from;
    this.to = to;
  }
}

export function canTransition(
  from: DemoLifecycleStatus,
  to: DemoLifecycleStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransition(
  from: DemoLifecycleStatus,
  to: DemoLifecycleStatus,
): void {
  if (!canTransition(from, to)) {
    throw new InvalidStateTransitionError(from, to);
  }
}
