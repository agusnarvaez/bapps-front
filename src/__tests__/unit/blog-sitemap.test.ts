import { describe, expect, it, vi } from "vitest";
import { hasValidSlug, syncBlogPosts } from "../../../scripts/blog-sitemap.mjs";

const url = (path: string) =>
  `  <!-- ${path} -->\n  <url>\n    <loc>https://bapps.com.ar${path}</loc>\n  </url>\n`;
const locs = (xml: string) =>
  [...xml.matchAll(/<loc>https:\/\/bapps\.com\.ar([^<]+)<\/loc>/g)].map((m) => m[1]);

describe("hasValidSlug", () => {
  it("acepta sólo minúsculas, números y guiones", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(hasValidSlug({ slug: "control-de-caja-2026" })).toBe(true);
    for (const slug of ["../../etc", "a/b", "..", "a</loc>", "con espacio", "", null, undefined]) {
      expect(hasValidSlug({ slug })).toBe(false);
    }
  });
});

describe("syncBlogPosts", () => {
  it("suma las publicadas que faltan, sin duplicar, y saca los borradores", () => {
    const sitemap = `<urlset>\n${url("/es/blog/")}${url("/es/blog/vieja/")}${url("/es/blog/borrador/")}${url("/es/contacto/")}</urlset>`;
    const result = syncBlogPosts(sitemap, [
      { slug: "vieja", _updatedAt: "2026-01-01T00:00:00Z" },
      { slug: "nueva", _updatedAt: "2026-12-14T10:00:00Z" },
    ]);

    expect(locs(result)).toEqual([
      "/es/blog/",
      "/es/blog/vieja/",
      "/es/contacto/",
      "/es/blog/nueva/",
    ]);
    expect(result).toContain("<lastmod>2026-12-14</lastmod>");
    expect(result).not.toContain("borrador");
  });
});
