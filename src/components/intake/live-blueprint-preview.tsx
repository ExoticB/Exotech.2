"use client";

import { ArrowDown, Loader2, RotateCcw } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import type { BlueprintSpec } from "@/lib/preview-generator";

export interface LiveBlueprintPreviewProps {
  spec: BlueprintSpec;
  isSubmitting: boolean;
  onConfirmSubmit: () => void;
  onReset: () => void;
}

export function LiveBlueprintPreview({
  spec,
  isSubmitting,
  onConfirmSubmit,
  onReset,
}: LiveBlueprintPreviewProps) {
  const { dict } = useLocale();

  return (
    <Card
      variant="screenshot"
      className="overflow-hidden p-0 lg:sticky lg:top-20"
    >
      {/* Top chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span dir="ltr" className="font-mono text-[12px] text-ink">
            {dict.intake.preview.headerFile}
          </span>
          <span className="text-[12px] text-ink-tertiary">
            {dict.intake.preview.archetypes[spec.archetype]}
          </span>
        </div>
        <StatusBadge tone="success">{dict.intake.preview.liveBadge}</StatusBadge>
      </div>

      {/* Live Blueprint Body */}
      <div className="space-y-4 bg-canvas p-5">
        {spec.archetype === "website" ? (
          <div className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
            {/* Browser address bar */}
            <div className="flex items-center justify-between gap-3 border-b border-hairline bg-surface-2 px-4 py-2">
              <span
                dir="ltr"
                className="truncate font-mono text-[11px] text-ink-subtle"
              >
                https://{spec.domain}
              </span>
              <div className="flex items-center gap-3 text-[11px] text-ink-tertiary">
                {spec.navItems.map((item) => (
                  <span key={item} className="hidden sm:inline">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Hero wireframe */}
            <div className="border-b border-hairline p-5">
              <p className="text-[18px] font-semibold leading-[1.2] tracking-[-0.4px] text-ink">
                {spec.title}
              </p>
              <p className="mt-2 line-clamp-2 text-[13px] leading-[1.5] text-ink-subtle">
                {spec.subtitle}
              </p>
              <div className="mt-4 inline-flex rounded-md bg-primary px-3 py-1.5 text-[12px] font-medium text-on-primary">
                {spec.ctaLabel}
              </div>
            </div>

            {/* Sections / Storefront modules */}
            <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2">
              {spec.sections.map((section, idx) => (
                <div
                  key={`${section}-${idx}`}
                  className="rounded-md border border-hairline bg-surface-2 px-3 py-2.5"
                >
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] text-ink-tertiary tabular-nums"
                  >
                    0{idx + 1}
                  </span>
                  <p className="mt-1 text-[13px] font-medium text-ink">
                    {section}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {spec.archetype === "system" ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-hairline bg-surface-1 p-4">
              <p className="text-[18px] font-semibold leading-[1.2] tracking-[-0.4px] text-ink">
                {spec.title}
              </p>
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.5] text-ink-subtle">
                {spec.subtitle}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-ink-tertiary">
                  {dict.intake.preview.rolesLabel}:
                </span>
                {spec.roles.map((role) => (
                  <span
                    key={role}
                    className="rounded-pill border border-hairline bg-surface-2 px-2 py-0.5 text-[11px] text-ink-muted"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>

            {/* KPI row */}
            <div className="grid grid-cols-3 gap-2.5">
              {spec.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-lg border border-hairline bg-surface-1 px-3 py-3"
                >
                  <p className="font-mono text-[18px] font-medium text-ink tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-subtle">
                    {kpi.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Entity / Module rows */}
            <div className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
              <div className="border-b border-hairline bg-surface-2 px-4 py-2 text-[11px] font-medium text-ink-subtle">
                {dict.intake.preview.modulesLabel}
              </div>
              <ul className="divide-y divide-hairline">
                {spec.modules.map((mod, idx) => (
                  <li
                    key={`${mod}-${idx}`}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px]"
                  >
                    <span className="text-ink">{mod}</span>
                    <span
                      dir="ltr"
                      className="font-mono text-[11px] text-ink-tertiary tabular-nums"
                    >
                      mod_0{idx + 1}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        {spec.archetype === "automation" ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-hairline bg-surface-1 p-4">
              <p className="text-[18px] font-semibold leading-[1.2] tracking-[-0.4px] text-ink">
                {spec.title}
              </p>
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.5] text-ink-subtle">
                {spec.subtitle}
              </p>
            </div>

            {/* Trigger -> Process -> Decision -> Action flow */}
            <ol className="space-y-1">
              {spec.steps.map((step, idx) => (
                <li key={step.stage} className="flex flex-col items-stretch">
                  <div className="flex items-start justify-between gap-3 rounded-lg border border-hairline bg-surface-1 px-4 py-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium tracking-[0.4px] text-primary">
                        {dict.intake.preview.stages[step.stage]}
                      </span>
                      <p className="mt-0.5 text-[13px] leading-[1.4] text-ink">
                        {step.detail}
                      </p>
                    </div>
                    <span
                      dir="ltr"
                      className="shrink-0 font-mono text-[11px] text-ink-tertiary tabular-nums"
                    >
                      0{idx + 1}
                    </span>
                  </div>
                  {idx < spec.steps.length - 1 ? (
                    <div className="flex justify-center py-0.5 text-ink-tertiary">
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>

            {/* Detected integrations */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-ink-tertiary">
                {dict.intake.preview.integrationsLabel}:
              </span>
              {spec.integrations.map((item) => (
                <span
                  key={item}
                  dir="ltr"
                  className="rounded-pill border border-hairline bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <p className="text-[12px] text-ink-tertiary">
          {dict.intake.preview.hint}
        </p>
      </div>

      {/* Decision bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface-2 px-5 py-4">
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onReset}
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{dict.intake.preview.resetCta}</span>
        </Button>

        <Button
          type="button"
          variant="primary"
          disabled={isSubmitting}
          onClick={onConfirmSubmit}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              <span>{dict.intake.preview.confirmPending}</span>
            </>
          ) : (
            <span>{dict.intake.preview.confirmCta}</span>
          )}
        </Button>
      </div>
    </Card>
  );
}
