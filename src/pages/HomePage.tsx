import { useEffect, useState } from "react";
import HeroSection from "@/components/sections/HeroSection";
import ServicesSection from "@/components/sections/ServicesSection";
import ProcessSection from "@/components/sections/ProcessSection";
import WhyUsSection from "@/components/sections/WhyUsSection";
import ProjectsSection from "@/components/sections/ProjectsSection";
/* import TestimonialsSection from "@/components/sections/TestimonialsSection"; */
import CTASection from "@/components/sections/CTASection";
import { useTranslations } from "next-intl";
import { updateDocumentMetadata } from "@/lib/seo/metadata";
import { scrollToSection } from "@/lib/navClick";
import { getHomeProjects } from "@/lib/sanity/queries";
import type { Locale } from "@/lib/i18n/config";
import type { Project } from "@/lib/data/types";

export default function HomePage({ locale }: { locale: Locale }) {
  const t = useTranslations("metadata");
  const [projects, setProjects] = useState<Project[] | null>(null);

  useEffect(() => {
    updateDocumentMetadata({
      title: t("title"),
      description: t("description"),
    });
  }, [t]);

  useEffect(() => {
    const target = sessionStorage.getItem("scrollTarget");
    if (!target) return;
    sessionStorage.removeItem("scrollTarget");
    scrollToSection(target);
  }, []);

  useEffect(() => {
    let active = true;

    void getHomeProjects(locale).then((fetchedProjects) => {
      if (active) {
        setProjects(fetchedProjects);
      }
    });

    return () => {
      active = false;
    };
  }, [locale]);

  return (
    <>
      <HeroSection />
      <ProjectsSection projects={projects} locale={locale} />
      <ServicesSection />
      <ProcessSection />
      <WhyUsSection />
      {/* <TestimonialsSection /> */}
      <CTASection />
    </>
  );
}
