#!/usr/bin/env node
/**
 * Publica en las redes las piezas de las notas ya publicadas en el admin. Lo corre redes.yml después de cada deploy.
 * Cada pieza se anota en Sanity antes de mandarla: correrlo de nuevo no publica dos veces.
 *
 * Uso:  node scripts/social/publicar.mjs [--dry-run]   (--dry-run sólo muestra qué saldría)
 * Necesita BUFFER_API_KEY y SANITY_KEY_BAPPS_UPLOAD en el entorno.
 */

import { pendingPosts, postUrl } from "./content.mjs";
import { createPost, getChannels, getPost, upload } from "./buffer.mjs";
import { getDoc, mutate, query, sentId } from "./sanity.mjs";

const dryRun = process.argv.includes("--dry-run");
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

const notes = await query(`*[_type == "blogPost" && redes.publicar == true && defined(slug.current)]{
  _id, title, "slug": slug.current,
  "redes": redes{ textoVideo, vozIA, textoInstagram, textoFacebook, "video": video.asset->url, "placas": placas[].asset->url }
}`);

let failed = false;
let channels;
const sentNow = [];
const uploads = new Map();

/** Baja el archivo de Sanity y lo sube a Buffer, una sola vez por archivo. */
const bufferId = (url, organizationId) => {
  const cacheKey = `${organizationId} ${url}`;
  if (!uploads.has(cacheKey)) {
    uploads.set(
      cacheKey,
      fetch(url).then(async (response) => {
        if (!response.ok) throw new Error(`No pude bajar ${url} (${response.status})`);
        return upload(Buffer.from(await response.arrayBuffer()), new URL(url).pathname.split("/").at(-1), organizationId);
      })
    );
  }
  return uploads.get(cacheKey);
};

for (const note of notes) {
  const id = sentId(note._id);
  const pending = pendingPosts(note, (await getDoc(id))?.piezas);
  if (!pending.length) continue;

  if (dryRun) {
    for (const { key, input } of pending) console.log(`${note.slug} · ${key}: ${input.mode} ${input.dueAt ?? ""} (${input.assets.length} archivos)`);
    continue;
  }
  const { status } = await fetch(postUrl(note.slug), { method: "HEAD" }).catch(() => ({ status: "sin respuesta" }));
  if (status !== 200) {
    failed = true;
    console.error(`✖ ${note.slug}: la nota no está online (${status}), no mando nada`);
    continue;
  }

  await mutate([{ createIfNotExists: { _id: id, _type: "redesEnvio", piezas: {} } }]);
  const save = (key, state) => mutate([{ patch: { id, set: { [`piezas.${key}`]: { ...state, fecha: new Date().toISOString() } } } }]);

  for (const { key, service, input } of pending) {
    let claimed = false;
    try {
      channels ??= await getChannels();
      const channel = channels.find((candidate) => candidate.service === service && !candidate.isDisconnected);
      if (!channel) throw new Error(`${service} no está conectado en Buffer`);
      const assets = await Promise.all(
        input.assets.map(async (asset) => {
          const [[type, value]] = Object.entries(asset);
          return { [type]: { ...value, id: await bufferId(value.id, channel.organizationId) } };
        })
      );
      await save(key, { estado: "enviando" });
      claimed = true;
      const postId = await createPost({ ...input, assets, channelId: channel.id });
      const state = { estado: input.dueAt ? "programado" : "enviado", postId, ...(input.dueAt && { sale: input.dueAt }) };
      await save(key, state);
      if (!input.dueAt) sentNow.push({ label: `${note.slug} · ${key}`, postId, save: (more) => save(key, { ...state, ...more }) });
      console.log(`✔ ${note.slug} · ${key}: ${state.estado}`);
    } catch (error) {
      failed = true;
      // Si se cortó después de pedirlo, pudo haber salido: queda como dudoso y no se reintenta solo.
      const estado = claimed && !error.rejected ? "dudoso" : "error";
      console.error(`✖ ${note.slug} · ${key} (${estado}): ${error.message}`);
      await save(key, { estado, detalle: error.message });
    }
  }
}

// Que Buffer lo acepte no quiere decir que la red también: se mira cómo terminó, hasta unos 5 minutos.
for (let i = 0; i < 20 && sentNow.length; i++) {
  await wait(15);
  for (const post of [...sentNow]) {
    const result = await getPost(post.postId).catch(() => null);
    if (result?.status !== "sent" && result?.status !== "error") continue;
    sentNow.splice(sentNow.indexOf(post), 1);
    if (result.status === "sent") {
      await post.save({ estado: "publicado", ...(result.externalLink && { link: result.externalLink }) });
      console.log(`✔ ${post.label}: publicado ${result.externalLink ?? ""}`);
    } else {
      failed = true;
      // "rechazado" y no "error": reintentarlo podría duplicarlo, se decide a mano.
      await post.save({ estado: "rechazado", detalle: result.error?.message ?? "La red lo rechazó" });
      console.error(`✖ ${post.label}: ${result.error?.message ?? "la red lo rechazó"}`);
    }
  }
}
for (const { label } of sentNow) console.log(`· ${label}: Buffer todavía lo está subiendo`);
if (failed) process.exitCode = 1;
