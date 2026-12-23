import type { DiscoveryAnswers, ProjectCategory } from "@/db/repository";
import { normalizeSlug } from "@/layers/entry/schema";

export type BlueprintArchetype = "website" | "system" | "automation";

export interface BlueprintInput {
  companyName: string;
  projectCategory: ProjectCategory;
  customCategory?: string;
  preferredDemoSlug?: string;
  answers: DiscoveryAnswers;
}

export interface WebsiteBlueprint {
  archetype: "website";
  domain: string;
  title: string;
  subtitle: string;
  navItems: string[];
  sections: string[];
  ctaLabel: string;
}

export interface SystemBlueprint {
  archetype: "system";
  title: string;
  subtitle: string;
  roles: string[];
  kpis: Array<{ label: string; value: string }>;
  modules: string[];
}

export interface AutomationBlueprint {
  archetype: "automation";
  title: string;
  subtitle: string;
  steps: Array<{
    stage: "trigger" | "process" | "decision" | "action";
    detail: string;
  }>;
  integrations: string[];
}

export type BlueprintSpec =
  | WebsiteBlueprint
  | SystemBlueprint
  | AutomationBlueprint;

const AUTOMATION_KEYWORDS =
  /automat|workflow|ai|agent|bot|webhook|slack|email|triage|pipeline|sync|schedule|zapier|cron|sms|whatsapp|notification|أتمتة|ذكاء|自動化|automatisation|automatización|automatisierung/i;

const WEBSITE_KEYWORDS =
  /website|site|landing|store|shop|e-?commerce|storefront|portfolio|marketing|blog|catalog|checkout|cart|brand|موقع|متجر|サイト|boutique|tienda/i;

const INTEGRATION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "Slack", regex: /\bslack\b/i },
  { label: "Email", regex: /\b(email|gmail|outlook|resend|mail)\b/i },
  { label: "CRM", regex: /\b(crm|hubspot|salesforce|pipedrive)\b/i },
  { label: "Stripe", regex: /\b(stripe|payment|checkout|billing)\b/i },
  { label: "WhatsApp", regex: /\bwhatsapp\b/i },
  { label: "Sheets", regex: /\b(sheet|sheets|excel|airtable|notion)\b/i },
  { label: "Webhook", regex: /\b(webhook|api|rest|graphql|zapier)\b/i },
  { label: "Database", regex: /\b(postgres|supabase|sql|database|db)\b/i },
];

function splitPhrases(raw: string, maxItems: number): string[] {
  return raw
    .split(/[,;\n•|/]+/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 2)
    .map((part) => (part.length > 42 ? `${part.slice(0, 40).trim()}…` : part))
    .slice(0, maxItems);
}

function resolveArchetype(input: BlueprintInput): BlueprintArchetype {
  if (input.projectCategory === "website") return "website";
  if (input.projectCategory === "ai_automation") return "automation";
  if (
    input.projectCategory === "web_app" ||
    input.projectCategory === "software_system"
  ) {
    return "system";
  }

  const combined = `${input.customCategory ?? ""} ${input.answers.problem} ${input.answers.features}`;
  if (AUTOMATION_KEYWORDS.test(combined)) return "automation";
  if (WEBSITE_KEYWORDS.test(combined)) return "website";
  return "system";
}

function extractIntegrations(combined: string): string[] {
  const matches = INTEGRATION_PATTERNS.filter((p) => p.regex.test(combined)).map(
    (p) => p.label,
  );
  return matches.length > 0 ? matches.slice(0, 4) : ["Webhook", "Email", "API"];
}

function extractRoles(usersRaw: string): string[] {
  const parsed = splitPhrases(usersRaw, 4);
  if (parsed.length > 0) return parsed;
  return ["Admin", "Staff", "Customer"];
}

/**
 * Deterministic blueprint extractor converting category + Q&A text into a
 * live wireframe preview without requiring any external LLM key.
 * Swap this implementation cleanly when connecting an LLM backend later.
 */
