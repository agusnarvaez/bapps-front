/** Reglas y tiempos del short. Funciones puras, para poder testearlas. */

import { TIPOS } from "./short-pantallas.mjs";

/** El cierre es siempre el mismo: quién lo hace y qué hacer. */
export const CIERRE = [
  { texto: "Yo armo estos sistemas, en bapps.", cierre: true },
  { texto: "Escribime y diseñamos el tuyo juntos.", cierre: true },
];
const MAX_LETRAS = 900; // cerca de un minuto y 350 créditos

const palabras = (texto) => texto.split(" ");
const limpia = (palabra) => palabra.toLowerCase().replace(/^[^\p{L}\p{N}]+/u, "");
export const buscar = (texto, en) => palabras(texto).findIndex((palabra) => limpia(palabra).startsWith(en.toLowerCase()));

/** Valida el guion y le suma el cierre. Corta acá, antes de gastar créditos. */
export function prepararFrases({ frases }) {
  if (!frases?.length) throw new Error('El short necesita "frases".');
  frases.forEach((frase, i) => {
    const error = (detalle) => {
      throw new Error(`Frase ${i + 1} del short: ${detalle}`);
    };
    if (!frase.texto) error('falta "texto".');
    if (/[¿¡]/.test(frase.texto)) error('sin signos de apertura en "texto" (si ayudan a la entonación, van en "decir").');
    if (/\s\s|^\s|\s$|\n/.test(frase.texto + (frase.decir ? `|${frase.decir}` : ""))) error("sobran espacios.");
    if (frase.decir && palabras(frase.decir).length !== palabras(frase.texto).length) error('"decir" y "texto" tienen que tener las mismas palabras.');
    if (i === 0 && !frase.clip) error('la primera necesita "clip".');
    if (frase.avisos && frase.pantallas) error('lleva "avisos" o "pantallas", no las dos cosas.');
    if (frase.nombre?.length > 26) error('"nombre" va hasta 26 letras.');
    for (const aviso of frase.avisos ?? []) {
      if (!aviso.nombre || !aviso.texto || aviso.nombre.length > 24 || aviso.texto.length > 32) error('cada aviso lleva "nombre" (hasta 24 letras) y "texto" (hasta 32).');
      if (aviso.marca && !["mensaje", "bien", "mal"].includes(aviso.marca)) error(`no existe la marca "${aviso.marca}".`);
    }
    for (const pantalla of frase.pantallas ?? []) if (!TIPOS.includes(pantalla.tipo)) error(`no existe la pantalla "${pantalla.tipo}". Hay: ${TIPOS.join(", ")}.`);
    for (const { en } of [...(frase.avisos ?? []), ...(frase.pantallas ?? [])]) if (en && buscar(frase.texto, en) < 0) error(`la palabra "${en}" no está en el texto.`);
  });
  const todas = [...frases, ...CIERRE];
  const letras = narracion(todas).length;
  if (letras > MAX_LETRAS) throw new Error(`El short tiene ${letras} letras y el máximo es ${MAX_LETRAS}: acortalo.`);
  return todas;
}

export const narracion = (frases) => frases.map((frase) => frase.decir ?? frase.texto).join("\n\n");

/** Segundo en que empieza cada palabra, según los tiempos por letra que devuelve ElevenLabs. */
export function alinear(frases, { characters, character_start_times_seconds: inicio, character_end_times_seconds: fin }) {
  if (characters.join("") !== narracion(frases)) throw new Error("La voz no coincide con el texto del guion.");
  let desde = 0;
  return frases.map((frase) => {
    const dicho = frase.decir ?? frase.texto;
    const a = desde;
    const b = a + dicho.length;
    desde = b + 2;
    const tiempos = [...dicho].flatMap((_, n) => (n === 0 || dicho[n - 1] === " " ? [inicio[a + n]] : []));
    return { ...frase, at: tiempos[0], tiempos, fin: fin[b - 1] };
  });
}

/** Tiempos aproximados, para ver la muestra antes de pagar la voz. */
export function estimar(frases) {
  const characters = [...narracion(frases)];
  return alinear(frases, {
    characters,
    character_start_times_seconds: characters.map((_, i) => i / 15),
    character_end_times_seconds: characters.map((_, i) => (i + 1) / 15),
  });
}

/**
 * Qué se ve y hasta cuándo. Una frase sin clip, avisos ni pantallas sigue con lo que había.
 * Las listas salen ordenadas por tiempo.
 */
export function armarEscenas(frases, total) {
  const cuando = (frase, en, i) => (en ? frase.tiempos[buscar(frase.texto, en)] : frase.at + i * 0.8);
  const corte = (i, propio) => frases.slice(i + 1).find((f) => f.cierre || (propio === "pantallas" ? f.avisos : f.pantallas) || (f.clip && !f[propio]))?.at ?? total;
  const tomas = frases.flatMap(({ at, clip, desde = 0, foco = 0.5, luz = 1 }) => (clip ? [{ a: at, clip, desde, foco, luz }] : []));
  tomas.forEach((toma, i) => (toma.b = tomas[i + 1]?.a ?? total));
  const avisos = frases.flatMap((f, i) => (f.avisos ?? []).map((aviso, n) => ({ ...aviso, a: cuando(f, aviso.en, n) + (aviso.en ? 0 : 0.2), b: corte(i, "avisos") })));
  const pantallas = frases.flatMap((f, i) => (f.pantallas ?? []).map((_, n) => ({ a: n || f.pantallas[n].en ? cuando(f, f.pantallas[n].en, n) : f.at, b: corte(i, "pantallas") })));
  const nombres = frases.flatMap((f, i) => (f.nombre ? [{ texto: f.nombre, a: f.at + 0.3, b: frases.slice(i + 1).find((g) => g.cierre || g.clip || g.avisos || g.pantallas || g.nombre)?.at ?? total }] : []));
  return { tomas, avisos, pantallas, nombres, cierre: frases.find((f) => f.cierre).at };
}
