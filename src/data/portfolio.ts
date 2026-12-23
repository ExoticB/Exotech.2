export type PortfolioProjectId = "art-effect" | "magsher";

export type PortfolioTagKey =
  | "ecommerce"
  | "bilingualArEn"
  | "adminPortal"
  | "nextjs"
  | "productDashboard";

export interface PortfolioProject {
  id: PortfolioProjectId;
  name: string;
  url: string;
  displayDomain: string;
  live: boolean;
  tagKeys: readonly PortfolioTagKey[];
}

export const PORTFOLIO_PROJECTS: readonly PortfolioProject[] = [
  {
    id: "art-effect",
    name: "Art Effect",
    url: "https://arteffect.shop",
    displayDomain: "arteffect.shop",
    live: true,
    tagKeys: ["ecommerce", "bilingualArEn", "adminPortal"],
  },
  {
    id: "magsher",
    name: "Magsher",
    url: "https://mazmazer.com",
    displayDomain: "mazmazer.com",
    live: true,
    tagKeys: ["nextjs", "ecommerce", "productDashboard"],
  },
] as const;
