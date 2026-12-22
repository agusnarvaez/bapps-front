#!/usr/bin/env node
/**
 * Clips de stock de Pixabay para el fondo del video (gratis; necesita PIXABAY_API_KEY en .env.local).
 *
 * Uso:  pnpm social:clips "small shop owner counting cash"
 *
 * Lista candidatos con su id y una imagen de muestra. El id elegido va en la escena
 * del guion: { "clip": 1234567, … }. Se elige mirando: el primer resultado muchas veces no tiene que ver.
 */

import { existsSync, mkdirSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { loadEnv } from "vite";
import { pickFile } from "./content.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CACHE = resolve(ROOT, "social-out/_clips");

async function pixabay(params) {
  const key = loadEnv("production", ROOT, "").PIXABAY_API_KEY;
  if (!key) throw new Error("Falta PIXABAY_API_KEY en .env.local. Se ve gratis, con la sesión iniciada, en https://pixabay.com/api/docs/");
  const response = await fetch(`https://pixabay.com/api/videos/?${new URLSearchParams({ key, ...params })}`);
  if (!response.ok) throw new Error(`Pixabay respondió ${response.status}: ${(await response.text()).slice(0, 200)}`);
  return (await response.json()).hits;
}

/** Baja el clip una sola vez y devuelve su ruta local. */
export async function downloadClip(id) {
  if (!Number.isInteger(id)) throw new Error(`"clip" tiene que ser el id numérico de Pixabay, no "${id}".`);
  const file = resolve(CACHE, `${id}.mp4`);
  if (existsSync(file)) return file;
  const [video] = await pixabay({ id });
  const source = video && pickFile(Object.values(video.videos));
  if (!source) throw new Error(`Pixabay no tiene el clip ${id}.`);
  const response = await fetch(source.url);
  if (!response.ok) throw new Error(`No se pudo bajar el clip ${id}: ${response.status}`);
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  return file;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const query = process.argv.slice(2).join(" ");
  if (!query) {
    console.error('Falta la búsqueda. Uso: pnpm social:clips "restaurant kitchen busy"');
    process.exit(1);
  }
  // La API no filtra por orientación: primero van los verticales; los horizontales se recortan al centro.
  const videos = await pixabay({ q: query, video_type: "film", safesearch: "true", min_height: "1080", per_page: "20" });
  const vertical = ({ videos: { medium } }) => medium.height > medium.width;
  videos.sort((a, b) => vertical(b) - vertical(a));
  for (const video of videos.slice(0, 10)) {
    console.log(`${video.id}  ${video.duration}s  ${vertical(video) ? "vertical" : "horizontal"}  ${video.tags}\n    ${video.pageURL}\n    ${video.videos.medium.thumbnail}`);
  }
  if (!videos.length) console.log("Sin resultados: probá en inglés y con menos palabras.");
}
