/**
 * Arma el contenido de redes a partir de una nota del blog (documento de Sanity).
 * Funciones puras: sin red ni disco, para poder testearlas.
 *
 * Es el plan B: si social-out/<slug>/guion.json existe, mandan sus placas,
 * textos y escenas de video (ver generate.mjs).
 */

const SITE = "https://bapps.com.ar";
const MAX_SECTIONS = 6;
const MAX_BODY = 230;

/** En redes no van signos de apertura. */
const sinApertura = (text = "") => text.replace(/[¿¡]/g, "");

const blockText = (block) =>
  sinApertura(
    (block.children ?? [])
      .map((child) => child.text ?? "")
      .join("")
      .trim()
  );

/** Corta en el final de una oración; si no entra ninguna, en una palabra. */
export function clip(text, max = MAX_BODY) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  if (sentenceEnd > max * 0.4) return cut.slice(0, sentenceEnd + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

const MAX_ITEMS = 3;
const MAX_ITEM = 150;

/**
 * Cada H2 con el primer párrafo que le sigue. Si ese párrafo presenta una lista
 * (termina en ":"), se suman sus primeros ítems: sin ellos la placa queda trunca.
 */
export function extractSections(content = []) {
  const sections = [];
  for (const block of content) {
    if (block._type !== "block") continue;
    const text = blockText(block);
    if (!text) continue;
    const current = sections[sections.length - 1];
    if (block.style === "h2") {
      sections.push({ heading: text, body: "", items: [], open: true });
    } else if (!current || block.style !== "normal") {
      continue;
    } else if (block.listItem) {
      if (current.open && current.body.endsWith(":") && current.items.length < MAX_ITEMS) {
        current.items.push(clip(text, MAX_ITEM));
      }
    } else if (!current.body) {
      current.body = clip(text);
    } else {
      current.open = false; // otro párrafo: la lista que venga ya no es de la bajada
    }
  }
  return sections
    .filter((section) => section.body)
    .slice(0, MAX_SECTIONS)
    // Sin ítems, una bajada que termina en ":" promete algo que la placa no muestra.
    .map(({ heading, body, items }) => ({
      heading,
      body: !items.length && body.endsWith(":") ? `${body.slice(0, -1)}.` : body,
      items,
    }));
}

export const postUrl = (slug) => `${SITE}/es/blog/${slug}/`;

/** Link de la nota con UTM, para que GA4 separe cada red. */
export const trackedUrl = (slug, network) =>
  `${postUrl(slug)}?${new URLSearchParams({ utm_source: network, utm_medium: "social", utm_campaign: slug })}`;

export const NETWORKS = ["instagram", "facebook", "linkedin", "tiktok"];

/** Textos del guion: {link} se reemplaza por el link con UTM de cada red. */
export function captionsFromScript(slug, texts) {
  return Object.fromEntries(
    NETWORKS.filter((network) => texts[network]).map((network) => [
      network,
      sinApertura(texts[network]).replaceAll("{link}", trackedUrl(slug, network)),
    ])
  );
}

/**
 * Los posteos de una nota, a partir de lo que quedó guardado en el admin (campo `redes` de Sanity).
 * En `assets`, `id` es la URL del archivo: publicar.mjs la cambia por el id que devuelve Buffer.
 * El título va como texto alternativo de las placas. LinkedIn no se publica: se copia a mano.
 */
export function socialPosts({ title, redes }) {
  const { video, textoVideo, vozIA, textoInstagram, textoFacebook } = redes;
  const placas = (redes.placas ?? []).filter(Boolean);
  const post = (service, format, text, assets, metadata) => ({
    key: `${service}_${format}`,
    service,
    format,
    input: { schedulingType: "automatic", text, assets, metadata: { [service]: metadata } },
  });
  const carousel = placas.map((id, i) => ({ image: { id, metadata: { altText: `${title} (placa ${i + 1} de ${placas.length})` } } }));
  // La tapa sale del segundo 2,8: ahí la primera escena ya mostró el remate.
  const clip = [{ video: { id: video, metadata: { thumbnailOffset: 2800 } } }];
  // TikTok e Instagram piden avisar cuando la voz es generada con IA. Facebook no tiene ese campo.
  const ai = vozIA && { isAiGenerated: true };
  return [
    ...(video && textoVideo
      ? [
          post("instagram", "reel", textoVideo, clip, { type: "reel", shouldShareToFeed: true, ...ai }),
          post("facebook", "reel", textoVideo, clip, { type: "reel" }),
          // isBrandOrganic: TikTok pide avisar cuando alguien promociona su propio negocio.
          post("tiktok", "video", textoVideo, clip, { isBrandOrganic: true, ...ai }),
        ]
      : []),
    ...(placas.length && textoInstagram ? [post("instagram", "carrusel", textoInstagram, carousel, { type: "post", shouldShareToFeed: true })] : []),
    ...(placas.length && textoFacebook ? [post("facebook", "carrusel", textoFacebook, carousel, { type: "post" })] : []),
  ];
}

/** Mañana a las 12 de Argentina (UTC-3 todo el año). */
export function tomorrowNoon(now) {
  const local = new Date(now.getTime() - 3 * 3600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1, 15)).toISOString();
}

