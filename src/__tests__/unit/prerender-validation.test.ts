import { spawnSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import { validatePage } from "../../../scripts/prerender-validation.mjs";

function pageFor(html: string) {
  document.documentElement.innerHTML = html;
  return {
    waitForSelector: vi.fn(async (selector: string) => {
      if (!document.querySelector(selector)) throw new Error("root timeout");
    }),
    waitForFunction: vi.fn(async (check: () => boolean) => {
      if (!check()) throw new Error("spinner timeout");
    }),
    evaluate: vi.fn(async (check: () => string | null) => check()),
  };
}

const valid = '<head><title>Test</title><meta name="description" content="Descripción"></head><body><div id="root"><main>Contenido</main></div></body>';
const response = { ok: () => true, status: () => 200 };

describe("validatePage", () => {
  it("acepta contenido y metadata completos", async () => {
    await expect(validatePage(pageFor(valid), response)).resolves.toBeUndefined();
  });

  it.each([
    [valid.replace('<main>Contenido</main>', ''), "root timeout"],
    [valid.replace('Contenido', '<span class="animate-spin"></span>'), "spinner timeout"],
    [valid.replace('<main>', '<main data-not-found>'), "Página no encontrada"],
    [valid.replace('Test</title>', ' </title>'), "Falta title"],
    [valid.replace('content="Descripción"', 'content=" "'), "Falta description"],
  ])("rechaza páginas incompletas", async (html, error) => {
    await expect(validatePage(pageFor(html), response)).rejects.toThrow(error);
  });

  it("rechaza errores HTTP", async () => {
    await expect(validatePage(pageFor(valid), { ok: () => false, status: () => 404 })).rejects.toThrow("HTTP 404");
  });
});

it("termina con código no cero cuando falló alguna ruta", () => {
  for (const [failures, status] of [[0, 0], [1, 1]]) {
    const result = spawnSync(process.execPath, [
      "--input-type=module", "-e",
      `import { assertPrerenderSucceeded } from './scripts/prerender-validation.mjs'; assertPrerenderSucceeded(${failures})`,
    ]);
    expect(result.status).toBe(status);
  }
});
