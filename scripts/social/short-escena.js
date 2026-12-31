/* Corre en Chrome: dibuja el short en un canvas según el tiempo. Los datos llegan por window.SHORT (ver short.mjs). */
/* global Mediabunny */

const W = 1080, H = 1920, X = 500; // X: el centro queda corrido por los botones de TikTok y Reels
const LIMA = "#E7FB79", ROJO = "#FF6B6B", TINTA = "#1A1026";
const COLORES = ["#C98DF0", "#FF9A6B", "#7CC6FF", "#8EDB9F", "#FFD84D"];
const FONO = { y: 300, h: 1150, w: 532 };
const { frases, tomas, avisos, pantallas, nombres, cierre, total } = window.SHORT;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, a, d = 0.5) => clamp((t - a) / d);
const suave = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const pop = (t, a, d = 0.42) => { const x = ramp(t, a, d); return x <= 0 ? 0 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };

const lienzo = document.createElement("canvas");
lienzo.width = W; lienzo.height = H;
const c = lienzo.getContext("2d");
c.lineCap = c.lineJoin = "round";
const en = (x, y, s, r, f) => { if (Math.abs(s) < 0.03) return; c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(); c.restore(); };
const caja = (x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const circulo = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const linea = (d) => { c.strokeStyle = "#fff"; c.lineWidth = 9; c.stroke(new Path2D(d)); };
const texto = (s, x, y, px, color, { al = "left", peso = 800, max = 9999 } = {}) => {
  c.font = `${peso} ${px}px Commissioner`; c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = color;
  const k = Math.min(1, max / c.measureText(s).width);
  c.save(); c.translate(x, y); c.scale(k, k); c.fillText(s, 0, 0); c.restore();
};
const sombra = (color, blur, y, f) => { c.shadowColor = color; c.shadowBlur = blur; c.shadowOffsetY = y; f(); c.shadowColor = "transparent"; c.shadowBlur = c.shadowOffsetY = 0; };
const imagen = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

const logo = await imagen("/logo");
const app = await Promise.all(pantallas.map((_, i) => imagen(`/pantalla/${i}`)));

// ── Filmación de fondo ──
const pistas = new Map();
async function pista(id) {
  if (!pistas.has(id)) {
    const input = new Mediabunny.Input({ source: new Mediabunny.BlobSource(await (await fetch(`/clip/${id}`)).blob()), formats: Mediabunny.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    pistas.set(id, { sink: new Mediabunny.CanvasSink(track, { poolSize: 3 }), inicio: await track.getFirstTimestamp(), dura: await track.computeDuration() });
  }
  return pistas.get(id);
}
let corriente = null; // la toma en curso se decodifica de corrido; saltar cuadro por cuadro es lentísimo
async function cuadro(toma, t, seguido) {
  const { sink, inicio, dura } = await pista(toma.clip);
  const vuelta = Math.max(dura - inicio - 0.1, 0.1); // un clip corto vuelve a empezar
  const pos = (x) => inicio + ((toma.desde + x - toma.a) % vuelta);
  if (!seguido) return (await sink.getCanvas(pos(t))).canvas;
  if (corriente?.toma !== toma) {
    await corriente?.lector.return?.();
    const tiempos = [];
    for (let i = Math.round(t * 30); i / 30 < toma.b + 0.05; i++) tiempos.push(pos(i / 30));
    corriente = { toma, lector: sink.canvasesAtTimestamps(tiempos)[Symbol.asyncIterator]() };
  }
  const { value } = await corriente.lector.next();
  if (value) corriente.ultimo = value.canvas;
  return corriente.ultimo;
}
function fondo(t, img, toma) {
  const fuera = t >= cierre || pantallas.some(({ a, b }) => t >= a && t < b);
  const zoom = 1.03 + (t - toma.a) * 0.014 + 0.05 * (1 - suave(ramp(t, toma.a, 0.25)));
  const e = Math.max(W / img.width, H / img.height) * zoom, w = img.width * e, h = img.height * e;
  c.filter = fuera ? "blur(16px) brightness(.6)" : `brightness(${toma.luz})`;
  c.drawImage(img, clamp(W / 2 - toma.foco * w, W - w, 0), (H - h) / 2, w, h);
  c.filter = "none";
  for (const [y0, y1, a] of [[0, 520, 0.4], [H, 1150, 0.8]]) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(12,6,24,${a})`); g.addColorStop(1, "rgba(12,6,24,0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
}

// ── Avisos sobre la filmación: se ven los últimos tres y empujan hacia arriba ──
function aviso(y, escala, { inicial, nombre, texto: detalle, marca }, i) {
  en(X, y, escala, 0, () => {
    sombra("#0000006e", 40, 14, () => caja(-420, -80, 840, 160, 44, marca === "mal" ? "#FFE1E1" : marca === "bien" ? LIMA : "#fff"));
    caja(-392, -52, 104, 104, 34, marca === "bien" ? "#fff" : COLORES[i % 5]);
    texto(inicial ?? nombre[0], -340, 3, 54, TINTA, { al: "center" });
    texto(nombre, -260, -29, 46, TINTA, { max: marca ? 540 : 640 });
    texto(detalle, -260, 29, 40, "#5B5168", { peso: 700, max: marca ? 540 : 640 });
    if (marca === "mal") { circulo(350, 0, 36, ROJO); linea("M337 -13L363 13M363 -13L337 13"); }
    if (marca === "bien") { circulo(350, 0, 36, "#2FA56B"); linea("M334 1L345 13L367 -12"); }
    if (marca === "mensaje") { circulo(358, 0, 26, "#25B863"); texto("1", 358, 2, 34, "#fff", { al: "center" }); }
  });
}
function dibujarAvisos(t) {
  avisos.forEach((q, i) => {
    if (t <= q.a || t >= q.b) return;
    const sube = avisos.slice(i + 1).filter((o) => o.b === q.b).reduce((s, o) => s + suave(ramp(t, o.a, 0.3)), 0);
    c.globalAlpha = 1 - clamp(sube - 2);
    aviso(1370 - sube * 182, pop(t, q.a) * (1 - ramp(t, q.b - 0.16, 0.16)), q, i);
    c.globalAlpha = 1;
  });
}

// ── Celular con la app ──
function telefono(t) {
  const n = pantallas.findLastIndex((p) => p.a <= t + 0.001);
  if (n < 0 || t >= pantallas[n].b) return;
  let primera = n; // una fase es una corrida de pantallas sin cortes: el celular entra y sale una sola vez
  while (primera && pantallas[primera - 1].b > pantallas[primera].a - 0.001) primera--;
  let ultima = n;
  while (pantallas[ultima + 1] && pantallas[ultima].b > pantallas[ultima + 1].a - 0.001) ultima++;
  const a = pantallas[primera].a, { y, h, w } = FONO;
  const entra = pop(t, a, 0.5), sale = suave(ramp(t, pantallas[ultima].b - 0.25, 0.25)), zoom = 1 + Math.min(t - a, 12) * 0.004;
  c.save();
  c.translate(X, y + h / 2 + (1 - entra) * 1500 + sale * 1700);
  c.rotate((1 - entra) * 0.25 - 0.02 + Math.sin(t * 1.1) * 0.008);
  c.scale(zoom, zoom);
  sombra("#000000a0", 80, 36, () => caja(-w / 2 - 16, -h / 2 - 16, w + 32, h + 32, 86, "#0B0710"));
  c.strokeStyle = "#6E6679"; c.lineWidth = 3; c.beginPath(); c.roundRect(-w / 2 - 15, -h / 2 - 15, w + 30, h + 30, 85); c.stroke();
  c.save();
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 70); c.clip();
  const previa = n > primera, corre = previa && pantallas[n].tipo !== pantallas[n - 1].tipo, k = previa ? suave(ramp(t, pantallas[n].a, 0.28)) : 1;
  if (k < 1) c.drawImage(app[n - 1], corre ? -w / 2 - k * w * 0.3 : -w / 2, -h / 2, w, h);
  c.globalAlpha = corre ? 1 : k;
  c.drawImage(app[n], corre ? -w / 2 + (1 - k) * w : -w / 2, -h / 2, w, h);
  const prox = n < ultima && pantallas[n + 1], d = prox?.dedo ? ramp(t, prox.a - 0.45, 0.4) : 0;
  if (d > 0) { c.globalAlpha = Math.min(1, d * 3) * 0.45; circulo((prox.dedo[0] - 0.5) * w, (prox.dedo[1] - 0.5) * h, 46 - 16 * Math.sin(d * Math.PI), "#17121F"); }
  c.globalAlpha = 1;
  c.restore();
  caja(-62, -h / 2 + 18, 124, 32, 16, "#0B0710");
  c.restore();
}

// ── Nombre de la solución, cierre y subtítulos ──
function nombre(t, { texto: s, a, b }) {
  en(X, 195, pop(t, a, 0.35) * (1 - ramp(t, b - 0.2, 0.2)), 0, () => {
    c.font = "800 78px Commissioner";
    const w = Math.min(c.measureText(s).width, 760) + 100;
    caja(-w / 2, -66, w, 140, 70, "#00000040"); caja(-w / 2, -74, w, 140, 70, LIMA);
    texto(s, 0, 0, 78, TINTA, { al: "center", max: 760 });
  });
}
function firma(t) {
  const h = 150, w = (logo.width * h) / logo.height, centro = { al: "center", max: 820 };
  en(X, 330, pop(t, cierre + 0.2), 0, () => c.drawImage(logo, -w / 2, -h / 2, w, h));
  en(X, 495, pop(t, cierre + 0.5), 0, () => texto("Sistemas a medida", 0, 0, 84, "#fff", centro));
  en(X, 590, pop(t, cierre + 0.65), 0, () => texto("para tu negocio", 0, 0, 84, "#fff", centro));
  en(X, 735, pop(t, frases.at(-1).at) * (1 + Math.sin(t * 6) * 0.02), 0, () => { caja(-250, -62, 500, 136, 68, "#00000045"); caja(-250, -70, 500, 136, 68, LIMA); texto("Escribime", 0, 0, 72, TINTA, centro); });
}
// Cada frase se parte en renglones parejos, sin palabras sueltas.
const renglones = frases.flatMap((f) => {
  const partes = Math.ceil(f.texto.length / 25), out = [[]];
  let largo = 0;
  f.texto.split(" ").forEach((p, i) => {
    if (largo + p.length / 2 > (f.texto.length / partes) * out.length && out.at(-1).length) out.push([]);
    out.at(-1).push({ p, at: f.tiempos[i], fin: f.fin });
    largo += p.length + 1;
  });
  return out;
});
function subtitulos(t) {
  const r = renglones.findLast((q) => q[0].at - 0.05 <= t);
  if (!r || t > r[0].fin + 0.3) return;
  c.font = "800 86px Commissioner"; c.textAlign = "left"; c.textBaseline = "middle";
  const anchos = r.map((q) => c.measureText(q.p).width), ancho = anchos.reduce((a, b) => a + b) + 24 * (r.length - 1);
  en(X + 10, 1540, Math.min(1, 840 / ancho) * (0.92 + 0.08 * suave(ramp(t, r[0].at - 0.05, 0.12))), 0, () => {
    let x = -ancho / 2;
    r.forEach((q, i) => {
      c.strokeStyle = "#0C0618"; c.lineWidth = 18; c.strokeText(q.p, x, 0);
      texto(q.p, x, 0, 86, t >= q.at && t < (r[i + 1]?.at ?? Infinity) ? LIMA : "#fff");
      x += anchos[i] + 24;
    });
  });
}

async function dibujar(t, seguido) {
  const toma = tomas.findLast((q) => q.a <= t) ?? tomas[0];
  const img = await cuadro(toma, t, seguido);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  fondo(t, img, toma);
  dibujarAvisos(t);
  telefono(t);
  if (t >= cierre) firma(t);
  nombres.forEach((q) => t < q.b && nombre(t, q));
  subtitulos(t);
}

const base64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.readAsDataURL(blob); });

/** Un cuadro por frase, en una sola imagen, para revisar de un vistazo. */
window.muestra = async () => {
  const hoja = document.createElement("canvas"), col = 6, w = 270, h = 480;
  hoja.width = col * w; hoja.height = Math.ceil(frases.length / col) * h;
  for (const [i, f] of frases.entries()) {
    await dibujar(f.at + (f.fin - f.at) * 0.85);
    hoja.getContext("2d").drawImage(lienzo, (i % col) * w, Math.floor(i / col) * h, w, h);
  }
  return base64(await new Promise((ok) => hoja.toBlob(ok, "image/jpeg", 0.9)));
};

window.video = async (frecuencia) => {
  const pcm = new Int16Array(await (await fetch("/voz")).arrayBuffer());
  const ctx = new OfflineAudioContext(2, Math.ceil(total * 48000), 48000);
  const buffer = ctx.createBuffer(1, pcm.length, frecuencia);
  buffer.copyToChannel(Float32Array.from(pcm, (s) => s / 32768), 0);
  const voz = new AudioBufferSourceNode(ctx, { buffer });
  voz.connect(new DynamicsCompressorNode(ctx, { threshold: -20, ratio: 3 })).connect(ctx.destination);
  voz.start(0);
  const audio = await ctx.startRendering();
  const pico = audio.getChannelData(0).reduce((m, s) => Math.max(m, Math.abs(s)), 0);
  if (pico < 0.1 || pico > 1) throw new Error(`Volumen de la voz fuera de rango: ${pico.toFixed(2)}`);

  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource } = Mediabunny;
  const salida = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  const pistaVideo = new CanvasSource(lienzo, { codec: "avc", bitrate: 8e6 }), pistaAudio = new AudioBufferSource({ codec: "aac", bitrate: 160e3 });
  salida.addVideoTrack(pistaVideo); salida.addAudioTrack(pistaAudio);
  await salida.start();
  await pistaAudio.add(audio); pistaAudio.close();
  for (let i = 0; i < Math.round(total * 30); i++) { await dibujar(i / 30, true); await pistaVideo.add(i / 30, 1 / 30); }
  await salida.finalize();
  return base64(new Blob([salida.target.buffer]));
};
window.listo = true;
