"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { DiscoveryQA } from "@/components/intake/discovery-qa";
import { LiveBlueprintPreview } from "@/components/intake/live-blueprint-preview";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import type { DiscoveryAnswers } from "@/db/repository";
import {
  DemoRequestInputSchema,
  type DemoRequestInput,
  type ParsedDemoRequestInput,
} from "@/layers/entry/schema";
import {
  buildProjectSummary,
  generateLiveBlueprint,
} from "@/lib/preview-generator";

interface IntakeApiSuccess {
  request: {
    id: string;
    workEmail: string;
    companyName: string;
    status: string;
  };
  sandbox: {
    id: string;
    slug: string;
    provider: string;
    previewUrl: string;
    status: string;
  };
  demoAccountId: string;
  deduplicated: boolean;
  demoAccessToken?: string;
  portalPath?: string;
}

interface IntakeApiError {
  error?: string;
  issues?: Array<{ path?: Array<string | number>; message: string }>;
}

const EMPTY_ANSWERS: DiscoveryAnswers = {
  problem: "",
  users: "",
  features: "",
  styleOrGoal: "",
};

const KNOWN_FIELDS = new Set<keyof DemoRequestInput>([
  "fullName",
  "workEmail",
  "companyName",
  "projectCategory",
  "customCategory",
  "projectSummary",
  "timeline",
  "preferredDemoSlug",
]);

function formatTemplate(
  template: string,
  values: Record<string, string>,
): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, value),
    template,
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-[12px] leading-[1.4] text-ink-muted"
    >
      <AlertCircle
        className="h-3.5 w-3.5 shrink-0 text-ink-subtle"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span>{message}</span>
    </p>
  );
}

