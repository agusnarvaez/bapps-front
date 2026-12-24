/**
 * Sanity query functions for projects.
 * Used at build time for static export and metadata generation.
 */

import { sanityClient, isSanityConfigured } from "./client";
import {
  mapSanityProjectToProject,
  mapSanityProjectsToProjects,
  sortProjectsByOrder,
} from "./mappers";
import {
  PROJECTS_QUERY,
  PROJECT_BY_SLUG_QUERY,
  PROJECT_SLUGS_QUERY,
} from "./projectQueries";
import type { SanityProjectDocument, Project } from "@/lib/data/types";

/**
 * Fetch all published projects from Sanity.
 * Empty when Sanity is not configured or does not answer: never made-up projects.
 */
export async function getProjects(locale: "es" | "en"): Promise<Project[]> {
  if (!isSanityConfigured()) {
    console.warn("[Sanity] Not configured. No projects to show.");
    return [];
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docs: SanityProjectDocument[] = await (sanityClient as any).fetch(
      PROJECTS_QUERY
    );
    const projects = mapSanityProjectsToProjects(docs, locale);
    return sortProjectsByOrder(projects);
  } catch (err) {
    console.error("[Sanity] Failed to fetch projects:", err);
    return [];
  }
}

/**
 * Projects for the homepage: first the ones that tell which problem they solved
 * (those already online on top), then the ones marked as featured in Sanity.
 */
export function pickHomeProjects(all: Project[]): Project[] {
  const cases = all
    .filter((p) => p.caseStudy?.problem)
    .sort((a, b) => Number(!!b.url) - Number(!!a.url))
    .slice(0, 3);
  return [...cases, ...all.filter((p) => p.featured && !cases.includes(p)).slice(0, 6)];
}

export async function getHomeProjects(locale: "es" | "en"): Promise<Project[]> {
  return pickHomeProjects(await getProjects(locale));
}

/**
 * Fetch a single project by slug.
 * Returns null if not found.
 */
export async function getProjectBySlug(
  slug: string,
  locale: "es" | "en"
): Promise<Project | null> {
  if (!isSanityConfigured()) {
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const doc: SanityProjectDocument | null = await (sanityClient as any).fetch(
      PROJECT_BY_SLUG_QUERY,
      { slug }
    );
    return doc ? mapSanityProjectToProject(doc, locale) : null;
  } catch (err) {
    console.error("[Sanity] Failed to fetch project by slug:", err);
    return null;
  }
}

/**
 * Get all project slugs from Sanity for static export.
 */
export async function getProjectSlugs(): Promise<string[]> {
  if (!isSanityConfigured()) {
    return [];
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docs: SanityProjectDocument[] = await (sanityClient as any).fetch(PROJECT_SLUGS_QUERY);
    return docs
      .map((d) => d.slug?.current)
      .filter((slug): slug is string => !!slug);
  } catch (err) {
    console.error("[Sanity] Failed to fetch project slugs:", err);
    return [];
  }
}

/**
 * Get the next project in the sequence for navigation.
 * Ordered by editorial order field, then creation date.
 */
export async function getNextProject(
  currentSlug: string,
  locale: "es" | "en"
): Promise<Project | null> {
  const allProjects = await getProjects(locale);
  const currentIndex = allProjects.findIndex((p) => p.slug === currentSlug);
  if (currentIndex === -1) return null;
  // Wrap around to first project if at the end
  const nextIndex = (currentIndex + 1) % allProjects.length;
  return allProjects[nextIndex] || null;
}
