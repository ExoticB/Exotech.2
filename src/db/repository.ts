export type DemoLifecycleStatus =
  | "received"
  | "validated"
  | "account_created"
  | "provisioning"
  | "ready"
  | "approved"
  | "promoted"
  | "rejected"
  | "torn_down"
  | "failed";

export type DemoAccountStatus = "active" | "converted" | "revoked" | "expired";

export type ProjectCategory =
  | "website"
  | "web_app"
  | "software_system"
  | "ai_automation"
  | "other";

export type ProjectTimeline =
  | "immediate"
  | "1_3_months"
  | "3_6_months"
  | "exploratory";

export interface DiscoveryAnswers {
  problem: string;
  users: string;
  features: string;
  styleOrGoal: string;
}

export type ArchitectureLayer = "entry" | "orchestration" | "provisioning";

export interface DemoRequestRecord {
  id: string;
  fullName: string;
  workEmail: string;
  companyName: string;
  projectCategory: ProjectCategory;
  customCategory: string | null;
  projectSummary: string;
  discoveryAnswers: DiscoveryAnswers | null;
  timeline: ProjectTimeline;
  preferredDemoSlug: string;
  status: DemoLifecycleStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoAccountRecord {
  id: string;
  requestId: string;
  email: string;
  accessTokenHash: string;
  status: DemoAccountStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface SandboxRecord {
  id: string;
  requestId: string;
  demoAccountId: string;
  provider: string;
  externalId: string;
  slug: string;
  previewUrl: string;
  productionUrl: string | null;
  status: DemoLifecycleStatus;
  expiresAt: Date;
  promotedAt: Date | null;
  tornDownAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LifecycleEventRecord {
  id: string;
  requestId: string;
  sandboxId: string | null;
  layer: ArchitectureLayer;
  eventType: string;
  actor: string;
  payload: Record<string, unknown>;
  createdAt: Date;
}

export interface CreateDemoRequestData {
  fullName: string;
  workEmail: string;
  companyName: string;
  projectCategory: ProjectCategory;
  customCategory: string | null;
  projectSummary: string;
  discoveryAnswers: DiscoveryAnswers | null;
  timeline: ProjectTimeline;
  preferredDemoSlug: string;
  status: DemoLifecycleStatus;
}

export interface CreateDemoAccountData {
  requestId: string;
  email: string;
  accessTokenHash: string;
  status: DemoAccountStatus;
  expiresAt: Date;
}

export interface CreateSandboxData {
  requestId: string;
  demoAccountId: string;
  provider: string;
  externalId: string;
  slug: string;
  previewUrl: string;
  productionUrl?: string | null;
  status: DemoLifecycleStatus;
  expiresAt: Date;
}

export interface UpdateSandboxData {
  status?: DemoLifecycleStatus;
  previewUrl?: string;
  productionUrl?: string | null;
  promotedAt?: Date | null;
  tornDownAt?: Date | null;
}

export interface AppendLifecycleEventData {
  requestId: string;
  sandboxId?: string | null;
  layer: ArchitectureLayer;
  eventType: string;
  actor?: string;
  payload?: Record<string, unknown>;
}

export interface PlatformRepository {
  createDemoRequest(data: CreateDemoRequestData): Promise<DemoRequestRecord>;
  findActiveDemoRequestByEmailAndCompany(
    workEmail: string,
    companyName: string,
  ): Promise<DemoRequestRecord | null>;
  getDemoRequestById(id: string): Promise<DemoRequestRecord | null>;
  updateDemoRequestStatus(
    id: string,
    status: DemoLifecycleStatus,
  ): Promise<DemoRequestRecord>;

  createDemoAccount(data: CreateDemoAccountData): Promise<DemoAccountRecord>;
  getDemoAccountByRequestId(requestId: string): Promise<DemoAccountRecord | null>;
  updateDemoAccountStatus(
    id: string,
    status: DemoAccountStatus,
  ): Promise<DemoAccountRecord>;

  createSandbox(data: CreateSandboxData): Promise<SandboxRecord>;
  getSandboxById(id: string): Promise<SandboxRecord | null>;
  getSandboxByRequestId(requestId: string): Promise<SandboxRecord | null>;
  listSandboxes(): Promise<SandboxRecord[]>;
  updateSandbox(id: string, patch: UpdateSandboxData): Promise<SandboxRecord>;

  appendLifecycleEvent(
    data: AppendLifecycleEventData,
  ): Promise<LifecycleEventRecord>;
  listLifecycleEvents(requestId?: string): Promise<LifecycleEventRecord[]>;
}
