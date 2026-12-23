import { describe, expect, it } from "vitest";
import {
  buildProjectSummary,
  generateLiveBlueprint,
} from "@/lib/preview-generator";
import { generateDemoAccessToken, verifyDemoAccessToken } from "@/lib/tokens";

describe("Live blueprint preview generator", () => {
  it("generates a website wireframe blueprint with storefront modules", () => {
    const spec = generateLiveBlueprint({
      companyName: "Art House",
      projectCategory: "website",
      preferredDemoSlug: "art-house",
      answers: {
        problem: "Need a modern e-commerce store for art prints",
        users: "Shoppers, admins",
        features: "Product catalog, Collections, Checkout",
        styleOrGoal: "Minimal dark theme",
      },
    });

    expect(spec.archetype).toBe("website");
    if (spec.archetype === "website") {
      expect(spec.domain).toBe("art-house.exotech.app");
      expect(spec.sections).toEqual([
        "Product catalog",
        "Collections",
        "Checkout",
      ]);
      expect(spec.ctaLabel).toBe("Browse Catalog");
    }
  });

  it("generates a system dashboard blueprint with roles and modules", () => {
    const spec = generateLiveBlueprint({
      companyName: "Meridian Ops",
      projectCategory: "web_app",
      answers: {
        problem: "Fragmented spreadsheet tracking",
        users: "Dispatchers, Field staff, Admins",
        features: "Order board, Live SLA tracker, Reporting",
        styleOrGoal: "",
      },
    });

    expect(spec.archetype).toBe("system");
    if (spec.archetype === "system") {
      expect(spec.roles).toEqual(["Dispatchers", "Field staff", "Admins"]);
      expect(spec.modules).toEqual([
        "Order board",
        "Live SLA tracker",
        "Reporting",
      ]);
    }
  });

  it("infers automation blueprint from 'other' customCategory keywords", () => {
    const spec = generateLiveBlueprint({
      companyName: "Kestrel",
      projectCategory: "other",
      customCategory: "AI lead triage workflow",
      answers: {
        problem: "Slow manual email qualification",
        users: "Sales reps",
        features: "Inbound webhook, Slack alerts, CRM sync",
        styleOrGoal: "Reply under 5 minutes",
      },
    });

    expect(spec.archetype).toBe("automation");
    if (spec.archetype === "automation") {
      expect(spec.steps).toHaveLength(4);
      expect(spec.integrations).toEqual(
        expect.arrayContaining(["Slack", "Email", "CRM", "Webhook"]),
      );
    }
  });

  it("builds a structured summary suitable for Entry schema validation", () => {
    const summary = buildProjectSummary({
      companyName: "Northstar",
      projectCategory: "other",
      customCategory: "Booking Portal",
      answers: {
        problem: "Manual scheduling across rooms",
        users: "Customers, Staff",
        features: "Live calendar, Stripe checkout",
        styleOrGoal: "Clean dark UI",
      },
    });

    expect(summary).toContain("Category: Booking Portal");
    expect(summary).toContain("Problem: Manual scheduling across rooms");
    expect(summary.length).toBeGreaterThanOrEqual(20);
  });

  it("handles second-based exp claims defensively without immediate expiry", () => {
    const futureSeconds = Math.floor(Date.now() / 1000) + 3600;
    const token = generateDemoAccessToken({
      requestId: "req-123",
      email: "test@example.com",
      exp: futureSeconds,
    });

    const verified = verifyDemoAccessToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.exp).toBe(futureSeconds * 1000);
  });
});
