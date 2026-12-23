import { and, desc, eq, notInArray } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type {
  AppendLifecycleEventData,
  ArchitectureLayer,
  CreateDemoAccountData,
  CreateDemoRequestData,
  CreateSandboxData,
  DemoAccountRecord,
  DemoAccountStatus,
  DemoLifecycleStatus,
  DemoRequestRecord,
  LifecycleEventRecord,
  PlatformRepository,
  ProjectCategory,
  ProjectTimeline,
  SandboxRecord,
  UpdateSandboxData,
} from "@/db/repository";
import * as schema from "@/db/schema";

type DbClient = PostgresJsDatabase<typeof schema>;

const TERMINAL_STATUSES = ["promoted", "torn_down", "failed"];

function toDemoRequestRecord(
  row: typeof schema.demoRequests.$inferSelect,
): DemoRequestRecord {
  return {
    id: row.id,
    fullName: row.fullName,
    workEmail: row.workEmail,
    companyName: row.companyName,
    projectCategory: row.projectCategory as ProjectCategory,
    customCategory: row.customCategory ?? null,
    projectSummary: row.projectSummary,
    discoveryAnswers: row.discoveryAnswers ?? null,
    timeline: row.timeline as ProjectTimeline,
    preferredDemoSlug: row.preferredDemoSlug,
    status: row.status as DemoLifecycleStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toDemoAccountRecord(
  row: typeof schema.demoAccounts.$inferSelect,
): DemoAccountRecord {
  return {
    id: row.id,
    requestId: row.requestId,
    email: row.email,
    accessTokenHash: row.accessTokenHash,
    status: row.status as DemoAccountStatus,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toSandboxRecord(
  row: typeof schema.sandboxes.$inferSelect,
): SandboxRecord {
  return {
    id: row.id,
    requestId: row.requestId,
    demoAccountId: row.demoAccountId,
    provider: row.provider,
    externalId: row.externalId,
    slug: row.slug,
    previewUrl: row.previewUrl,
    productionUrl: row.productionUrl,
    status: row.status as DemoLifecycleStatus,
    expiresAt: row.expiresAt,
    promotedAt: row.promotedAt,
    tornDownAt: row.tornDownAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toLifecycleEventRecord(
  row: typeof schema.lifecycleEvents.$inferSelect,
): LifecycleEventRecord {
  return {
    id: row.id,
    requestId: row.requestId,
    sandboxId: row.sandboxId,
    layer: row.layer as ArchitectureLayer,
    eventType: row.eventType,
    actor: row.actor,
    payload: row.payload,
    createdAt: row.createdAt,
  };
}

/**
 * Drizzle + PostgreSQL repository adapter (Supabase-ready).
 * Activated automatically whenever DATABASE_URL is configured.
 */
export class PostgresRepository implements PlatformRepository {
  private readonly db: DbClient;

  constructor(databaseUrl: string) {
    const client = postgres(databaseUrl, { prepare: false });
    this.db = drizzle(client, { schema });
  }

  async createDemoRequest(data: CreateDemoRequestData): Promise<DemoRequestRecord> {
    const [row] = await this.db
      .insert(schema.demoRequests)
      .values(data)
      .returning();
    if (!row) throw new Error("Failed to insert demo_request");
    return toDemoRequestRecord(row);
  }

  async findActiveDemoRequestByEmailAndCompany(
    workEmail: string,
    companyName: string,
  ): Promise<DemoRequestRecord | null> {
    const [row] = await this.db
      .select()
      .from(schema.demoRequests)
      .where(
        and(
          eq(schema.demoRequests.workEmail, workEmail.trim().toLowerCase()),
          eq(schema.demoRequests.companyName, companyName.trim()),
          notInArray(schema.demoRequests.status, TERMINAL_STATUSES),
        ),
      )
      .limit(1);
    return row ? toDemoRequestRecord(row) : null;
  }

  async getDemoRequestById(id: string): Promise<DemoRequestRecord | null> {
    const [row] = await this.db
      .select()
      .from(schema.demoRequests)
      .where(eq(schema.demoRequests.id, id))
      .limit(1);
    return row ? toDemoRequestRecord(row) : null;
  }

  async updateDemoRequestStatus(
    id: string,
    status: DemoLifecycleStatus,
  ): Promise<DemoRequestRecord> {
    const [row] = await this.db
      .update(schema.demoRequests)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.demoRequests.id, id))
      .returning();
    if (!row) throw new Error(`DemoRequest not found: ${id}`);
    return toDemoRequestRecord(row);
  }

  async createDemoAccount(data: CreateDemoAccountData): Promise<DemoAccountRecord> {
    const [row] = await this.db
      .insert(schema.demoAccounts)
      .values(data)
      .returning();
    if (!row) throw new Error("Failed to insert demo_account");
    return toDemoAccountRecord(row);
  }

  async getDemoAccountByRequestId(
    requestId: string,
  ): Promise<DemoAccountRecord | null> {
    const [row] = await this.db
      .select()
      .from(schema.demoAccounts)
      .where(eq(schema.demoAccounts.requestId, requestId))
      .limit(1);
    return row ? toDemoAccountRecord(row) : null;
  }

  async updateDemoAccountStatus(
    id: string,
    status: DemoAccountStatus,
  ): Promise<DemoAccountRecord> {
    const [row] = await this.db
      .update(schema.demoAccounts)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.demoAccounts.id, id))
      .returning();
    if (!row) throw new Error(`DemoAccount not found: ${id}`);
    return toDemoAccountRecord(row);
  }

  async createSandbox(data: CreateSandboxData): Promise<SandboxRecord> {
    const [row] = await this.db
      .insert(schema.sandboxes)
      .values({
        requestId: data.requestId,
        demoAccountId: data.demoAccountId,
        provider: data.provider,
        externalId: data.externalId,
        slug: data.slug,
        previewUrl: data.previewUrl,
        productionUrl: data.productionUrl ?? null,
        status: data.status,
        expiresAt: data.expiresAt,
      })
      .returning();
    if (!row) throw new Error("Failed to insert sandbox");
    return toSandboxRecord(row);
  }

  async getSandboxById(id: string): Promise<SandboxRecord | null> {
    const [row] = await this.db
      .select()
      .from(schema.sandboxes)
      .where(eq(schema.sandboxes.id, id))
      .limit(1);
    return row ? toSandboxRecord(row) : null;
  }

  async getSandboxByRequestId(requestId: string): Promise<SandboxRecord | null> {
    const [row] = await this.db
      .select()
      .from(schema.sandboxes)
      .where(eq(schema.sandboxes.requestId, requestId))
      .limit(1);
    return row ? toSandboxRecord(row) : null;
  }

  async listSandboxes(): Promise<SandboxRecord[]> {
    const rows = await this.db
      .select()
      .from(schema.sandboxes)
      .orderBy(desc(schema.sandboxes.createdAt));
    return rows.map(toSandboxRecord);
  }

  async updateSandbox(
    id: string,
    patch: UpdateSandboxData,
  ): Promise<SandboxRecord> {
    const [row] = await this.db
      .update(schema.sandboxes)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(schema.sandboxes.id, id))
      .returning();
    if (!row) throw new Error(`Sandbox not found: ${id}`);
    return toSandboxRecord(row);
  }

  async appendLifecycleEvent(
    data: AppendLifecycleEventData,
  ): Promise<LifecycleEventRecord> {
    const [row] = await this.db
      .insert(schema.lifecycleEvents)
      .values({
        requestId: data.requestId,
        sandboxId: data.sandboxId ?? null,
        layer: data.layer,
        eventType: data.eventType,
        actor: data.actor ?? "system",
        payload: data.payload ?? {},
      })
      .returning();
    if (!row) throw new Error("Failed to insert lifecycle_event");
    return toLifecycleEventRecord(row);
  }

  async listLifecycleEvents(requestId?: string): Promise<LifecycleEventRecord[]> {
    const rows = requestId
      ? await this.db
          .select()
          .from(schema.lifecycleEvents)
          .where(eq(schema.lifecycleEvents.requestId, requestId))
          .orderBy(desc(schema.lifecycleEvents.createdAt))
      : await this.db
          .select()
          .from(schema.lifecycleEvents)
          .orderBy(desc(schema.lifecycleEvents.createdAt));
    return rows.map(toLifecycleEventRecord);
  }
}
