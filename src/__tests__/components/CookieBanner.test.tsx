import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "./mocks";

type W = Window & { dataLayer?: unknown[] };

async function loadBanner(gtmId: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_GTM_ID", gtmId);
  return (await import("@/components/layout/CookieBanner")).default;
}

const gtmScript = () => document.getElementById("gtm-script");

describe("CookieBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    (window as W).dataLayer = [];
    gtmScript()?.remove();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sin GTM_ID no muestra el banner ni carga GTM", async () => {
    const CookieBanner = await loadBanner("");
    render(<CookieBanner />);
    expect(screen.queryByText("cookies.accept")).toBeNull();
    expect(gtmScript()).toBeNull();
  });

  it("rechazar no carga GTM y recuerda la elección", async () => {
    const CookieBanner = await loadBanner("GTM-TEST");
    render(<CookieBanner />);
    fireEvent.click(screen.getByText("cookies.reject"));
    expect(gtmScript()).toBeNull();
    expect(localStorage.getItem("bapps-consent")).toBe("denied");
    expect(screen.queryByText("cookies.accept")).toBeNull();
  });

  it("aceptar actualiza el consentimiento y recién ahí carga GTM", async () => {
    const CookieBanner = await loadBanner("GTM-TEST");
    render(<CookieBanner />);
    expect(gtmScript()).toBeNull();
    fireEvent.click(screen.getByText("cookies.accept"));
    expect(gtmScript()?.getAttribute("src")).toContain("id=GTM-TEST");
    const update = (window as W).dataLayer!.find(
      (e) => (e as IArguments)[0] === "consent" && (e as IArguments)[1] === "update"
    ) as IArguments;
    expect(update[2]).toMatchObject({ analytics_storage: "granted", ad_storage: "granted" });
  });

  it("mide los clics a WhatsApp y a mail", async () => {
    const CookieBanner = await loadBanner("");
    render(
      <>
        <CookieBanner />
        <a href="https://wa.me/5491100000000">wa</a>
        <a href="mailto:hola@example.com">mail</a>
      </>
    );
    fireEvent.click(screen.getByText("wa"));
    fireEvent.click(screen.getByText("mail"));
    const events = (window as W).dataLayer!.map((e) => (e as { event?: string }).event);
    expect(events).toEqual(expect.arrayContaining(["contact_whatsapp", "contact_email"]));
  });
});
