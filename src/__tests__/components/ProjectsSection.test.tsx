import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { projects } from "../fixtures/projects";
import ProjectsSection from "@/components/sections/ProjectsSection";

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));

vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
);

describe("ProjectsSection", () => {
  // El prerender congela el HTML cuando no queda ningún .animate-spin.
  it("shows a spinner and no project while Sanity loads", () => {
    const { container } = render(<ProjectsSection projects={null} locale="es" />);
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    expect(container.querySelector('a[href*="/projects/"]')).toBeNull();
  });

  it("links every featured project to its page, and the last card to all projects", () => {
    const featured = projects.filter((p) => p.featured);
    render(<ProjectsSection projects={featured} locale="es" />);

    for (const project of featured) {
      expect(screen.getByText(project.title).closest("a")).toHaveAttribute(
        "href",
        `/es/projects/${project.slug}`
      );
    }
    // "Ver todos" aparece en el encabezado y en la última tarjeta del carrusel
    for (const viewAll of screen.getAllByText("projects.viewAll")) {
      expect(viewAll.closest("a")).toHaveAttribute("href", "/es/projects");
    }
  });
});
