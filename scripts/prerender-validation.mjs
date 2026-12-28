export async function validatePage(page, response) {
  if (!response || !response.ok()) throw new Error(`HTTP ${response?.status() ?? "sin respuesta"}`);
  await page.waitForSelector("#root > *", { timeout: 10_000 });
  await page.waitForFunction(() => !document.querySelector(".animate-spin"), {
    timeout: 15_000,
    polling: 300,
  });
  const error = await page.evaluate(() => {
    if (document.querySelector("#root [data-not-found]")) return "Página no encontrada";
    if (!document.title.trim()) return "Falta title";
    if (!document.querySelector('meta[name="description"]')?.getAttribute("content")?.trim()) {
      return "Falta description";
    }
    return null;
  });
  if (error) throw new Error(error);
}

export function assertPrerenderSucceeded(failures) {
  if (failures > 0) throw new Error(`Prerender failed for ${failures} route(s)`);
}
