import type {
  PortfolioProjectId,
  PortfolioTagKey,
} from "@/data/portfolio";
import type {
  ArchitectureLayer,
  DemoAccountStatus,
  DemoLifecycleStatus,
  ProjectCategory,
  ProjectTimeline,
} from "@/db/repository";

export interface Dictionary {
  nav: {
    capabilities: string;
    sandboxes: string;
    demoIntake: string;
    admin: string;
    requestDemo: string;
    switchToLight: string;
    switchToDark: string;
    languageLabel: string;
  };
  footer: {
    tagline: string;
    requestDemo: string;
    sandboxes: string;
  };
  home: {
    eyebrow: string;
    headline: string;
    subhead: string;
    primaryCta: string;
    meshAriaLabel: string;
  };
  intake: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    detailsTitle: string;
    fullName: string;
    fullNamePlaceholder: string;
    workEmail: string;
    workEmailPlaceholder: string;
    companyName: string;
    companyNamePlaceholder: string;
    projectCategory: string;
    customCategory: string;
    customCategoryPlaceholder: string;
    timeline: string;
    preferredSlug: string;
    optional: string;
    preferredSlugPlaceholder: string;
    preferredSlugHint: string;
    summaryRequiredError: string;
    sandboxFootnote: string;
    submitIdle: string;
    submitPending: string;
    validationBanner: string;
    genericError: string;
    networkError: string;
    activeReusedBadge: string;
    confirmedTitleNew: string;
    confirmedTitleReused: string;
    confirmedSubtitleNew: string;
    confirmedSubtitleReused: string;
    requestId: string;
    sandboxId: string;
    slugProvider: string;
    previewUrl: string;
    demoAccessToken: string;
    tokenLocalNote: string;
    tokenReusedNote: string;
    tokenSentNote: string;
    openPortal: string;
    submitAnother: string;
    backToOverview: string;
    copy: string;
    copied: string;
    discovery: {
      eyebrow: string;
      heading: string;
      stepLabel: string;
      micStart: string;
      micStop: string;
      micListening: string;
      micUnsupported: string;
      micError: string;
      back: string;
      next: string;
      questions: {
        problem: { label: string; placeholder: string };
        users: { label: string; placeholder: string };
        features: { label: string; placeholder: string };
        styleOrGoal: { label: string; placeholder: string };
      };
    };
    preview: {
      headerFile: string;
      liveBadge: string;
      archetypes: {
        website: string;
        system: string;
        automation: string;
      };
      rolesLabel: string;
      modulesLabel: string;
      integrationsLabel: string;
      stages: {
        trigger: string;
        process: string;
        decision: string;
        action: string;
      };
      confirmCta: string;
      confirmPending: string;
      resetCta: string;
      hint: string;
    };
  };
  admin: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    totalSuffix: string;
    newDemoRequest: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    colClient: string;
    colSlug: string;
    colStatus: string;
    colCreated: string;
    colActions: string;
    unknownCompany: string;
    promote: string;
    promoting: string;
    teardown: string;
    removing: string;
    actionError: string;
    networkError: string;
  };
  portal: {
    invalidBadge: string;
    invalidTitle: string;
    invalidBody: string;
    requestNewDemo: string;
    backToOverview: string;
    eyebrow: string;
    requestedBy: string;
    tornDownNotice: string;
    envDetailsTitle: string;
    previewUrl: string;
    productionUrl: string;
    liveBadge: string;
    sandboxId: string;
    requestId: string;
    slugProvider: string;
    promotedAt: string;
    tornDownAt: string;
    expiryTtl: string;
    expiredLabel: string;
    remainingLabel: string;
    demoAccount: string;
    eventsTitle: string;
    eventsCountSuffix: string;
    eventsEmpty: string;
  };
  categories: Record<ProjectCategory, string>;
  timelines: Record<ProjectTimeline, string>;
  statuses: Record<DemoLifecycleStatus | DemoAccountStatus, string>;
  layers: Record<ArchitectureLayer, string>;
  portfolio: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    liveLabel: string;
    visitSite: string;
    tags: Record<PortfolioTagKey, string>;
    projects: Record<PortfolioProjectId, { description: string }>;
  };
}
