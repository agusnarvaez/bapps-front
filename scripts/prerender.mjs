#!/usr/bin/env node
/**
 * Prerenders all routes from public/sitemap.xml, plus the blog posts and
 * projects published in Sanity, into dist/.
 * Runs AFTER pnpm build. Each route gets its own dist/{route}/index.html
 * so nginx serves it as a static file — visible to all crawlers.
 *
 * Usage:  node scripts/prerender.mjs
 *         (called automatically by pnpm build:prerender)
 */

import puppeteer from "puppeteer";
import { createClient } from "@sanity/client";
import { loadEnv } from "vite";
import { spawn, execSync } from "child_process";
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { hasValidSlug, syncBlogPosts } from "./blog-sitemap.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DIST = resolve(ROOT, "dist");
const PORT = 4174;
const SITE = "https://bapps.com.ar";
const BASE = `http://localhost:${PORT}`;

if (!existsSync(DIST)) {
  console.error("dist/ not found — run pnpm build first.");
  process.exit(1);
}

let sitemap = readFileSync(resolve(ROOT, "public/sitemap.xml"), "utf-8");
const routes = new Set();

// ponytail: project detail pages are Sanity-driven and never in the
// hand-maintained sitemap, so they were never prerendered — Google only
// ever saw the empty SPA shell for them (Soft 404 / "crawled, not
// indexed" for all 8). Pull the slugs straight from Sanity instead.
const env = loadEnv("production", ROOT, "");
const projectId = env.NEXT_PUBLIC_SANITY_PROJECT_ID;
if (projectId) {
  const sanity = createClient({
    projectId,
    dataset: env.NEXT_PUBLIC_SANITY_DATASET || "production",
    apiVersion: env.NEXT_PUBLIC_SANITY_API_VERSION || "2024-01-01",
    useCdn: false,
    // Los borradores ya tienen publishedAt: lo que los deja afuera es esto.
    perspective: "published",
  });
  const posts = (await sanity.fetch(
    `*[_type == "blogPost" && defined(publishedAt)]{ "slug": slug.current, _updatedAt }`
  )).filter(hasValidSlug);
  // Cero notas es un error de Sanity o de config: no borrar el blog entero.
  if (posts.length === 0) throw new Error("Sanity returned no published blog posts");
  sitemap = syncBlogPosts(sitemap, posts);
  console.log(`  + ${posts.length} blog post(s) from Sanity (prerender + sitemap)`);

  const projects = (await sanity.fetch(
    `*[_type == "project" && defined(publishedAt)]{ "slug": slug.current, _updatedAt }`
  )).filter(hasValidSlug);
  const entries = [];
  for (const { slug, _updatedAt } of projects) {
    routes.add(`/es/projects/${slug}`);
    // /en/projects/ enlaza acá: sin archivo prerenderizado nginx da 404.
    routes.add(`/en/projects/${slug}`);
    // Sin barra final: es la canónica que emite la página de proyecto.
    entries.push(
      `  <url>\n    <loc>${SITE}/es/projects/${slug}</loc>\n` +
        `    <lastmod>${_updatedAt.slice(0, 10)}</lastmod>\n` +
        `    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`
    );
  }
  // ponytail: las fichas también van al sitemap publicado (dist/), no al de
  // public/: así entran solas al cargar un proyecto en Sanity, sin tocar el repo.
  writeFileSync(
    resolve(DIST, "sitemap.xml"),
    sitemap.replace("</urlset>", `${entries.join("\n")}\n</urlset>`)
  );
  console.log(`  + ${projects.length} project page(s) from Sanity (prerender + sitemap)`);
} else {
  console.warn("  ! NEXT_PUBLIC_SANITY_PROJECT_ID not set — skipping Sanity blog posts and project pages");
}

// Unique pathnames from the sitemap (static pages + blog)
for (const [, path] of sitemap.matchAll(/<loc>https?:\/\/bapps\.com\.ar(\/[^<]+)<\/loc>/g)) {
  routes.add(path);
}

console.log(`Prerendering ${routes.size} routes...\n`);

function startServer() {
  // Single string avoids Node.js deprecation warning about args + shell:true
  const proc = spawn(
    `pnpm preview --port ${PORT} --strictPort`,
    [],
    // detached on POSIX: own process group, so killServer can take down
    // sh → pnpm → vite together (see below).
    { cwd: ROOT, shell: true, stdio: "pipe", detached: process.platform !== "win32" }
  );

  return new Promise((ok, fail) => {
    const timer = setTimeout(
      () => fail(new Error("Preview server startup timed out")),
      30_000
    );
    const check = (buf) => {
      if (buf.toString().includes(String(PORT))) {
        clearTimeout(timer);
        setTimeout(() => ok(proc), 1200); // larger buffer for 3D assets
      }
    };
    proc.stdout.on("data", check);
    proc.stderr.on("data", check);
    proc.on("error", fail);
  });
}

function killServer(proc) {
  if (process.platform === "win32") {
    try {
      execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: "ignore" });
    } catch {}
  } else {
    // Negative pid = whole process group. proc.kill() only hit the sh
    // wrapper: vite kept the pipes open and node never exited (CI hung
    // until the 20-min job timeout).
    try {
      process.kill(-proc.pid, "SIGTERM");
    } catch {}
  }
}

async function prerender() {
  const server = await startServer();
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  let ok = 0;
  let fail = 0;

  try {
    for (const route of routes) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 900 });

      try {
        // 'load' is more reliable than 'networkidle2' for pages with
        // Three.js / WebGL animation loops that keep connections "active"
        await page.goto(`${BASE}${route}`, {
          waitUntil: "load",
          timeout: 60_000,
        });

        // Wait for React root to have content
        await page.waitForSelector("#root > *", { timeout: 10_000 }).catch(() => {});

        // Wait for blog post spinners to disappear (Sanity fetch)
        await page
          .waitForFunction(() => !document.querySelector(".animate-spin"), {
            timeout: 15_000,
            polling: 300,
          })
          .catch(() => {});

        // Per-route fixes: canonical, og:url, lang attribute
        await page.evaluate(
          (site, r) => {
            const qs = (s) => document.querySelector(s);
            document.documentElement.lang = r.startsWith("/en/") ? "en" : "es";
            const canonical = qs('link[rel="canonical"]');
            if (canonical) canonical.setAttribute("href", `${site}${r}`);
            const ogUrl = qs('meta[property="og:url"]');
            if (ogUrl) ogUrl.setAttribute("content", `${site}${r}`);
          },
          SITE,
          route
        );

        const html = await page.content();
        const parts = route.split("/").filter(Boolean);
        const file = resolve(DIST, ...parts, "index.html");
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, html, "utf-8");

        console.log(`  OK  ${route}`);
        ok++;
      } catch (err) {
        console.error(`  FAIL  ${route} — ${err.message}`);
        fail++;
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    killServer(server);
  }

  console.log(`\n${ok} rendered, ${fail} failed.`);
  console.log("CI (deploy-vps) publishes dist/ to the VPS.\n");
}

prerender().catch((err) => {
  console.error(err);
  process.exit(1);
});
