import { describe, it, expect } from "vitest";
import type { Project } from "@/lib/data/types";
import { pickHomeProjects } from "@/lib/sanity/queries";

const project = (slug: string, extra: Partial<Project> = {}) =>
  ({ slug, title: slug, featured: false, ...extra }) as Project;

describe("pickHomeProjects", () => {
  it("pone primero los que cuentan el problema y ya están online, después los destacados, sin repetir", () => {
    const caseStudy = { problem: "Un Excel" };
    const picked = pickHomeProjects([
      project("destacado", { featured: true }),
      project("caso-privado", { caseStudy }),
      project("comun"),
      project("caso-online", { caseStudy, url: "https://ejemplo.com", featured: true }),
    ]);
    expect(picked.map((p) => p.slug)).toEqual(["caso-online", "caso-privado", "destacado"]);
  });
});