function CopyButton({
  value,
  label,
  copyText,
  copiedText,
}: {
  value: string;
  label: string;
  copyText: string;
  copiedText: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${label} ${copiedText}` : `${copyText} ${label}`}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-hairline bg-surface-1 px-2.5 text-[12px] font-medium text-ink-muted transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-hairline-strong hover:bg-surface-2 hover:text-ink active:scale-[0.97] cursor-pointer"
    >
      {copied ? (
        <>
          <Check
            className="h-3.5 w-3.5 text-semantic-success"
            strokeWidth={1.75}
          />
          <span>{copiedText}</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{copyText}</span>
        </>
      )}
    </button>
  );
}

export function DemoRequestForm() {
  const { dict } = useLocale();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<IntakeApiSuccess | null>(null);
  const [answers, setAnswers] = useState<DiscoveryAnswers>(EMPTY_ANSWERS);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DemoRequestInput, unknown, ParsedDemoRequestInput>({
    resolver: zodResolver(DemoRequestInputSchema),
    defaultValues: {
      fullName: "",
      workEmail: "",
      companyName: "",
      projectCategory: "web_app",
      customCategory: "",
      projectSummary: "",
      timeline: "1_3_months",
      preferredDemoSlug: "",
    },
  });

  const companyName = watch("companyName") ?? "";
  const projectCategory = watch("projectCategory") ?? "web_app";
  const customCategory = watch("customCategory") ?? "";
  const preferredDemoSlug = watch("preferredDemoSlug") ?? "";

  function handleAnswersChange(next: DiscoveryAnswers) {
    setAnswers(next);
    const composed = buildProjectSummary({
      companyName,
      projectCategory,
      customCategory,
      preferredDemoSlug,
      answers: next,
    });
    setValue("projectSummary", composed, { shouldValidate: false });
    if (composed.length >= 20) {
      clearErrors("projectSummary");
    }
  }

  const blueprint = useMemo(
    () =>
      generateLiveBlueprint({
        companyName,
        projectCategory,
        customCategory,
        preferredDemoSlug,
        answers,
      }),
    [companyName, projectCategory, customCategory, preferredDemoSlug, answers],
  );

  async function onSubmit(values: ParsedDemoRequestInput) {
    setSubmitError(null);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          discoveryAnswers: answers,
        }),
      });

      const payload = (await response.json()) as IntakeApiSuccess &
        IntakeApiError;

      if (!response.ok) {
        if (response.status === 400 && Array.isArray(payload.issues)) {
          for (const issue of payload.issues) {
            const firstKey = issue.path?.[0];
            if (
              typeof firstKey === "string" &&
              KNOWN_FIELDS.has(firstKey as keyof DemoRequestInput)
            ) {
              setError(firstKey as keyof DemoRequestInput, {
                type: "server",
                message:
                  firstKey === "projectSummary"
                    ? dict.intake.summaryRequiredError
                    : issue.message,
              });
            }
          }
          setSubmitError(dict.intake.validationBanner);
          return;
        }

        setSubmitError(payload.error ?? dict.intake.genericError);
        return;
      }

      setResult(payload);
    } catch {
      setSubmitError(dict.intake.networkError);
    }
  }

  function triggerValidatedSubmit() {
    const composed = buildProjectSummary({
      companyName,
      projectCategory,
      customCategory,
      preferredDemoSlug,
      answers,
    });
    setValue("projectSummary", composed, { shouldValidate: false });
    void handleSubmit(onSubmit, (fieldErrors) => {
      if (fieldErrors.projectSummary) {
        setError("projectSummary", {
          type: "manual",
          message: dict.intake.summaryRequiredError,
        });
      }
      setSubmitError(dict.intake.validationBanner);
    })();
  }

  function handleReset() {
    setResult(null);
    setSubmitError(null);
    setAnswers(EMPTY_ANSWERS);
    reset();
  }

  if (result) {
    const resolvedPortalPath =
      result.portalPath ??
      (result.demoAccessToken
        ? `/demo/${encodeURIComponent(result.demoAccessToken)}`
        : null);

    return (
      <Card className="mx-auto max-w-[760px] overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="success">{result.sandbox.status}</StatusBadge>
            {result.deduplicated ? (
              <StatusBadge>{dict.intake.activeReusedBadge}</StatusBadge>
            ) : null}
          </div>
          <span dir="ltr" className="font-mono text-[12px] text-ink-tertiary">
            {result.sandbox.provider}
          </span>
        </div>

        <div className="space-y-6 p-6">
          <div>
            <h2 className="text-[22px] font-medium leading-[1.25] tracking-[-0.4px] text-ink">
              {result.deduplicated
                ? dict.intake.confirmedTitleReused
                : dict.intake.confirmedTitleNew}
            </h2>
            <p className="mt-1.5 text-[14px] leading-[1.5] text-ink-subtle">
              {result.deduplicated
                ? formatTemplate(dict.intake.confirmedSubtitleReused, {
                    email: result.request.workEmail,
                    company: result.request.companyName,
                  })
                : formatTemplate(dict.intake.confirmedSubtitleNew, {
                    company: result.request.companyName,
                  })}
            </p>
          </div>

          <dl className="divide-y divide-hairline rounded-md border border-hairline bg-canvas">
            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.intake.requestId}
              </dt>
              <dd
                dir="ltr"
                className="font-mono text-[13px] text-ink break-all"
              >
                {result.request.id}
              </dd>
            </div>

            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.intake.sandboxId}
              </dt>
              <dd
                dir="ltr"
                className="font-mono text-[13px] text-ink break-all"
              >
                {result.sandbox.id}
              </dd>
            </div>

            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-[12px] text-ink-subtle">
                {dict.intake.slugProvider}
              </dt>
              <dd dir="ltr" className="font-mono text-[13px] text-ink-muted">
                {result.sandbox.slug} · {result.sandbox.provider}
              </dd>
            </div>

            {resolvedPortalPath ? (
              <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[12px] text-ink-subtle">
                  {dict.intake.previewUrl}
                </dt>
                <dd className="flex flex-wrap items-center gap-2">
                  <Link
                    href={resolvedPortalPath}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 font-mono text-[13px] text-primary transition-colors hover:text-primary-hover break-all"
                  >
                    <span>/demo/{result.sandbox.slug}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      strokeWidth={1.75}
                    />
                  </Link>
                  <CopyButton
                    value={resolvedPortalPath}
                    label={dict.intake.previewUrl}
                    copyText={dict.intake.copy}
                    copiedText={dict.intake.copied}
                  />
                </dd>
              </div>
            ) : null}
          </dl>

          {result.demoAccessToken ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-ink-muted">
                  {dict.intake.demoAccessToken}
                </span>
                <CopyButton
                  value={result.demoAccessToken}
                  label={dict.intake.demoAccessToken}
                  copyText={dict.intake.copy}
                  copiedText={dict.intake.copied}
                />
              </div>
              <div
                dir="ltr"
                className="rounded-md border border-hairline bg-surface-2 p-3 font-mono text-[12px] leading-[1.5] text-ink-muted break-all"
              >
                {result.demoAccessToken}
              </div>
              <p className="text-[12px] leading-[1.4] text-ink-tertiary">
                {dict.intake.tokenLocalNote}
              </p>
            </div>
          ) : (
            <p className="rounded-md border border-hairline bg-surface-2 px-3 py-2.5 text-[12px] leading-[1.4] text-ink-subtle">
              {result.deduplicated
                ? dict.intake.tokenReusedNote
                : dict.intake.tokenSentNote}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {resolvedPortalPath ? (
                <Button variant="primary" asChild>
                  <Link href={resolvedPortalPath}>{dict.intake.openPortal}</Link>
                </Button>
              ) : null}
              <Button variant="secondary" onClick={handleReset}>
                {dict.intake.submitAnother}
              </Button>
            </div>
            <Button variant="tertiary" asChild>
              <Link href="/">
                <ArrowLeft
                  className="h-4 w-4 rtl:rotate-180"
                  strokeWidth={1.75}
                />
                {dict.intake.backToOverview}
              </Link>
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        triggerValidatedSubmit();
      }}
      noValidate
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.05fr_0.95fr]"
    >
      {/* Left column: Simplified Details + Guided Voice/Text Q&A */}
      <div className="space-y-6">
        <Card className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-medium text-ink">
              {dict.intake.detailsTitle}
            </h2>
            <span className="text-[12px] text-ink-tertiary">
              {dict.intake.sandboxFootnote}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="fullName">{dict.intake.fullName}</Label>
              <Input
                id="fullName"
                autoComplete="name"
                placeholder={dict.intake.fullNamePlaceholder}
                aria-invalid={Boolean(errors.fullName)}
                className="mt-1.5"
                {...register("fullName")}
              />
              <FieldError message={errors.fullName?.message} />
            </div>

            <div>
              <Label htmlFor="workEmail">{dict.intake.workEmail}</Label>
              <Input
                id="workEmail"
                type="email"
                dir="ltr"
                autoComplete="email"
                placeholder={dict.intake.workEmailPlaceholder}
                aria-invalid={Boolean(errors.workEmail)}
                className="mt-1.5"
                {...register("workEmail")}
              />
              <FieldError message={errors.workEmail?.message} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="companyName">{dict.intake.companyName}</Label>
              <Input
                id="companyName"
                autoComplete="organization"
                placeholder={dict.intake.companyNamePlaceholder}
                aria-invalid={Boolean(errors.companyName)}
                className="mt-1.5"
                {...register("companyName")}
              />
              <FieldError message={errors.companyName?.message} />
            </div>

            <div>
              <Label htmlFor="projectCategory">
                {dict.intake.projectCategory}
              </Label>
              <Select
                id="projectCategory"
                aria-invalid={Boolean(errors.projectCategory)}
                className="mt-1.5"
                {...register("projectCategory")}
              >
                <option value="website">{dict.categories.website}</option>
                <option value="web_app">{dict.categories.web_app}</option>
                <option value="software_system">
                  {dict.categories.software_system}
                </option>
                <option value="ai_automation">
                  {dict.categories.ai_automation}
                </option>
                <option value="other">{dict.categories.other}</option>
              </Select>
              <FieldError message={errors.projectCategory?.message} />
            </div>
          </div>

          {projectCategory === "other" ? (
            <div>
              <Label htmlFor="customCategory">
                {dict.intake.customCategory}
              </Label>
              <Input
                id="customCategory"
                placeholder={dict.intake.customCategoryPlaceholder}
                aria-invalid={Boolean(errors.customCategory)}
                className="mt-1.5"
                {...register("customCategory")}
              />
              <FieldError message={errors.customCategory?.message} />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="timeline">{dict.intake.timeline}</Label>
              <Select
                id="timeline"
                aria-invalid={Boolean(errors.timeline)}
                className="mt-1.5"
                {...register("timeline")}
              >
                <option value="immediate">{dict.timelines.immediate}</option>
                <option value="1_3_months">
                  {dict.timelines["1_3_months"]}
                </option>
                <option value="3_6_months">
                  {dict.timelines["3_6_months"]}
                </option>
                <option value="exploratory">
                  {dict.timelines.exploratory}
                </option>
              </Select>
              <FieldError message={errors.timeline?.message} />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor="preferredDemoSlug">
                  {dict.intake.preferredSlug}
                </Label>
                <span className="text-[12px] text-ink-tertiary">
                  {dict.intake.optional}
                </span>
              </div>
              <Input
                id="preferredDemoSlug"
                dir="ltr"
                placeholder={dict.intake.preferredSlugPlaceholder}
                aria-invalid={Boolean(errors.preferredDemoSlug)}
                className="mt-1.5 font-mono text-[14px]"
                {...register("preferredDemoSlug")}
              />
              <FieldError message={errors.preferredDemoSlug?.message} />
            </div>
          </div>
        </Card>

        <DiscoveryQA
          answers={answers}
          onChange={handleAnswersChange}
          disabled={isSubmitting}
          error={errors.projectSummary?.message}
        />

        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-hairline-strong bg-surface-2 px-4 py-3 text-[14px] leading-[1.5] text-ink-muted"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        ) : null}
      </div>

      {/* Right column: Side-by-side Live Blueprint Preview */}
      <LiveBlueprintPreview
        spec={blueprint}
        isSubmitting={isSubmitting}
        onConfirmSubmit={triggerValidatedSubmit}
        onReset={handleReset}
      />
    </form>
  );
}
