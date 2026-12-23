import Link from "next/link";
import { SandboxActions } from "@/components/admin/sandbox-actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { StatusBadge } from "@/components/ui/status-badge";
import type { DemoLifecycleStatus } from "@/db/repository";
import { getDictionary } from "@/i18n";
import { getServerLocale } from "@/i18n/server";
import {
  formatUtcTimestamp,
  listSandboxesWithRequests,
} from "@/layers/orchestration/portal-queries";

export const dynamic = "force-dynamic";

function isSuccessStatus(status: DemoLifecycleStatus): boolean {
  return status === "ready" || status === "promoted";
}

export default async function AdminSandboxesPage() {
  const [locale, rows] = await Promise.all([
    getServerLocale(),
    listSandboxesWithRequests(),
  ]);
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 md:px-8 md:py-20">
      {/* Header */}
      <Reveal>
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[13px] font-medium leading-[1.3] tracking-[0.4px] text-ink-subtle">
              {dict.admin.eyebrow}
            </p>
            <h1 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-[-1px] text-ink md:text-[40px]">
              {dict.admin.heading}
            </h1>
            <p className="mt-2 max-w-[60ch] text-[16px] leading-[1.5] tracking-[-0.05px] text-ink-subtle">
              {dict.admin.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <StatusBadge className="tabular-nums">
              {rows.length} {dict.admin.totalSuffix}
            </StatusBadge>
            <Button variant="primary" asChild>
              <Link href="/request-demo">{dict.admin.newDemoRequest}</Link>
            </Button>
          </div>
        </div>
      </Reveal>

      {/* Empty state */}
      {rows.length === 0 ? (
        <Reveal delayMs={50}>
          <Card className="py-12 text-center">
            <h2 className="text-[22px] font-medium leading-[1.25] tracking-[-0.4px] text-ink">
              {dict.admin.emptyTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-[440px] text-[14px] leading-[1.5] text-ink-subtle">
              {dict.admin.emptyBody}
            </p>
            <div className="mt-6">
              <Button variant="primary" asChild>
                <Link href="/request-demo">{dict.admin.emptyCta}</Link>
              </Button>
            </div>
          </Card>
        </Reveal>
      ) : (
        <Reveal delayMs={50}>
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-start">
                <thead>
                  <tr className="border-b border-hairline bg-surface-2 text-[12px] font-medium text-ink-subtle">
                    <th className="px-6 py-3 text-start">
                      {dict.admin.colClient}
                    </th>
                    <th className="px-6 py-3 text-start">
                      {dict.admin.colSlug}
                    </th>
                    <th className="px-6 py-3 text-start">
                      {dict.admin.colStatus}
                    </th>
                    <th className="px-6 py-3 text-start">
                      {dict.admin.colCreated}
                    </th>
                    <th className="px-6 py-3 text-end">
                      {dict.admin.colActions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {rows.map(({ sandbox, request }) => (
                    <tr
                      key={sandbox.id}
                      className="transition-colors hover:bg-surface-2"
                    >
                      <td className="px-6 py-4 align-middle">
                        <div className="text-[14px] font-medium text-ink">
                          {request?.companyName ?? dict.admin.unknownCompany}
                        </div>
                        <div className="mt-0.5 text-[12px] text-ink-subtle">
                          {request ? (
                            <>
                              {request.fullName} ·{" "}
                              <span dir="ltr">{request.workEmail}</span>
                            </>
                          ) : (
                            <span dir="ltr" className="font-mono">
                              {sandbox.requestId}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        <div
                          dir="ltr"
                          className="font-mono text-[13px] text-ink"
                        >
                          {sandbox.slug}
                        </div>
                        <div
                          dir="ltr"
                          className="mt-0.5 font-mono text-[12px] text-ink-tertiary tabular-nums"
                        >
                          {sandbox.provider} · {sandbox.id.slice(0, 8)}
                        </div>
                        {sandbox.productionUrl ? (
                          <a
                            href={sandbox.productionUrl}
                            target="_blank"
                            rel="noreferrer"
                            dir="ltr"
                            className="mt-1 inline-block font-mono text-[12px] text-primary transition-colors hover:text-primary-hover"
                          >
                            {sandbox.productionUrl}
                          </a>
                        ) : null}
                      </td>

                      <td className="px-6 py-4 align-middle">
                        <StatusBadge
                          tone={
                            isSuccessStatus(sandbox.status)
                              ? "success"
                              : "neutral"
                          }
                        >
                          <span dir="ltr">{dict.statuses[sandbox.status]}</span>
                        </StatusBadge>
                      </td>

                      <td className="px-6 py-4 align-middle whitespace-nowrap">
                        <span
                          dir="ltr"
                          className="font-mono text-[12px] text-ink-subtle tabular-nums"
                        >
                          {formatUtcTimestamp(sandbox.createdAt)}
                        </span>
                      </td>

                      <td className="px-6 py-4 align-middle text-end">
                        <SandboxActions
                          sandboxId={sandbox.id}
                          status={sandbox.status}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </Reveal>
      )}
    </div>
  );
}
