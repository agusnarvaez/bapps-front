"use client";

import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import Button from "@/components/ui/Button";

export default function HeroSection() {
  const t = useTranslations("hero");
  const locale = useLocale();

  return (
    <section id="hero" className="stars relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-x-8 gap-y-12 px-6 pt-28 lg:min-h-[min(100svh,840px)] lg:grid-cols-12 lg:pb-12 lg:pt-24">
        <div className="lg:col-span-7">
          {/* El h1 es el LCP: sin animación de entrada, para que se pinte antes de que corra el JS. */}
          <h1 className="font-[family-name:var(--font-display)] text-4xl leading-[1.08] text-balance sm:text-5xl xl:text-7xl">
            {t("title")}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground-muted">
            {t("subtitle")}
          </p>
          <div className="mt-8 flex flex-wrap gap-2 sm:gap-3">
            <Button href={`/${locale}/contact`}>{t("cta")}</Button>
            <Button href={`/${locale}/projects`} variant="secondary">
              {t("ctaSecondary")}
            </Button>
          </div>
        </div>

        {/* En el celu el cohete sale desde abajo y se corta contra la sección que sigue. */}
        <div className="pointer-events-none flex h-80 justify-center lg:col-span-5 lg:h-auto">
          <Image
            src="/images/rocket-hero.webp"
            alt=""
            width={564}
            height={1000}
            priority
            className="liftoff h-[440px] w-auto max-w-none lg:h-[min(76svh,640px)]"
          />
        </div>
      </div>
    </section>
  );
}
