import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import App from "@/App";

vi.mock("@/pages/HomePage", () => ({ default: () => <h1>Contenido inicial</h1> }));
vi.mock("@/components/animations/SmoothScroll", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/animations/CustomCursor", () => ({ default: () => null }));
vi.mock("@/components/layout/CookieBanner", () => ({
  default: () => <div data-testid="cookie-banner" />,
}));

describe("App", () => {
  it("muestra el contenido inicial sin bloquear el scroll y conserva los elementos globales", () => {
    window.history.replaceState({}, "", "/es/");
    document.body.style.overflow = "";
    const { container } = render(<App />);

    expect(screen.getByRole("heading", { name: "Contenido inicial" })).toBeVisible();
    expect(document.body.style.overflow).toBe("");
    expect(container.querySelector(".z-\\[9999\\]")).toBeNull();
    expect(screen.getByTestId("cookie-banner")).toBeInTheDocument();
    expect(container.querySelector('a[href^="https://wa.me/"]')).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    const links = within(nav).getAllByRole("link");
    expect(links.slice(0, 3).map((link) => link.getAttribute("href"))).toEqual([
      "#proyectos", "#servicios", "#proceso",
    ]);
    expect(links[links.length - 1]).toHaveClass("text-background", "hover:bg-bapps-purple-light");
  });
});
