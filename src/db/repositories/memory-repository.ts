import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  AppendLifecycleEventData,
  CreateDemoAccountData,
  CreateDemoRequestData,
  CreateSandboxData,
  DemoAccountRecord,
  DemoAccountStatus,
  DemoLifecycleStatus,
  DemoRequestRecord,
  LifecycleEventRecord,
  PlatformRepository,
  SandboxRecord,
  UpdateSandboxData,
} from "@/db/repository";

const TERMINAL_REQUEST_STATUSES: ReadonlySet<DemoLifecycleStatus> = new Set([
  "promoted",
  "torn_down",
  "failed",
]);

interface SerializedStore {
  requests: DemoRequestRecord[];
  accounts: DemoAccountRecord[];
  sandboxes: SandboxRecord[];
  events: LifecycleEventRecord[];
}

const DATE_KEYS = new Set([
  "createdAt",
  "updatedAt",
  "expiresAt",
  "promotedAt",
  "tornDownAt",
]);

function reviveDates(_key: string, value: unknown): unknown {
  if (DATE_KEYS.has(_key) && typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return value;
}

/**
 * Zero-config in-memory repository adapter for local dev and automated tests.
 * When instantiated via getMemoryRepositorySingleton() outside of tests,
 * snapshots are synced to `.next/exotech-dev-store.json` so API route handlers
 * and App Router SSR pages always share the exact same records across chunks.
 */
export class MemoryRepository implements PlatformRepository {
  private readonly requests = new Map<string, DemoRequestRecord>();
  private readonly accounts = new Map<string, DemoAccountRecord>();
  private readonly sandboxes = new Map<string, SandboxRecord>();
  private readonly events: LifecycleEventRecord[] = [];
  private readonly persistPath?: string;

  constructor(options?: { persistPath?: string }) {
    this.persistPath = options?.persistPath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!this.persistPath) return;
    try {
      if (!fs.existsSync(this.persistPath)) return;
      const raw = fs.readFileSync(this.persistPath, "utf8");
      const parsed = JSON.parse(raw, reviveDates) as SerializedStore;

      this.requests.clear();
      this.accounts.clear();
      this.sandboxes.clear();
      this.events.length = 0;

      for (const req of parsed.requests ?? []) {
        this.requests.set(req.id, req);
      }
      for (const acc of parsed.accounts ?? []) {
        this.accounts.set(acc.id, acc);
      }
      for (const sb of parsed.sandboxes ?? []) {
        this.sandboxes.set(sb.id, sb);
      }
      for (const evt of parsed.events ?? []) {
        this.events.push(evt);
      }
    } catch {
      // Ignore corrupt dev snapshot and keep working in memory.
    }
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    try {
      const dir = path.dirname(this.persistPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data: SerializedStore = {
        requests: Array.from(this.requests.values()),
        accounts: Array.from(this.accounts.values()),
        sandboxes: Array.from(this.sandboxes.values()),
        events: this.events,
      };
      fs.writeFileSync(this.persistPath, JSON.stringify(data), "utf8");
    } catch {
      // Best-effort persistence for local dev.
    }
  }

  async createDemoRequest(data: CreateDemoRequestData): Promise<DemoRequestRecord> {
    this.loadFromDisk();
    const now = new Date();
    const record: DemoRequestRecord = {
      id: crypto.randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.requests.set(record.id, record);
    this.saveToDisk();
    return { ...record };
  }

  async findActiveDemoRequestByEmailAndCompany(
    workEmail: string,
    companyName: string,
  ): Promise<DemoRequestRecord | null> {
    this.loadFromDisk();
    const normalizedEmail = workEmail.trim().toLowerCase();
    const normalizedCompany = companyName.trim().toLowerCase();
    const nowMs = Date.now();

    for (const record of this.requests.values()) {
      if (
        record.workEmail.toLowerCase() !== normalizedEmail ||
        record.companyName.toLowerCase() !== normalizedCompany ||
        TERMINAL_REQUEST_STATUSES.has(record.status)
      ) {
        continue;
      }

      // Never treat a request with an expired/revoked demo account as active.
      const account = Array.from(this.accounts.values()).find(
        (a) => a.requestId === record.id,
      );
      if (
        account &&
        (account.status !== "active" || account.expiresAt.getTime() <= nowMs)
      ) {
        continue;
      }

      return { ...record };
    }
    return null;
  }

  async getDemoRequestById(id: string): Promise<DemoRequestRecord | null> {
    this.loadFromDisk();
    const record = this.requests.get(id);
    return record ? { ...record } : null;
  }

  async updateDemoRequestStatus(
    id: string,
    status: DemoLifecycleStatus,
  ): Promise<DemoRequestRecord> {
    this.loadFromDisk();
    const existing = this.requests.get(id);
    if (!existing) {
      throw new Error(`DemoRequest not found: ${id}`);
    }
    const updated: DemoRequestRecord = {
      ...existing,
      status,
      updatedAt: new Date(),
    };
    this.requests.set(id, updated);
    this.saveToDisk();
    return { ...updated };
  }

  async createDemoAccount(data: CreateDemoAccountData): Promise<DemoAccountRecord> {
    this.loadFromDisk();
    const now = new Date();
    const record: DemoAccountRecord = {
      id: crypto.randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.accounts.set(record.id, record);
    this.saveToDisk();
    return { ...record };
  }

  async getDemoAccountByRequestId(
    requestId: string,
  ): Promise<DemoAccountRecord | null> {
    this.loadFromDisk();
    for (const record of this.accounts.values()) {
      if (record.requestId === requestId) {
        return { ...record };
      }
    }
    return null;
  }

  async updateDemoAccountStatus(
    id: string,
    status: DemoAccountStatus,
  ): Promise<DemoAccountRecord> {
    this.loadFromDisk();
    const existing = this.accounts.get(id);
    if (!existing) {
      throw new Error(`DemoAccount not found: ${id}`);
    }
    const updated: DemoAccountRecord = {
      ...existing,
      status,
      updatedAt: new Date(),
    };
    this.accounts.set(id, updated);
    this.saveToDisk();
    return { ...updated };
  }

  async createSandbox(data: CreateSandboxData): Promise<SandboxRecord> {
    this.loadFromDisk();
    const now = new Date();
    const record: SandboxRecord = {
      id: crypto.randomUUID(),
      requestId: data.requestId,
      demoAccountId: data.demoAccountId,
      provider: data.provider,
      externalId: data.externalId,
      slug: data.slug,
      previewUrl: data.previewUrl,
      productionUrl: data.productionUrl ?? null,
      status: data.status,
      expiresAt: data.expiresAt,
      promotedAt: null,
      tornDownAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.sandboxes.set(record.id, record);
    this.saveToDisk();
    return { ...record };
  }

  async getSandboxById(id: string): Promise<SandboxRecord | null> {
    this.loadFromDisk();
    const record = this.sandboxes.get(id);
    return record ? { ...record } : null;
  }

  async getSandboxByRequestId(requestId: string): Promise<SandboxRecord | null> {
    this.loadFromDisk();
    for (const record of this.sandboxes.values()) {
      if (record.requestId === requestId) {
        return { ...record };
      }
    }
    return null;
  }

  async listSandboxes(): Promise<SandboxRecord[]> {
    this.loadFromDisk();
    return Array.from(this.sandboxes.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((s) => ({ ...s }));
  }

  async updateSandbox(
    id: string,
    patch: UpdateSandboxData,
  ): Promise<SandboxRecord> {
    this.loadFromDisk();
    const existing = this.sandboxes.get(id);
    if (!existing) {
      throw new Error(`Sandbox not found: ${id}`);
    }
    const updated: SandboxRecord = {
      ...existing,
      ...patch,
      updatedAt: new Date(),
    };
    this.sandboxes.set(id, updated);
    this.saveToDisk();
    return { ...updated };
  }

  async appendLifecycleEvent(
    data: AppendLifecycleEventData,
  ): Promise<LifecycleEventRecord> {
    this.loadFromDisk();
    const record: LifecycleEventRecord = {
      id: crypto.randomUUID(),
      requestId: data.requestId,
      sandboxId: data.sandboxId ?? null,
      layer: data.layer,
      eventType: data.eventType,
      actor: data.actor ?? "system",
      payload: data.payload ?? {},
      createdAt: new Date(),
    };
    this.events.push(record);
    this.saveToDisk();
    return { ...record };
  }

  async listLifecycleEvents(requestId?: string): Promise<LifecycleEventRecord[]> {
    this.loadFromDisk();
    const filtered = requestId
      ? this.events.filter((e) => e.requestId === requestId)
      : this.events;
    return filtered.map((e) => ({ ...e }));
  }
}

const globalForMemoryRepo = globalThis as typeof globalThis & {
  __exotechMemoryRepo?: MemoryRepository;
};

export function getMemoryRepositorySingleton(): MemoryRepository {
  if (!globalForMemoryRepo.__exotechMemoryRepo) {
    const persistPath =
      process.env.NODE_ENV === "test"
        ? undefined
        : path.join(process.cwd(), ".next", "exotech-dev-store.json");
    globalForMemoryRepo.__exotechMemoryRepo = new MemoryRepository({
      persistPath,
    });
  }
  return globalForMemoryRepo.__exotechMemoryRepo;
}
