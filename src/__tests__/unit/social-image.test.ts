import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("index.html", "utf8");
const document = new DOMParser().parseFromString(html, "text/html");
const content = (selector: string) => document.querySelector(selector)?.getAttribute("content");

describe("metadata social", () => {
  it("usa un JPG existente, liviano y con las dimensiones declaradas", () => {
    const url = content('meta[property="og:image"]');
    expect(url).toBe("https://bapps.com.ar/images/logo-bapps-social.jpg");
    expect(content('meta[name="twitter:image"]')).toBe(url);
    const image = readFileSync(`public${new URL(url!).pathname}`);
    // WhatsApp puede no mostrar la vista previa si la imagen es pesada.
    expect(image.length).toBeLessThan(300_000);
    expect(image.readUInt16BE(0)).toBe(0xffd8);
    // Se saltean los segmentos hasta el SOF (C0 o C2), que trae alto y ancho.
    let sof = 2;
    while (![0xc0, 0xc2].includes(image[sof + 1])) sof += 2 + image.readUInt16BE(sof + 2);
    expect(image.readUInt16BE(sof + 7)).toBe(Number(content('meta[property="og:image:width"]')));
    expect(image.readUInt16BE(sof + 5)).toBe(Number(content('meta[property="og:image:height"]')));
  });

  it("conserva el consentimiento predeterminado en el head", () => {
    expect(document.head.querySelector('script[src="/consent-default.js"]')).not.toBeNull();
  });
});
