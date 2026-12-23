import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { HeroMeshStage } from "@/components/hero/hero-mesh-stage";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { StatusBadge } from "@/components/ui/status-badge";
import { PORTFOLIO_PROJECTS } from "@/data/portfolio";
import { getDictionary } from "@/i18n";
import { getServerLocale } from "@/i18n/server";

export default async function HomePage() {
  const locale = await getServerLocale();
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1280px] px-6 md:px-8">
      {/* Hero with frameless 3D technology centerpiece */}
      <section className="grid grid-cols-1 items-center gap-10 py-16 md:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div>
          <p className="text-[13px] font-medium leading-[1.3] tracking-[0.4px] text-ink-subtle">
            {dict.home.eyebrow}
          </p>
          <h1 className="mt-4 max-w-[720px] text-[40px] font-semibold leading-[1.08] tracking-[-1.6px] text-ink sm:text-[52px] sm:tracking-[-1.8px] lg:text-[64px] lg:leading-[1.06] lg:tracking-[-2.4px]">
            {dict.home.headline}
          </h1>
          <p className="mt-6 max-w-[60ch] text-[18px] leading-[1.5] tracking-[-0.1px] text-ink-muted">
            {dict.home.subhead}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button variant="primary" asChild>
              <Link href="/request-demo">
                {dict.home.primaryCta}
                <ArrowRight
                  className="h-4 w-4 rtl:rotate-180"
                  strokeWidth={1.75}
                />
              </Link>
            </Button>
          </div>
        </div>

        <HeroMeshStage />
      </section>

      {/* Selected Work / Portfolio */}
      <section
        id="work"
        className="border-t border-hairline pt-16 pb-24 md:pt-20"
      >
        <Reveal>
          <div className="mb-8 flex flex-col gap-2">
            <p className="text-[13px] font-medium leading-[1.3] tracking-[0.4px] text-ink-subtle">
              {dict.portfolio.eyebrow}
            </p>
            <h2 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.6px] text-ink md:text-[40px] md:leading-[1.15] md:tracking-[-1px]">
              {dict.portfolio.heading}
            </h2>
            <p className="max-w-[60ch] text-[16px] leading-[1.5] tracking-[-0.05px] text-ink-subtle">
              {dict.portfolio.subtitle}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PORTFOLIO_PROJECTS.map((project, index) => (
            <Reveal
              key={project.id}
              delayMs={index * 60}
              className="et-card-3d-stage h-full"
            >
              <Card className="et-card-3d flex h-full flex-col hover:border-hairline-strong">
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge tone={project.live ? "success" : "neutral"}>
                    {dict.portfolio.liveLabel}
                  </StatusBadge>
                  <span
                    dir="ltr"
                    className="font-mono text-[12px] text-ink-tertiary"
                  >
                    {project.displayDomain}
                  </span>
                </div>

                <h3 className="mt-4 text-[22px] font-medium leading-[1.25] tracking-[-0.4px] text-ink">
                  {project.name}
                </h3>
                <p className="mt-2 flex-1 text-[14px] leading-[1.5] text-ink-subtle">
                  {dict.portfolio.projects[project.id].description}
                </p>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {project.tagKeys.map((tagKey) => (
                    <span
                      key={tagKey}
                      className="inline-flex items-center rounded-pill border border-hairline bg-surface-2 px-2 py-0.5 text-[12px] leading-[1.4] text-ink-muted"
                    >
                      {dict.portfolio.tags[tagKey]}
                    </span>
                  ))}
                </div>

                <div className="mt-6 border-t border-hairline pt-4">
                  <Button variant="secondary" asChild>
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{dict.portfolio.visitSite}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </a>
                  </Button>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
