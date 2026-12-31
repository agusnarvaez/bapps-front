#!/usr/bin/env node
/**
 * Manda a Buffer, como BORRADORES, las piezas que generó `pnpm social <slug>`.
 * Nada sale publicado: cada borrador se programa a mano en Buffer.
 *
 * Uso:  pnpm social:buffer <slug>            crea los borradores que falten
 *       pnpm social:buffer <slug> --dry-run  muestra qué mandaría, sin subir ni crear nada
 *       pnpm social:buffer <slug> --force    los crea de nuevo aunque ya se hayan mandado
 *       pnpm social:buffer --channels        lista los canales conectados en Buffer
 *
 * Necesita BUFFER_API_KEY en .env.local, creada en https://publish.buffer.com/settings/api
 * con permiso para subir archivos (assets:write). Qué va a cada red: draftInputs() en content.mjs.
 */

import { loadEnv } from "vite";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { draftInputs, NETWORKS, postUrl } from "./content.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith("--")));
const slug = args.find((arg) => !arg.startsWith("--"));
const key = loadEnv("production", ROOT, "").BUFFER_API_KEY;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

async function buffer(query, variables = {}) {
  const response = await fetch("https://api.buffer.com", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.errors?.length) {
    const detail = body.errors?.map((error) => error.message).join("; ") || response.statusText;
    throw new Error(`Buffer respondió ${response.status}: ${detail}`);
  }
  return body.data;
}

async function getChannels() {
  const { account } = await buffer(`query { account { organizations { id } } }`);
  const channels = [];
  for (const { id: organizationId } of account.organizations) {
    const data = await buffer(
      `query ($organizationId: OrganizationId!) { channels(input: { organizationId: $organizationId }) { id name service isDisconnected } }`,
      { organizationId }
    );
    channels.push(...data.channels.map((channel) => ({ ...channel, organizationId })));
  }
  return channels;
}

const base64 = (text) => Buffer.from(text).toString("base64");

/** Sube un archivo en un solo pedido (hasta 100 MB) y devuelve el id con el que se adjunta. */
async function upload(path, filename, organizationId) {
  const bytes = readFileSync(path);
  const response = await fetch("https://uploads.buffer.com/uploads", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Tus-Resumable": "1.0.0",
      "Content-Type": "application/offset+octet-stream",
      "Upload-Length": String(bytes.length),
      "Upload-Metadata": `filename ${base64(filename)},organizationId ${base64(organizationId)}`,
    },
    body: bytes,
  });
  const text = await response.text();
  if (response.status !== 201) throw new Error(`Buffer no aceptó ${filename} (${response.status}): ${text.slice(0, 200)}`);
  return JSON.parse(text).id;
}

const CREATE_DRAFT = `
  mutation ($input: CreatePostInput!) {
    createPost(input: $input) {
      ... on PostActionSuccess { post { id status } }
      ... on MutationError { message }
    }
  }`;

if (!flags.has("--dry-run") && !key) fail("Falta BUFFER_API_KEY en .env.local. Se crea en https://publish.buffer.com/settings/api");

if (flags.has("--channels")) {
  for (const { service, name, isDisconnected } of await getChannels()) {
    console.log(`${service.padEnd(12)} ${name}${isDisconnected ? "  (desconectado: reconectalo en Buffer)" : ""}`);
  }
  process.exit(0);
}

if (!/^[a-z0-9-]+$/.test(slug ?? "")) fail("Falta el slug. Uso: pnpm social:buffer <slug> [--dry-run] [--force] | --channels");

const dir = resolve(ROOT, "social-out", slug);
if (!existsSync(resolve(dir, "post.json"))) fail(`No hay piezas para "${slug}". Generalas primero: pnpm social ${slug}`);

const files = readdirSync(dir);
const read = (file) => (files.includes(file) ? readFileSync(resolve(dir, file), "utf-8") : undefined);
const piece = {
  title: JSON.parse(read("post.json")).title,
  texts: Object.fromEntries(NETWORKS.map((network) => [network, read(`${network}.txt`)])),
  images: files.filter((file) => /^\d+\.jpg$/.test(file)).sort(),
  video: files.includes("video.mp4") ? "video.mp4" : null,
  pdf: "carrusel.pdf",
  aiVoice: Boolean(JSON.parse(read("guion.json") ?? "{}").short),
};
if (!piece.video && piece.aiVoice) fail(`Al short le falta la voz. Corré: pnpm social ${slug} --voz`);

if (flags.has("--dry-run")) {
  for (const service of NETWORKS) {
    for (const { format, input } of draftInputs(service, piece)) {
      console.log(`\n── ${service} · ${format} ──\n${JSON.stringify(input, null, 2)}`);
    }
  }
  process.exit(0);
}

const channels = (await getChannels()).filter((channel) => NETWORKS.includes(channel.service) && !channel.isDisconnected);
if (!channels.length) fail(`Buffer no tiene conectado ningún canal de ${NETWORKS.join(", ")}.`);

// Lo ya mandado queda anotado: repetir el comando completa lo que falló, sin duplicar borradores.
const sentFile = resolve(dir, "buffer.json");
const sent = existsSync(sentFile) && !flags.has("--force") ? JSON.parse(readFileSync(sentFile, "utf-8")) : [];
const uploaded = new Map();
const assetId = async (file, organizationId) => {
  const cacheKey = `${organizationId}/${file}`;
  if (!uploaded.has(cacheKey)) uploaded.set(cacheKey, await upload(resolve(dir, file), `${slug}-${file}`, organizationId));
  return uploaded.get(cacheKey);
};

let failed = false;
for (const channel of channels) {
  for (const { format, input } of draftInputs(channel.service, piece)) {
    const label = `${channel.service} · ${format} (${channel.name})`;
    if (sent.some((draft) => draft.channelId === channel.id && draft.format === format)) {
      console.log(`= ${label}: ya estaba en Buffer`);
      continue;
    }
    try {
      const assets = [];
      for (const asset of input.assets) {
        const [[type, value]] = Object.entries(asset);
        assets.push({ [type]: { ...value, id: await assetId(value.id, channel.organizationId) } });
      }
      const { createPost } = await buffer(CREATE_DRAFT, { input: { ...input, assets, channelId: channel.id } });
      if (!createPost.post) throw new Error(createPost.message ?? "respuesta sin borrador");
      sent.push({ channelId: channel.id, service: channel.service, format, postId: createPost.post.id });
      writeFileSync(sentFile, JSON.stringify(sent, null, 2));
      console.log(`✔ ${label}: borrador creado`);
    } catch (error) {
      failed = true;
      console.error(`✖ ${label}: ${error.message}`);
    }
  }
}

const { status } = await fetch(postUrl(slug), { method: "HEAD" }).catch(() => ({ status: "sin respuesta" }));
if (status !== 200) console.warn(`Ojo: la nota todavía no está online (${status}). Publicala antes de programar los borradores.`);
if (failed) process.exit(1);
console.log("Revisá y programá los borradores en https://publish.buffer.com");
