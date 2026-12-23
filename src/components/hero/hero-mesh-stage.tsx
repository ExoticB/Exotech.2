"use client";

import dynamic from "next/dynamic";
import { useLocale } from "@/components/providers/locale-provider";

function HeroMeshSkeleton() {
  return <div className="h-full w-full" aria-hidden="true" />;
}

const DynamicHeroMeshCanvas = dynamic(
  () =>
    import("@/components/hero/hero-mesh-canvas").then(
      (mod) => mod.HeroMeshCanvas,
    ),
  {
    ssr: false,
    loading: () => <HeroMeshSkeleton />,
  },
);

export function HeroMeshStage() {
  const { dict } = useLocale();

  return (
    <div className="relative h-[320px] w-full overflow-hidden sm:h-[380px] lg:h-[420px]">
      <DynamicHeroMeshCanvas ariaLabel={dict.home.meshAriaLabel} />
    </div>
  );
}
