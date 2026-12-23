import { describe, it, expect } from "vitest";
import { testimonials, services, stats } from "@/lib/data";
import type {
  Testimonial,
  Service,
} from "@/lib/data/types";

describe("Data integrity", () => {
  describe("testimonials", () => {
    it("has at least one testimonial", () => {
      expect(testimonials.length).toBeGreaterThan(0);
    });

    it("every testimonial has required fields", () => {
      testimonials.forEach((t: Testimonial) => {
        expect(t.quote).toBeTruthy();
        expect(t.author).toBeTruthy();
        expect(t.role).toBeTruthy();
        expect(t.company).toBeTruthy();
      });
    });
  });

  describe("services", () => {
    it("has at least one service", () => {
      expect(services.length).toBeGreaterThan(0);
    });

    it("every service has key and icon", () => {
      services.forEach((s: Service) => {
        expect(s.key).toBeTruthy();
        expect(s.icon).toBeTruthy();
      });
    });

    it("keys are unique", () => {
      const keys = services.map((s) => s.key);
      expect(new Set(keys).size).toBe(keys.length);
    });
  });

  describe("stats", () => {
    it("has positive numeric values", () => {
      expect(stats.projects).toBeGreaterThan(0);
      expect(stats.clients).toBeGreaterThan(0);
      expect(stats.years).toBeGreaterThan(0);
    });
  });
});
