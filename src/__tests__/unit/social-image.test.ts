import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("index.html", "utf8");
const document = new DOMParser().parseFromString(html, "text/html");
const content = (selector: string) => document.querySelector(selector)?.getAttribute("content");

describe("metadata social", () => {
  it("usa una imagen PNG existente con las dimensiones declaradas", () => {
    const url = content('meta[property="og:image"]');
    expect(url).toBe("https://bapps.com.ar/images/logo-bapps-canva.png");
    expect(content('meta[name="twitter:image"]')).toBe(url);
    const image = readFileSync(`public${new URL(url!).pathname}`);
    expect(image.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(image.readUInt32BE(16)).toBe(Number(content('meta[property="og:image:width"]')));
    expect(image.readUInt32BE(20)).toBe(Number(content('meta[property="og:image:height"]')));
  });

  it("conserva el consentimiento predeterminado en el head", () => {
    expect(document.head.querySelector('script[src="/consent-default.js"]')).not.toBeNull();
  });
});
