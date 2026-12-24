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

  it("links every project to its page and shows all projects at the end", () => {
    const featured = projects.filter((p) => p.featured);
    render(<ProjectsSection projects={featured} locale="es" />);

    for (const project of featured) {
      expect(screen.getByText(project.title).closest("a")).toHaveAttribute(
        "href",
        `/es/projects/${project.slug}`
      );
    }
    expect(screen.getByText("projects.viewAll").closest("a")).toHaveAttribute("href", "/es/projects");
  });

  it("tells the problem of a case and only links to a site when it is online", () => {
    const [online, offline] = projects;
    render(
      <ProjectsSection
        projects={[
          { ...online, url: "https://www.ejemplo.com/tienda", caseStudy: { problem: "Todo en un Excel" } },
          { ...offline, url: undefined },
        ]}
        locale="es"
      />
    );

    expect(screen.getByText("Todo en un Excel")).toBeInTheDocument();
    const live = screen.getAllByRole("link").filter((a) => a.getAttribute("target") === "_blank");
    expect(live).toHaveLength(1);
    expect(live[0]).toHaveTextContent("ejemplo.com");
    expect(live[0]).toHaveAttribute("href", "https://www.ejemplo.com/tienda");
  });
});
