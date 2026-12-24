"use client";

import { useTranslations, useLocale } from "next-intl";
import Button from "@/components/ui/Button";

export default function CTASection() {
  const t = useTranslations("cta");
  const locale = useLocale();

  return (
    <section className="stars border-t border-border py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="max-w-4xl font-[family-name:var(--font-display)] text-4xl leading-[1.1] text-balance sm:text-5xl lg:text-6xl">
          {t("title")}
        </h2>
        <p className="mt-6 text-lg text-foreground-muted">{t("subtitle")}</p>
        <div className="mt-8 flex flex-wrap gap-2 sm:gap-3">
          <Button href={`/${locale}/contact`}>{t("button")}</Button>
          <Button href="https://cal.com/bapps/30min" variant="secondary">
            {t("schedule")}
          </Button>
        </div>
      </div>
    </section>
  );
}
