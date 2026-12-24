"use client";

import { useTranslations } from "next-intl";

const commitments = ["price", "response", "owner"] as const;

export default function WhyUsSection() {
  const t = useTranslations("whyUs");

  return (
    <section id="por-que-nosotros" className="border-t border-border py-20 lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-12 px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">{t("title")}</h2>
          <p className="mt-4 max-w-md text-lg text-foreground-muted">{t("subtitle")}</p>
        </div>
        <div className="space-y-12 lg:col-span-7">
          {commitments.map((key) => (
            <div key={key}>
              <h3 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl">
                {t(`items.${key}.title`)}
              </h3>
              <p className="mt-3 max-w-xl text-lg leading-relaxed text-foreground-muted">
                {t(`items.${key}.description`)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
