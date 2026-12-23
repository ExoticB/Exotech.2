import { DemoRequestForm } from "@/components/intake/demo-request-form";
import { Reveal } from "@/components/ui/reveal";
import { getDictionary } from "@/i18n";
import { getServerLocale } from "@/i18n/server";

export default async function RequestDemoPage() {
  const locale = await getServerLocale();
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 md:px-8 md:py-16">
      <Reveal>
        <div className="mb-8">
          <p className="text-[13px] font-medium leading-[1.3] tracking-[0.4px] text-ink-subtle">
            {dict.intake.eyebrow}
          </p>
          <h1 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-[-1px] text-ink md:text-[40px]">
            {dict.intake.heading}
          </h1>
          <p className="mt-3 max-w-[65ch] text-[16px] leading-[1.5] tracking-[-0.05px] text-ink-subtle">
            {dict.intake.subtitle}
          </p>
        </div>
      </Reveal>

      <Reveal delayMs={40}>
        <DemoRequestForm />
      </Reveal>
    </div>
  );
}
