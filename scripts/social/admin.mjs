#!/usr/bin/env node
/**
 * Sube a la nota, en admin.bapps.com.ar, las piezas que generó `pnpm social <slug>`: video, placas y textos.
 * Quedan en el borrador. Salen a las redes cuando se publica la nota (publicar.mjs).
 *
 * Uso:  pnpm social:admin <slug>
 * Necesita SANITY_KEY_BAPPS_UPLOAD en .env.local.
 */

import { existsSync, readdirSync, readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { getDoc, mutate, query, sentId, uploadAsset } from "./sanity.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const slug = process.argv[2];
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (!/^[a-z0-9-]+$/.test(slug ?? "")) fail("Falta el slug. Uso: pnpm social:admin <slug>");
if (!process.env.SANITY_KEY_BAPPS_UPLOAD) fail("Falta SANITY_KEY_BAPPS_UPLOAD en .env.local");
const dir = resolve(ROOT, "social-out", slug);
if (!existsSync(resolve(dir, "post.json"))) fail(`No hay piezas para "${slug}". Generalas primero: pnpm social ${slug}`);

const files = readdirSync(dir);
const read = (file) => (files.includes(file) ? readFileSync(resolve(dir, file), "utf-8").trim() : undefined);
const vozIA = Boolean(JSON.parse(read("guion.json") ?? "{}").short);
if (vozIA && !files.includes("video.mp4")) fail(`Al short le falta la voz. Corré: pnpm social ${slug} --voz`);

const docs = await query(`*[_type == "blogPost" && slug.current == $slug]`, { slug }, "raw");
const draft = docs.find((doc) => doc._id.startsWith("drafts."));
const published = docs.find((doc) => !doc._id.includes("."));
if (!draft && !published) fail(`No hay una nota con el slug "${slug}" en Sanity`);
// Un borrador más viejo que lo publicado pisaría la nota al publicarse.
if (draft && published && draft._updatedAt < published._updatedAt) fail("La nota tiene un borrador más viejo que lo publicado. Descartalo en el admin y repetí.");

const id = (published ?? draft)._id.replace("drafts.", "");
if (Object.keys((await getDoc(sentId(id)))?.piezas ?? {}).length) fail("Las piezas de esta nota ya salieron. Cambiarlas no vuelve a publicarlas.");

const upload = (kind, file, type) => uploadAsset(kind, readFileSync(resolve(dir, file)), `${slug}-${file}`, type);
const asset = (_type, _ref) => ({ _type, asset: { _type: "reference", _ref } });
const images = files.filter((file) => /^\d+\.jpg$/.test(file)).sort();
const [video, ...placas] = await Promise.all([
  files.includes("video.mp4") ? upload("files", "video.mp4", "video/mp4") : null,
  ...images.map((file) => upload("images", file, "image/jpeg")),
]);

const redes = {
  publicar: true,
  ...(video && { video: asset("file", video), textoVideo: read("tiktok.txt"), vozIA }),
  ...(placas.length && {
    placas: placas.map((ref, i) => ({ _key: images[i].replace(".jpg", ""), ...asset("image", ref) })),
    textoInstagram: read("instagram.txt"),
    textoFacebook: read("facebook.txt"),
  }),
};
const { _rev, _createdAt, _updatedAt, ...content } = published ?? draft;
await mutate([{ createIfNotExists: { ...content, _id: `drafts.${id}` } }, { patch: { id: `drafts.${id}`, set: { redes } } }]);
console.log(`Listo: ${video ? "video, " : ""}${placas.length} placas y textos en el borrador de la nota. Revisala y publicala en https://admin.bapps.com.ar`);
