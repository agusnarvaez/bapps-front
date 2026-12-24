"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Project } from "@/lib/data/types";
import ProjectImage from "@/components/ui/ProjectImage";

type Locale = "es" | "en";

/** El subrayado lima marca lo que está online: sólo va en el link al sitio real de un proyecto. */
function LiveLink({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-baseline gap-1.5 border-b-2 border-bapps-yellow pb-0.5 font-medium text-foreground transition-colors duration-200 hover:text-bapps-yellow"
    >
      {url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "")}
      <span aria-hidden="true">↗</span>
    </a>
  );
}

function CaseStudy({ project, locale, lead }: { project: Project; locale: Locale; lead: boolean }) {
  const t = useTranslations("projects");
  const href = `/${locale}/projects/${project.slug}`;

  return (
    <article className={lead ? "grid items-center gap-8 lg:col-span-2 lg:grid-cols-12 lg:gap-12" : ""}>
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={`relative block aspect-[16/10] overflow-hidden rounded-xl border border-border bg-background-secondary transition-colors duration-200 hover:border-border-hover ${lead ? "lg:col-span-7" : ""}`}
      >
        <ProjectImage
          src={project.image}
          alt=""
          fill
          className="object-cover object-top"
          sizes={lead ? "(min-width: 1024px) 720px, 100vw" : "(min-width: 1024px) 600px, 100vw"}
        />
      </Link>

      <div className={lead ? "lg:col-span-5" : "mt-6"}>
        <h3 className={`font-[family-name:var(--font-display)] ${lead ? "text-3xl" : "text-2xl"}`}>
          <Link href={href} className="transition-colors duration-200 hover:text-bapps-purple-light">
            {project.title}
          </Link>
        </h3>
        <dl className="mt-4 space-y-4 leading-relaxed">
          <div>
            <dt className="text-sm text-foreground-muted">{t("before")}</dt>
            <dd className="mt-1 text-foreground">{project.caseStudy?.problem}</dd>
          </div>
          <div>
            <dt className="text-sm text-foreground-muted">{t("made")}</dt>
            <dd className="mt-1 text-foreground-muted">{project.shortDescription}</dd>
          </div>
        </dl>
        {project.url && (
          <p className="mt-6">
            <LiveLink url={project.url} />
          </p>
        )}
      </div>
    </article>
  );
}

export default function ProjectsSection({
  projects,
  locale,
}: {
  /** null mientras responde Sanity */
  projects: Project[] | null;
  locale: Locale;
}) {
  const t = useTranslations("projects");
  const cases = projects?.filter((project) => project.caseStudy?.problem) ?? [];
  const others = projects?.filter((project) => !project.caseStudy?.problem) ?? [];

  return (
    <section id="proyectos" className="border-t border-border bg-background py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">{t("title")}</h2>
        <p className="mt-4 max-w-xl text-lg text-foreground-muted">{t("subtitle")}</p>

        {/* El prerender espera a que no haya .animate-spin: así el HTML sale con los proyectos reales. */}
        {!projects && (
          <div className="flex h-96 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-bapps-purple border-t-transparent" />
          </div>
        )}

        {cases.length > 0 && (
          <div className="mt-12 grid gap-x-8 gap-y-16 lg:grid-cols-2">
            {cases.map((project, i) => (
              <CaseStudy key={project.slug} project={project} locale={locale} lead={i === 0} />
            ))}
          </div>
        )}

        {others.length > 0 && (
          <ul className="mt-16 border-t border-border">
            {others.map((project) => (
              <li
                key={project.slug}
                className="grid gap-x-8 gap-y-2 border-b border-border py-6 lg:grid-cols-12 lg:items-baseline"
              >
                <h3 className="text-xl font-semibold lg:col-span-3">
                  <Link
                    href={`/${locale}/projects/${project.slug}`}
                    className="transition-colors duration-200 hover:text-bapps-purple-light"
                  >
                    {project.title}
                  </Link>
                </h3>
                <p className="leading-relaxed text-foreground-muted lg:col-span-6">
                  {project.shortDescription}
                </p>
                <p className="mt-2 lg:col-span-3 lg:mt-0 lg:text-right">
                  {project.url && <LiveLink url={project.url} />}
                </p>
              </li>
            ))}
          </ul>
        )}

        <Link
          href={`/${locale}/projects`}
          className="mt-10 inline-flex min-h-11 items-center gap-2 font-semibold text-bapps-purple-light transition-colors duration-200 hover:text-foreground"
        >
          {t("viewAll")}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