/**
 * Lo que falta mandar. El video sale ya y las placas al otro día; sin video, las placas salen ya.
 * Sólo se reintenta lo que Buffer rechazó: ante la duda no se repite, para no publicar dos veces.
 */
export function pendingPosts(note, sent = {}, now = new Date()) {
  const posts = socialPosts(note);
  const hasVideo = posts.some((post) => post.format !== "carrusel");
  return posts
    .filter(({ key }) => !sent[key] || sent[key].estado === "error")
    .map((post) => ({
      ...post,
      input: { ...post.input, ...(hasVideo && post.format === "carrusel" ? { mode: "customScheduled", dueAt: tomorrowNoon(now) } : { mode: "shareNow" }) },
    }));
}

export function buildSlides(post) {
  const sections = extractSections(post.content);
  return [
    { kind: "cover", kicker: post.tags?.[0] ?? "blog", title: sinApertura(post.title) },
    ...sections.map((section, i) => ({
      kind: "section",
      number: String(i + 1).padStart(2, "0"),
      heading: section.heading,
      body: section.body,
      items: section.items,
    })),
    { kind: "cta", title: "Leé la nota completa", body: "Está en el link del perfil.", contact: "WhatsApp 11 6103-7090" },
  ];
}

const hashtag = (tag) =>
  `#${tag
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase()}`;

export function buildCaptions(post) {
  const sections = extractSections(post.content);
  const tags = [...new Set((post.tags ?? []).map(hashtag))].filter((tag) => tag.length > 1);
  const excerpt = sinApertura(post.excerpt);
  const points = sections
    .slice(0, 4)
    .map((section) => `→ ${section.heading}`)
    .join("\n");

  return {
    // LinkedIn muestra ~3 líneas antes del "ver más": título y bajada van primero.
    linkedin: [sinApertura(post.title), excerpt, `En la nota:\n${points}`, `Nota completa: ${trackedUrl(post.slug, "linkedin")}`, tags.slice(0, 3).join(" ")]
      .filter(Boolean)
      .join("\n\n"),
    // Instagram no hace clic en links del texto: se manda a la bio.
    facebook: [excerpt, `Nota completa: ${trackedUrl(post.slug, "facebook")}`].filter(Boolean).join("\n\n"),
    instagram: [excerpt, "Deslizá para ver el detalle 👉", "Nota completa en el link de la bio.", [...tags, "#bapps"].join(" ")]
      .filter(Boolean)
      .join("\n\n"),
  };
}

/** El archivo más chico con 1080 de lado menor; si no hay, el más grande. Pixabay manda la url vacía si falta un tamaño. */
export function pickFile(files) {
  const side = (file) => Math.min(file.width, file.height);
  const available = files.filter((file) => file.url).sort((a, b) => side(a) - side(b));
  return available.find((file) => side(file) >= 1080) ?? available.at(-1);
}
