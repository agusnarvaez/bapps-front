const SITE = "https://bapps.com.ar";

/**
 * El slug termina en una ruta de archivo y en el XML del sitemap: con otra
 * forma (`../`, `<`, espacios) se saltea y se avisa en el log.
 *
 * @param {{ slug?: string | null }} doc
 */
export function hasValidSlug({ slug }) {
  const valid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? "");
  if (!valid) console.warn(`  ! invalid slug, skipping: ${JSON.stringify(slug)}`);
  return valid;
}

/**
 * Deja en el sitemap exactamente las notas publicadas en Sanity: suma las que
 * faltan y saca las que no están publicadas (la tarea semanal agrega la URL
 * cuando la nota todavía es borrador, y sin esto saldría una página 404).
 *
 * @param {string} sitemap
 * @param {{ slug: string, _updatedAt: string }[]} posts notas publicadas, con slug válido
 */
export function syncBlogPosts(sitemap, posts) {
  const pending = new Map(posts.map((p) => [p.slug, p]));
  const published = new Set(pending.keys());

  const synced = sitemap.replace(
    /(?:[ \t]*<!--(?:(?!-->)[\s\S])*-->\s*)?[ \t]*<url>[\s\S]*?<\/url>\r?\n?/g,
    (block) => {
      const slug = block.match(/<loc>[^<]*\/es\/blog\/([^/<]+)\/?<\/loc>/)?.[1];
      if (!slug) return block;
      pending.delete(slug);
      return published.has(slug) ? block : "";
    }
  );

  const entries = [...pending.values()].map(({ slug, _updatedAt }) => {
    const url = `${SITE}/es/blog/${slug}/`;
    return (
      `  <url>\n    <loc>${url}</loc>\n` +
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${url}" />\n` +
      `    <xhtml:link rel="alternate" hreflang="es" href="${url}" />\n` +
      `    <lastmod>${_updatedAt.slice(0, 10)}</lastmod>\n` +
      `    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`
    );
  });
  return synced.replace("</urlset>", () => `${entries.join("")}</urlset>`);
}
