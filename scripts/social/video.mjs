/**
 * Video vertical 1080x1920 (MP4, H.264 + AAC) para TikTok y Reels, a partir de las escenas del guion.
 * Cada escena es una placa con `seconds`; sus elementos entran de a uno.
 *
 * Codifica en el Chrome instalado (channel: "chrome"): el Chromium de puppeteer no trae H.264.
 * Son dos navegadores porque una pestaña en segundo plano no se puede capturar.
 * Una escena con `clip` (id de Pixabay) lleva ese video de fondo, oscurecido para que se lea el texto.
 * La música la sintetiza el mismo script, así no hay derechos de terceros.
 */

import puppeteer from "puppeteer";
import { readFileSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { downloadClip } from "./clips.mjs";
import { CSS, FONT, slideBody } from "./template.mjs";

const FPS = 30;
const MEDIABUNNY = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../node_modules/mediabunny/dist/bundles/mediabunny.min.cjs"
);

// Márgenes: arriba y abajo quedan libres de los botones y el texto de TikTok y Reels.
const ESCENAS = `
  body { width: 1080px; height: 1920px; position: relative; }
  section { position: absolute; inset: 0; padding: 260px 150px 440px 88px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; opacity: 0; }
  section > ul, section > .filas { align-self: stretch; }
  .fila { flex-direction: column; gap: 6px; padding: 28px 0; }
  .fila b { font-size: 92px; }
  .fila.total b { font-size: 132px; }
  h1 { font-size: 112px !important; }
  .body { font-size: 60px !important; }
  li { padding: 26px 0; }
  li b { font-size: 64px; }
  #logo { position: absolute; left: 88px; top: 150px; height: 70px; }
  #creditos { position: absolute; left: 88px; bottom: 380px; font-size: 28px; color: #B9B9C6; opacity: 0; }
  #avance { position: absolute; left: 0; top: 0; height: 12px; width: 100%; background: #AD60E1; transform-origin: left; }
`;

