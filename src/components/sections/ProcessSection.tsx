"use client";

import { useTranslations } from "next-intl";

const steps = ["discovery", "design", "development", "launch"] as const;

export default function ProcessSection() {
  const t = useTranslations("process");

  return (
    <section id="proceso" className="border-t border-border bg-background-secondary py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">{t("title")}</h2>
        <p className="mt-4 max-w-xl text-lg text-foreground-muted">{t("subtitle")}</p>

        {/* Línea de tiempo: vertical en el celu, horizontal en compu. El último tramo va en lima porque ya está online. */}
        <ol className="mt-12 grid lg:grid-cols-4">
          {steps.map((key) => {
            const live = key === "launch";
            return (
              <li
                key={key}
                className={`relative border-l-2 pb-10 pl-6 last:pb-0 lg:border-l-0 lg:border-t-2 lg:pb-0 lg:pl-0 lg:pr-8 lg:pt-8 ${live ? "border-bapps-yellow" : "border-foreground-subtle"}`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[7px] top-1 h-3 w-3 rounded-full lg:-top-[7px] lg:left-0 ${live ? "bg-bapps-yellow" : "bg-foreground-muted"}`}
                />
                <p className={`font-semibold ${live ? "text-bapps-yellow" : "text-foreground-muted"}`}>
                  {t(`steps.${key}.timeframe`)}
                </p>
                <h3 className="mt-2 text-xl font-semibold">{t(`steps.${key}.title`)}</h3>
                <p className="mt-2 leading-relaxed text-foreground-muted">
                  {t(`steps.${key}.description`)}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
