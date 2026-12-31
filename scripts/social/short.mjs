/**
 * Short vertical narrado: filmaciones reales, pantallas de una app en un celular y la voz de Agustín (ElevenLabs).
 * Formato del guion en GUION.md.
 *
 * La voz es lo único que cuesta créditos: se genera sólo con `--voz` y queda guardada, así que
 * corregir clips, avisos o pantallas es gratis. Sin voz sale nada más que muestra.jpg, con tiempos aproximados.
 */

import puppeteer from "puppeteer";
import { createHash } from "crypto";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { loadEnv } from "vite";
import { downloadClip } from "./clips.mjs";
import { alinear, armarEscenas, estimar, narracion, prepararFrases } from "./short-guion.mjs";
import { CSS, pantallaHtml } from "./short-pantallas.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(AQUI, "../..");
const VOZ = "3uC00baC8EQOR8w5uJqC"; // "Agustin bapps" en ElevenLabs
const MODELO = "eleven_v4";
const FRECUENCIA = 24000;
const MAX_NARRACIONES = 2;
const FUENTE = `<style>@font-face{font-family:Commissioner;font-weight:500 800;src:url(data:font/woff2;base64,${readFileSync(resolve(AQUI, "commissioner.woff2")).toString("base64")})}</style>`;

async function narrar(texto, dir, generar) {
  const archivo = `voz-${createHash("sha1").update(VOZ + MODELO + texto).digest("hex").slice(0, 12)}.json`;
  if (!existsSync(resolve(dir, archivo))) {
    if (!generar) return null;
    if (readdirSync(dir).filter((f) => /^voz-.*\.json$/.test(f)).length >= MAX_NARRACIONES) {
      throw new Error(`Este short ya se narró ${MAX_NARRACIONES} veces. Para no gastar más créditos, dejá el texto de alguna de las dos.`);
    }
    const key = loadEnv("production", ROOT, "").ELEVENLABS_API_KEY;
    if (!key) throw new Error("Falta ELEVENLABS_API_KEY en .env.local.");
    const respuesta = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOZ}/with-timestamps?output_format=pcm_${FRECUENCIA}`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text: texto, model_id: MODELO, voice_settings: { stability: 0.5 } }),
    });
    if (!respuesta.ok) throw new Error(`ElevenLabs respondió ${respuesta.status}: ${(await respuesta.text()).slice(0, 300)}`);
    writeFileSync(resolve(dir, archivo), await respuesta.text());
    console.log(`Voz generada: ${respuesta.headers.get("character-cost")} créditos de ElevenLabs.`);
  }
  return JSON.parse(readFileSync(resolve(dir, archivo), "utf-8"));
}

/** Captura cada pantalla y ubica el dedo: sobre la opción que queda elegida o sobre el botón de la anterior. */
async function capturar(chrome, lista, foto) {
  const page = await chrome.newPage();
  await page.setViewport({ width: 320, height: 692, deviceScaleFactor: 2.4 });
  const capturas = [];
  for (const [i, pantalla] of lista.entries()) {
    await page.setContent(`<!doctype html><meta charset="utf-8">${FUENTE}<style>${CSS}</style>${pantallaHtml(pantalla, foto)}`, { waitUntil: "load" });
    const medidas = await page.evaluate(async () => {
      await document.fonts.ready;
      const centro = (selector) => {
        const r = document.querySelector(selector)?.getBoundingClientRect();
        return r && [(r.x + r.width / 2) / 320, (r.y + r.height / 2) / 692];
      };
      const limite = document.querySelector(".btn")?.getBoundingClientRect().top ?? 680;
      const hijos = [...document.querySelectorAll("main *")].map((e) => e.getBoundingClientRect());
      return { boton: centro("[data-boton]"), elegida: centro("[data-elegida]"), entra: hijos.every((r) => r.bottom <= limite && r.right <= 320.5) };
    });
    if (!medidas.entra) throw new Error(`La pantalla ${i + 1} del short (${pantalla.tipo}) no entra en el celular: acortá textos o sacá filas.`);
    capturas.push({ ...medidas, tipo: pantalla.tipo, png: Buffer.from(await page.screenshot({ type: "png" })) });
  }
  await page.close();
  return capturas.map((captura, i) => {
    const previa = capturas[i - 1];
    return { ...captura, dedo: previa && (previa.tipo === captura.tipo && captura.elegida && !previa.elegida ? captura.elegida : previa.boton) };
  });
}

/** Devuelve true si salió el video; false si falta la voz y sólo hay muestra. */
export async function renderShort(short, dir, logo, { generarVoz = false } = {}) {
  const frases = prepararFrases(short);
  const texto = narracion(frases);
  const clips = new Map();
  for (const { clip } of frases) if (clip) clips.set(String(clip), readFileSync(await downloadClip(clip)));

  // Sin placa de video, el desenfoque y las sombras tardan varias veces más.
  const args = process.platform === "win32" ? ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] : [];
  const chrome = await puppeteer.launch({ channel: "chrome", args, protocolTimeout: 600_000 });
  try {
    // WebCodecs exige un contexto seguro: localhost, respondido acá mismo.
    const recursos = new Map([["/logo", ["image/png", Buffer.from(logo.split(",")[1], "base64")]]]);
    for (const [id, bytes] of clips) recursos.set(`/clip/${id}`, ["video/mp4", bytes]);
    const abrir = async () => {
      const page = await chrome.newPage();
      page.on("pageerror", (error) => console.error("Error en la escena:", error.message));
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        const [contentType, body] = recursos.get(new URL(request.url()).pathname) ?? ["text/html", `<!doctype html><meta charset="utf-8">${FUENTE}`];
        request.respond({ contentType, body });
      });
      await page.goto("http://localhost/");
      await page.addScriptTag({ content: readFileSync(resolve(ROOT, "node_modules/mediabunny/dist/bundles/mediabunny.min.cjs"), "utf-8") });
      return page;
    };

    const page = await abrir();
    const { clip, desde = 0 } = frases[0];
    const foto = await page.evaluate(async (id, segundo) => {
      const { Input, BlobSource, ALL_FORMATS, CanvasSink } = window.Mediabunny;
      const input = new Input({ source: new BlobSource(await (await fetch(`/clip/${id}`)).blob()), formats: ALL_FORMATS });
      const { canvas } = await new CanvasSink(await input.getPrimaryVideoTrack(), { width: 760, height: 460, fit: "cover" }).getCanvas(segundo);
      return canvas.toDataURL("image/jpeg", 0.9);
    }, clip, desde);
    const capturas = await capturar(chrome, frases.flatMap((frase) => frase.pantallas ?? []), foto);
    capturas.forEach(({ png }, i) => recursos.set(`/pantalla/${i}`, ["image/png", png]));

    // Recién acá, con el guion y las pantallas ya validados, se paga la voz.
    const voz = await narrar(texto, dir, generarVoz);
    const pcm = voz && Buffer.from(voz.audio_base64, "base64");
    if (pcm) recursos.set("/voz", ["application/octet-stream", pcm]);
    const medidas = voz ? alinear(frases, voz.alignment) : estimar(frases);
    const total = (pcm ? pcm.length / 2 / FRECUENCIA : medidas.at(-1).fin) + 0.8;
    const escenas = armarEscenas(medidas, total);
    escenas.pantallas = escenas.pantallas.map((p, i) => ({ ...p, tipo: capturas[i].tipo, dedo: capturas[i].dedo }));

    await page.bringToFront();
    await page.evaluate(async (datos) => {
      window.SHORT = datos;
      await Promise.all([700, 800].map((peso) => document.fonts.load(`${peso} 50px Commissioner`, "Aáñ$")));
    }, { ...escenas, frases: medidas, total });
    await page.addScriptTag({ type: "module", content: readFileSync(resolve(AQUI, "short-escena.js"), "utf-8") });
    await page.waitForFunction(() => window.listo, { timeout: 30_000 });
    writeFileSync(resolve(dir, "muestra.jpg"), Buffer.from(await page.evaluate(() => window.muestra()), "base64"));

    const video = resolve(dir, "video.mp4");
    if (!voz) {
      rmSync(video, { force: true }); // un video de un guion anterior no puede terminar en Buffer
      console.log(`Falta la voz: mirá muestra.jpg y, si está bien, repetí con --voz (unos ${Math.round(texto.length * 0.4)} créditos de ElevenLabs).`);
      return false;
    }
    writeFileSync(video, Buffer.from(await page.evaluate((hz) => window.video(hz), FRECUENCIA), "base64"));
    console.log(`Short de ${Math.round(total)} segundos.`);
    return true;
  } finally {
    await chrome.close();
  }
}
