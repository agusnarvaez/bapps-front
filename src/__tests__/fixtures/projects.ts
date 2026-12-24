import type { Project } from "@/lib/data/types";

/** Proyectos inventados: sólo para tests. Nunca importarlos desde el sitio. */
export const projects: Project[] = [
  {
    slug: "proyecto-ejemplo-1",
    title: "App de Gestión",
    description:
      "Sistema completo de gestión empresarial con dashboard en tiempo real, reportes y automatizaciones.",
    shortDescription: "Sistema de gestión empresarial con dashboard en tiempo real.",
    image: "/images/projects/project-1.jpg",
    technologies: ["React", "Node.js", "PostgreSQL", "AWS"],
    category: "webapp",
    featured: true,
  },
  {
    slug: "proyecto-ejemplo-2",
    title: "E-Commerce Premium",
    description:
      "Tienda online con pasarela de pagos integrada, gestión de inventario y panel de administración.",
    shortDescription: "Tienda online con pasarela de pagos y admin panel.",
    image: "/images/projects/project-2.jpg",
    technologies: ["Next.js", "Stripe", "Sanity", "Vercel"],
    category: "ecommerce",
    featured: true,
  },
  {
    slug: "proyecto-ejemplo-3",
    title: "App Móvil Fitness",
    description:
      "Aplicación iOS y Android para seguimiento de rutinas, nutrición y progreso personal.",
    shortDescription: "App móvil para fitness y nutrición.",
    image: "/images/projects/project-3.jpg",
    technologies: ["React Native", "Firebase", "Node.js"],
    category: "mobile",
    featured: true,
  },
  {
    slug: "proyecto-ejemplo-4",
    title: "Landing SaaS",
    description:
      "Landing page de alto impacto para producto SaaS con animaciones y formulario de conversión.",
    shortDescription: "Landing page de alto impacto para SaaS.",
    image: "/images/projects/project-4.jpg",
    technologies: ["Next.js", "Framer Motion", "Tailwind"],
    category: "landing",
    featured: true,
  },
  {
    slug: "proyecto-ejemplo-5",
    title: "Portal Inmobiliario",
    description:
      "Plataforma de búsqueda y publicación de propiedades con mapas interactivos y filtros avanzados.",
    shortDescription: "Portal inmobiliario con mapas y filtros avanzados.",
    image: "/images/projects/project-5.jpg",
    technologies: ["React", "Express", "MongoDB", "Mapbox"],
    category: "webapp",
    featured: false,
  },
];