export function generateLiveBlueprint(input: BlueprintInput): BlueprintSpec {
  const archetype = resolveArchetype(input);
  const title = input.companyName.trim() || "Your Project";
  const slug = normalizeSlug(
    input.preferredDemoSlug?.trim() || input.companyName.trim() || "preview",
  );
  const problem = input.answers.problem.trim();
  const users = input.answers.users.trim();
  const features = input.answers.features.trim();
  const styleOrGoal = input.answers.styleOrGoal.trim();
  const combined = `${input.customCategory ?? ""} ${problem} ${users} ${features} ${styleOrGoal}`;

  if (archetype === "website") {
    const isEcommerce = /store|shop|e-?commerce|cart|checkout|catalog|product|متجر|boutique|tienda|ec/i.test(
      combined,
    );
    const parsedSections = splitPhrases(features, 4);
    const sections =
      parsedSections.length > 0
        ? parsedSections
        : isEcommerce
          ? ["Product Catalog", "Collections", "Cart & Checkout", "Admin Portal"]
          : ["Capabilities", "Case Studies", "Workflow", "Contact"];

    return {
      archetype: "website",
      domain: `${slug}.exotech.app`,
      title,
      subtitle:
        problem ||
        (isEcommerce
          ? "High-contrast storefront with streamlined checkout and inventory management."
          : "Fast, conversion-focused website built for clarity and mobile responsiveness."),
      navItems: isEcommerce
        ? ["Shop", "Collections", "About", "Cart"]
        : ["Overview", "Work", "About", "Contact"],
      sections,
      ctaLabel: isEcommerce ? "Browse Catalog" : "Get Started",
    };
  }

  if (archetype === "automation") {
    const integrations = extractIntegrations(combined);
    const featureSteps = splitPhrases(features, 3);

    return {
      archetype: "automation",
      title,
      subtitle:
        problem ||
        "Automated workflow orchestrating intake, classification, rules, and follow-up actions.",
      steps: [
        {
          stage: "trigger",
          detail:
            featureSteps[0] || `Inbound event via ${integrations[0] ?? "Webhook"}`,
        },
        {
          stage: "process",
          detail:
            problem.slice(0, 56) ||
            "Validate payload, enrich context, and classify priority",
        },
        {
          stage: "decision",
          detail: users
            ? `Route for ${extractRoles(users)[0]}`
            : "Rule check & approval gate",
        },
        {
          stage: "action",
          detail:
            styleOrGoal.slice(0, 56) ||
            featureSteps[1] ||
            `Notify & sync via ${integrations.slice(0, 2).join(" + ")}`,
        },
      ],
      integrations,
    };
  }

  const roles = extractRoles(users);
  const modules = splitPhrases(features, 4);

  return {
    archetype: "system",
    title,
    subtitle:
      problem ||
      "Role-based web application with structured records, live status tracking, and audit history.",
    roles,
    kpis: [
      { label: "Active Records", value: "128" },
      { label: "Roles Configured", value: String(roles.length) },
      { label: "Core Modules", value: String(Math.max(modules.length, 3)) },
    ],
    modules:
      modules.length > 0
        ? modules
        : ["Intake & Queue", "Operations Board", "Permissions & Roles"],
  };
}

/**
 * Composes a clean, structured projectSummary (>= 20 chars) from category + Q&A
 * answers so the existing Entry API contract validates cleanly.
 */
export function buildProjectSummary(input: BlueprintInput): string {
  const parts: string[] = [];
  if (input.projectCategory === "other" && input.customCategory?.trim()) {
    parts.push(`Category: ${input.customCategory.trim()}`);
  }
  if (input.answers.problem.trim()) {
    parts.push(`Problem: ${input.answers.problem.trim()}`);
  }
  if (input.answers.users.trim()) {
    parts.push(`Users: ${input.answers.users.trim()}`);
  }
  if (input.answers.features.trim()) {
    parts.push(`Key features: ${input.answers.features.trim()}`);
  }
  if (input.answers.styleOrGoal.trim()) {
    parts.push(`Style/Goal: ${input.answers.styleOrGoal.trim()}`);
  }

  const joined = parts.join(" | ");
  if (joined.length >= 20) {
    return joined.slice(0, 2000);
  }
  return joined;
}