export async function renderVideo(scenes, file, logo) {
  const total = scenes.reduce((sum, scene) => sum + scene.seconds, 0);
  const starts = scenes.map((_, i) => scenes.slice(0, i).reduce((sum, scene) => sum + scene.seconds, 0));
  const clips = new Map();
  for (const { clip } of scenes) if (clip) clips.set(clip, readFileSync(await downloadClip(clip)));

  const browser = await puppeteer.launch();
  const chrome = await puppeteer.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920 });
    await page.setContent(
      `<!doctype html><html lang="es"><head><meta charset="utf-8">${FONT}<style>${CSS}${ESCENAS}</style></head><body>
        ${scenes.map((scene) => `<section>${slideBody(scene)}</section>`).join("")}
        <img id="logo" src="${logo}" alt="">${clips.size ? '<p id="creditos">Videos: Pixabay</p>' : ""}<div id="avance"></div></body></html>`,
      { waitUntil: "load" }
    );
    await page.evaluate(() => document.fonts.ready);
    // Con clips, la captura sale con fondo transparente y se apoya sobre el video en el codificador.
    if (clips.size) await page.addStyleTag({ content: "html, body { background: transparent !important } section, section * { text-shadow: 0 2px 18px rgba(10, 10, 15, .75) } section .body, section .fila:not(.total) span { color: #F1F1F5 }" });

    const overflow = await page.evaluate(() => {
      return [...document.querySelectorAll("section")].findIndex((section) => section.scrollHeight > section.clientHeight + 1);
    });
    if (overflow >= 0) throw new Error(`La escena ${overflow + 1} del video no entra en pantalla: acortá el texto.`);

    // Todo son animaciones del navegador en pausa: cada cuadro se obtiene moviendo su reloj.
    await page.evaluate(
      (durations, totalSeconds) => {
        let start = 0;
        document.querySelectorAll("section").forEach((section, i) => {
          const length = durations[i] * 1000;
          section.animate([{ opacity: 1 }, { opacity: 1 }], { delay: start, duration: length });
          const parts = [...section.querySelectorAll(".a")];
          // Lo último entra a más tardar al 55% de la escena, así queda tiempo de leerlo.
          const step = Math.min(700, (length * 0.55) / parts.length);
          parts.forEach((part, n) =>
            part.animate(
              [
                { opacity: 0, transform: "translateY(48px)" },
                { opacity: 1, transform: "none" },
              ],
              // El primer elemento del video ya está a la vista: es la miniatura.
              { delay: start + (i === 0 && n === 0 ? -400 : n * step), duration: 400, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" }
            )
          );
          start += length;
        });
        const last = durations.at(-1) * 1000;
        document.querySelector("#creditos")?.animate([{ opacity: 1 }, { opacity: 1 }], { delay: start - last, duration: last });
        document.querySelector("#avance").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: totalSeconds * 1000 });
        window.animations = document.getAnimations();
        window.animations.forEach((animation) => animation.pause());
      },
      scenes.map((scene) => scene.seconds),
      total
    );

    // WebCodecs exige un contexto seguro: localhost, respondido acá mismo.
    const encoder = await chrome.newPage();
    await encoder.setRequestInterception(true);
    encoder.on("request", (request) => {
      const clip = clips.get(Number(new URL(request.url()).pathname.match(/^\/clip\/(\d+)$/)?.[1]));
      request.respond(clip ? { contentType: "video/mp4", body: clip } : { contentType: "text/html", body: "<!doctype html>" });
    });
    await encoder.goto("http://localhost/");
    await encoder.addScriptTag({ content: readFileSync(MEDIABUNNY, "utf-8") });
    await encoder.evaluate(
      async (starts, totalSeconds, clipIds) => {
        const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Input, ALL_FORMATS, BlobSource, CanvasSink } = window.Mediabunny;
        const canvas = new OffscreenCanvas(1080, 1920);
        const video = new CanvasSource(canvas, { codec: "avc", bitrate: 12e6, hardwareAcceleration: "prefer-software" });
        const audio = new AudioBufferSource({ codec: "aac", bitrate: 128e3 });
        const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
        output.addVideoTrack(video);
        output.addAudioTrack(audio);
        await output.start();
        window.enc = { canvas, context: canvas.getContext("2d"), video, output, clips: {} };
        for (const id of clipIds) {
          const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(await (await fetch(`/clip/${id}`)).blob()) });
          const track = await input.getPrimaryVideoTrack();
          window.enc.clips[id] = {
            sink: new CanvasSink(track, { width: 1080, height: 1920, fit: "cover", poolSize: 2 }),
            first: await track.getFirstTimestamp(),
            duration: await track.computeDuration(),
          };
        }

        // Base suave: acordes largos, un pulso por tiempo y un acento en cada cambio de escena.
        const music = new OfflineAudioContext(2, totalSeconds * 48000, 48000);
        const master = new GainNode(music, { gain: 0.5 });
        master.connect(music.destination);
        master.gain.setValueAtTime(0.5, totalSeconds - 1.5);
        master.gain.linearRampToValueAtTime(0, totalSeconds);
        const note = (frequency, at, length, volume, type = "sine") => {
          const oscillator = new OscillatorNode(music, { frequency, type });
          const gain = new GainNode(music, { gain: 0 });
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(volume, at + Math.min(0.4, length / 4));
          gain.gain.linearRampToValueAtTime(0, at + length);
          oscillator.connect(new BiquadFilterNode(music, { frequency: 1100 })).connect(gain).connect(master);
          oscillator.start(at);
          oscillator.stop(at + length);
        };
        const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 261.6, 329.6], [196, 246.9, 293.7]];
        const beat = 60 / 100;
        for (let at = 0, i = 0; at < totalSeconds; at += beat * 4, i++) {
          for (const frequency of chords[i % 4]) note(frequency, at, beat * 4.4, 0.12, "triangle");
        }
        for (let at = 0; at < totalSeconds; at += beat) note(65, at, 0.18, 0.5);
        for (const at of starts) note(880, at, 0.5, 0.18);
        await audio.add(await music.startRendering());
        audio.close();
      },
      starts,
      total,
      [...clips.keys()]
    );

    const frames = Math.round(total * FPS);
    for (let i = 0; i < frames; i++) {
      await page.evaluate((ms) => window.animations.forEach((animation) => (animation.currentTime = ms)), (i / FPS) * 1000);
      const format = clips.size ? { type: "png", omitBackground: true, optimizeForSpeed: true } : { type: "jpeg", quality: 95 };
      const image = await page.screenshot({ ...format, encoding: "base64" });
      const scene = starts.findLastIndex((start) => start <= i / FPS + 1e-6);
      await encoder.evaluate(
        async (data, at, duration, clipId, scene, seconds) => {
          const { context, clips, video } = window.enc;
          context.fillStyle = "#0A0A0F";
          context.fillRect(0, 0, 1080, 1920);
          if (clipId) {
            // Lectura en orden: pedir cada cuadro suelto decodifica el clip desde el principio.
            if (window.enc.scene !== scene) {
              const { sink, first, duration: length } = clips[clipId];
              // Un clip más corto que la escena vuelve a empezar.
              const loop = Math.max(length - first - 0.1, 0.1);
              const times = Array.from({ length: Math.ceil(seconds / duration) + 1 }, (_, n) => first + ((n * duration) % loop));
              window.enc.scene = scene;
              window.enc.reader = sink.canvasesAtTimestamps(times);
            }
            const frame = (await window.enc.reader.next()).value;
            if (frame) context.drawImage(frame.canvas, 0, 0);
            context.fillStyle = "rgba(10, 10, 15, .54)";
            context.fillRect(0, 0, 1080, 1920);
          }
          const blob = await (await fetch(`data:image/*;base64,${data}`)).blob();
          context.drawImage(await createImageBitmap(blob), 0, 0);
          await video.add(at, duration);
        },
        image,
        i / FPS,
        1 / FPS,
        scenes[scene].clip ?? null,
        scene,
        scenes[scene].seconds
      );
    }

    const mp4 = await encoder.evaluate(async () => {
      await window.enc.output.finalize();
      const blob = new Blob([window.enc.output.target.buffer]);
      return new Promise((done) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result.split(",")[1]);
        reader.readAsDataURL(blob);
      });
    });
    writeFileSync(file, Buffer.from(mp4, "base64"));
  } finally {
    await Promise.all([browser.close(), chrome.close()]);
  }
}
