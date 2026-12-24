"use client";

import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";

const services = [
  { key: "webApps", slug: "aplicaciones-a-medida" },
  { key: "mobileApps", slug: "apps-moviles" },
  { key: "landingPages", slug: "landing-pages" },
  { key: "ecommerce", slug: "ecommerce" },
  { key: "uiux", slug: "diseno-web" },
  { key: "consulting", slug: "consultoria" },
] as const;

export default function ServicesSection() {
  const t = useTranslations("services");
  const locale = useLocale();

  return (
    <section id="servicios" className="border-t border-border py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">{t("title")}</h2>
        <p className="mt-4 max-w-xl text-lg text-foreground-muted">{t("subtitle")}</p>

        <ul className="mt-12 border-t border-border">
          {services.map(({ key, slug }) => (
            <li key={key} className="border-b border-border">
              <Link
                href={`/${locale}/servicios/${slug}/`}
                className="group grid gap-x-8 gap-y-2 py-7 transition-colors duration-200 hover:bg-background-secondary lg:grid-cols-12 lg:items-baseline lg:px-4"
              >
                <h3 className="text-2xl font-semibold transition-colors duration-200 group-hover:text-bapps-purple-light lg:col-span-4">
                  {t(`items.${key}.title`)}
                </h3>
                <div className="lg:col-span-7">
                  <p className="leading-relaxed text-foreground">{t(`items.${key}.description`)}</p>
                  <p className="mt-2 text-sm text-foreground-muted">{t(`items.${key}.detail`)}</p>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden text-right text-xl text-foreground-muted transition-colors duration-200 group-hover:text-bapps-purple-light lg:col-span-1 lg:block"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
