import { ArrowLeft, ExternalLink, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { StatusBadge } from "@/components/ui/status-badge";
import type { DemoLifecycleStatus } from "@/db/repository";
import { getDictionary } from "@/i18n";
import { getServerLocale } from "@/i18n/server";
import {
  formatUtcTimestamp,
  getSandboxPortalByToken,
} from "@/layers/orchestration/portal-queries";

export const dynamic = "force-dynamic";

function isSuccessStatus(status: DemoLifecycleStatus): boolean {
  return status === "ready" || status === "promoted";
}

function formatRemainingTtl(
  expiresAt: Date,
  expiredLabel: string,
  remainingLabel: string,
): string {
  const diffMs = expiresAt.getTime() - Date.now();
  if (diffMs <= 0) return expiredLabel;
  const totalHours = Math.ceil(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) {
    return `${days}d ${hours}h ${remainingLabel}`;
  }
  return `${hours}h ${remainingLabel}`;
}

export default async function DemoPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const [{ token }, locale] = await Promise.all([params, getServerLocale()]);
  const dict = getDictionary(locale);
  const lookup = await getSandboxPortalByToken(token);

  if (!lookup.ok) {
    return (
      <div className="mx-auto max-w-[640px] px-6 py-20 md:px-8">
        <Reveal>
          <Card className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <StatusBadge>{dict.portal.invalidBadge}</StatusBadge>
              <ShieldAlert
                className="h-5 w-5 text-ink-subtle"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>

            <div>
              <h1 className="text-[22px] font-medium leading-[1.25] tracking-[-0.4px] text-ink">
                {dict.portal.invalidTitle}
              </h1>
              <p className="mt-2 text-[14px] leading-[1.5] text-ink-subtle">
                {dict.portal.invalidBody}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
              <Button variant="primary" asChild>
                <Link href="/request-demo">{dict.portal.requestNewDemo}</Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link href="/">
                  <ArrowLeft
                    className="h-4 w-4 rtl:rotate-180"
                    strokeWidth={1.75}
                  />
                  {dict.portal.backToOverview}
                </Link>
              </Button>
            </div>
          </Card>
        </Reveal>
      </div>
    );
  }

  const { request, demoAccount, sandbox, events } = lookup;
  const isTornDown =
    sandbox.status === "torn_down" || demoAccount.status === "revoked";

  return (
    <div className="mx-auto max-w-[880px] px-6 py-16 md:px-8 md:py-20">
      {/* Header */}
      <Reveal>
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-[13px] font-medium leading-[1.3] tracking-[0.4px] text-ink-subtle">
              {dict.portal.eyebrow}
            </p>
            <h1 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-[-1px] text-ink md:text-[40px]">
              {request.companyName}
            </h1>
            <p className="mt-2 text-[14px] leading-[1.5] text-ink-subtle">
              {request.projectCategory === "other" && request.customCategory
                ? request.customCategory
                : dict.categories[request.projectCategory]}{" "}
              · {dict.portal.requestedBy} {request.fullName}
            </p>
            <p className="mt-3 max-w-[60ch] text-[16px] leading-[1.5] tracking-[-0.05px] text-ink-muted">
              {request.projectSummary}
            </p>
          </div>

          <div className="shrink-0">
            <StatusBadge
              tone={isSuccessStatus(sandbox.status) ? "success" : "neutral"}
            >
              <span dir="ltr">{dict.statuses[sandbox.status]}</span>
            </StatusBadge>
          </div>
        </div>
      </Reveal>

      {isTornDown ? (
        <div
          role="status"
          className="mb-6 rounded-md border border-hairline-strong bg-surface-2 px-4 py-3 text-[14px] leading-[1.5] text-ink-muted"
        >
          {dict.portal.tornDownNotice}
        </div>
      ) : null}

      {/* Sandbox specification panel */}
      <Reveal delayMs={40}>
        <Card className="mb-6 overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-6 py-4">
            <h2 className="text-[14px] font-medium text-ink">
              {dict.portal.envDetailsTitle}
            </h2>
            <span dir="ltr" className="font-mono text-[12px] text-ink-tertiary">
              {sandbox.provider}
            </span>
          </div>

          <dl className="divide-y divide-hairline">
            <div className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.portal.previewUrl}
              </dt>
              <dd>
                <a
                  href={sandbox.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  dir="ltr"
                  className="inline-flex items-center gap-1.5 font-mono text-[13px] text-primary transition-colors hover:text-primary-hover break-all"
                >
                  <span>{sandbox.previewUrl}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </a>
              </dd>
            </div>

            {sandbox.productionUrl ? (
              <div className="flex flex-col gap-1 bg-surface-2 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="flex items-center gap-2 text-[12px] text-ink-muted">
                  <span>{dict.portal.productionUrl}</span>
                  <StatusBadge tone="success">
                    {dict.portal.liveBadge}
                  </StatusBadge>
                </dt>
                <dd>
                  <a
                    href={sandbox.productionUrl}
                    target="_blank"
                    rel="noreferrer"
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 font-mono text-[13px] text-primary transition-colors hover:text-primary-hover break-all"
                  >
                    <span>{sandbox.productionUrl}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </a>
                </dd>
              </div>
            ) : null}

            <div className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.portal.sandboxId}
              </dt>
              <dd
                dir="ltr"
                className="font-mono text-[13px] text-ink break-all"
              >
                {sandbox.id}
              </dd>
            </div>

            <div className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.portal.requestId}
              </dt>
              <dd
                dir="ltr"
                className="font-mono text-[13px] text-ink break-all"
              >
                {request.id}
              </dd>
            </div>

            <div className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.portal.slugProvider}
              </dt>
              <dd dir="ltr" className="font-mono text-[13px] text-ink-muted">
                {sandbox.slug} · {sandbox.provider}
              </dd>
            </div>

            <div className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {sandbox.promotedAt
                  ? dict.portal.promotedAt
                  : sandbox.tornDownAt
                    ? dict.portal.tornDownAt
                    : dict.portal.expiryTtl}
              </dt>
              <dd
                dir="ltr"
                className="font-mono text-[13px] text-ink-muted tabular-nums"
              >
                {sandbox.promotedAt
                  ? formatUtcTimestamp(sandbox.promotedAt)
                  : sandbox.tornDownAt
                    ? formatUtcTimestamp(sandbox.tornDownAt)
                    : `${formatUtcTimestamp(sandbox.expiresAt)} (${formatRemainingTtl(sandbox.expiresAt, dict.portal.expiredLabel, dict.portal.remainingLabel)})`}
              </dd>
            </div>

            <div className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.portal.demoAccount}
              </dt>
              <dd className="flex flex-wrap items-center gap-2 font-mono text-[13px] text-ink-muted">
                <span dir="ltr">{demoAccount.email}</span>
                <StatusBadge>
                  <span dir="ltr">{dict.statuses[demoAccount.status]}</span>
                </StatusBadge>
              </dd>
            </div>
          </dl>
        </Card>
      </Reveal>

      {/* Lifecycle timeline panel */}
      <Reveal delayMs={80}>
        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between gap-2 border-b border-hairline px-6 py-4">
            <h2 className="text-[14px] font-medium text-ink">
              {dict.portal.eventsTitle}
            </h2>
            <StatusBadge className="tabular-nums">
              {events.length} {dict.portal.eventsCountSuffix}
            </StatusBadge>
          </div>

          {events.length === 0 ? (
            <p className="px-6 py-8 text-[14px] text-ink-subtle">
              {dict.portal.eventsEmpty}
            </p>
          ) : (
            <ol className="divide-y divide-hairline">
              {events.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge>{dict.layers[event.layer]}</StatusBadge>
                    <span dir="ltr" className="font-mono text-[13px] text-ink">
                      {event.eventType}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[12px]">
                    <span
                      dir="ltr"
                      className="font-mono text-ink-subtle"
                    >
                      {event.actor}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-ink-tertiary tabular-nums"
                    >
                      {formatUtcTimestamp(event.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </Reveal>

      <div className="mt-6">
        <Button variant="secondary" asChild>
          <Link href="/">
            <ArrowLeft
              className="h-4 w-4 rtl:rotate-180"
              strokeWidth={1.75}
            />
            {dict.portal.backToOverview}
          </Link>
        </Button>
      </div>
    </div>
  );
}
