import type { Testimonial, Service } from "./types";

export const testimonials: Testimonial[] = [
  {
    quote:
      "BApps transformó nuestra idea en una plataforma increíble. El equipo fue profesional y entregó antes del deadline.",
    author: "Cliente 1",
    role: "CEO",
    company: "Empresa A",
  },
  {
    quote:
      "La calidad del código y el diseño superaron nuestras expectativas. Excelente comunicación durante todo el proyecto.",
    author: "Cliente 2",
    role: "CTO",
    company: "Empresa B",
  },
  {
    quote:
      "Trabajar con BApps fue una experiencia excepcional. Recomendamos su trabajo sin dudarlo.",
    author: "Cliente 3",
    role: "Founder",
    company: "Empresa C",
  },
];

export const services: Service[] = [
  { key: "webApps", icon: "globe" },
  { key: "mobileApps", icon: "smartphone" },
  { key: "landingPages", icon: "rocket" },
  { key: "ecommerce", icon: "shopping-cart" },
  { key: "uiux", icon: "palette" },
  { key: "consulting", icon: "lightbulb" },
];

export const stats = {
  projects: 10,
  clients: 8,
  years: 2,
};
