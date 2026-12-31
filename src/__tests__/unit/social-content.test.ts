import { describe, expect, it } from "vitest";
import { buildCaptions, buildSlides, captionsFromScript, clip, extractSections, pendingPosts, pickFile, socialPosts } from "../../../scripts/social/content.mjs";
import { armarEscenas, estimar, prepararFrases } from "../../../scripts/social/short-guion.mjs";

const block = (style: string, text: string, extra = {}) => ({
  _type: "block",
  style,
  children: [{ text }],
  ...extra,
});

const post = {
  slug: "nota-demo",
  title: "Título de la nota",
  excerpt: "Bajada de la nota.",
  tags: ["sistema de gestión", "pymes"],
  content: [
    block("normal", "Intro que no pertenece a ninguna sección."),
    block("h2", "Primera sección"),
    block("normal", "Primer párrafo."),
    block("normal", "Segundo párrafo, que no se usa."),
    block("h2", "Sección sin texto"),
    block("h2", "Sección con lista"),
    block("normal", "Ítem de lista", { listItem: "bullet" }),
    block("normal", "Párrafo después de la lista."),
    { _type: "image" },
  ],
};

describe("contenido de redes", () => {
  it("toma cada H2 con su primer párrafo y descarta secciones vacías", () => {
    expect(extractSections(post.content)).toEqual([
      { heading: "Primera sección", body: "Primer párrafo.", items: [] },
      { heading: "Sección con lista", body: "Párrafo después de la lista.", items: [] },
    ]);
  });

  it("suma los ítems cuando el párrafo presenta una lista", () => {
    const sections = extractSections([
      block("h2", "Hacé la cuenta"),
      block("normal", "El número asusta:"),
      ...["Uno", "Dos", "Tres", "Cuatro"].map((text) => block("normal", text, { listItem: "bullet" })),
      block("normal", "Cierre."),
      block("normal", "Lista ajena", { listItem: "bullet" }),
    ]);
    expect(sections).toEqual([{ heading: "Hacé la cuenta", body: "El número asusta:", items: ["Uno", "Dos", "Tres"] }]);
  });

  it("corta el texto largo en el final de una oración", () => {
    const text = `${"Una oración corta. ".repeat(20)}`.trim();
    const clipped = clip(text, 100);
    expect(clipped.length).toBeLessThanOrEqual(100);
    expect(clipped.endsWith(".")).toBe(true);
  });

  it("arma portada, una placa por sección y cierre", () => {
    const slides = buildSlides(post);
    expect(slides.map((slide: { kind: string }) => slide.kind)).toEqual(["cover", "section", "section", "cta"]);
    expect(slides[0]).toMatchObject({ kicker: "sistema de gestión", title: "Título de la nota" });
    expect(slides[1]).toMatchObject({ number: "01", heading: "Primera sección" });
  });

  it("arma los textos con link en LinkedIn y hashtags sin acentos ni espacios", () => {
    const captions = buildCaptions(post);
    expect(captions.linkedin).toContain("https://bapps.com.ar/es/blog/nota-demo");
    expect(captions.linkedin).toContain("→ Primera sección");
    expect(captions.instagram).toContain("#sistemadegestion #pymes #bapps");
    expect(captions.instagram).not.toContain("https://");
  });

  it("pone el UTM de cada red y saca los signos de apertura en los textos del guion", () => {
    const captions = captionsFromScript("nota-demo", { facebook: "¿Vendiste más? {link}", tiktok: "¡Hola!" });
    expect(captions).toEqual({
      facebook:
        "Vendiste más? https://bapps.com.ar/es/blog/nota-demo/?utm_source=facebook&utm_medium=social&utm_campaign=nota-demo",
      tiktok: "Hola!",
    });
  });

  it("elige el clip más liviano con 1080 de lado menor, salteando los tamaños que faltan", () => {
    const file = (width: number, height: number, url = "clip.mp4") => ({ width, height, url });
    expect(pickFile([file(3840, 2160), file(1920, 1080), file(1280, 720)])).toEqual(file(1920, 1080));
    expect(pickFile([file(1080, 1920, ""), file(720, 1280), file(540, 960)])).toEqual(file(720, 1280));
  });

  const note = {
    title: "Nota",
    redes: { video: "v.mp4", textoVideo: "tt", vozIA: true, placas: ["1.jpg", "2.jpg"], textoInstagram: "ig", textoFacebook: "fb" },
  };
  const now = new Date("2027-01-05T01:30:00Z"); // lunes 4, 22:30 en Argentina

  it("publica el video ya y las placas al otro día a las 12", () => {
    expect(pendingPosts(note, {}, now).map(({ key, input }) => [key, input.mode, input.dueAt])).toEqual([
      ["instagram_reel", "shareNow", undefined],
      ["facebook_reel", "shareNow", undefined],
      ["tiktok_video", "shareNow", undefined],
      ["instagram_carrusel", "customScheduled", "2027-01-05T15:00:00.000Z"],
      ["facebook_carrusel", "customScheduled", "2027-01-05T15:00:00.000Z"],
    ]);
    const soloPlacas = { ...note, redes: { ...note.redes, video: null } };
    expect(pendingPosts(soloPlacas, {}, now).map(({ input }) => input.mode)).toEqual(["shareNow", "shareNow"]);
  });

  it("no publica dos veces: sólo reintenta lo que Buffer rechazó", () => {
    const estados = { instagram_reel: "publicado", facebook_reel: "dudoso", tiktok_video: "error", instagram_carrusel: "enviando", facebook_carrusel: "rechazado" };
    const sent = Object.fromEntries(Object.entries(estados).map(([key, estado]) => [key, { estado }]));
    expect(pendingPosts(note, sent, now).map(({ key }) => key)).toEqual(["tiktok_video"]);
  });

  it("no manda nada si faltan las piezas o su texto", () => {
    expect(pendingPosts({ title: "Nota", redes: { video: "v.mp4", placas: ["1.jpg"] } }, {}, now)).toEqual([]);
    expect(pendingPosts({ title: "Nota", redes: { placas: null, textoInstagram: "ig" } }, {}, now)).toEqual([]);
  });

  it("avisa que la voz es generada con IA", () => {
    const metadata = Object.fromEntries(socialPosts(note).map(({ key, input }) => [key, input.metadata]));
    expect(metadata.tiktok_video.tiktok).toEqual({ isBrandOrganic: true, isAiGenerated: true });
    expect(metadata.instagram_reel.instagram.isAiGenerated).toBe(true);
  });
});

describe("short narrado", () => {
  const aviso = { nombre: "Juli", texto: "Estás?" };
  const pantalla = { tipo: "listo", titulo: "Listo" };
  const frases = [
    { texto: "Hola, qué tal?", decir: "¿Hola, qué tal?", clip: 1, avisos: [aviso] },
    { texto: "Entran y listo.", clip: 2, pantallas: [pantalla, { ...pantalla, en: "listo" }] },
    { texto: "Eso es una agenda.", nombre: "Agenda" },
    { texto: "Y sigue.", clip: 3 },
  ];

  it("suma el cierre y rechaza guiones que saldrían mal antes de pagar la voz", () => {
    expect(prepararFrases({ frases })).toHaveLength(6);
    const falla = (cambio: object) => () => prepararFrases({ frases: [{ ...frases[0], ...cambio }] });
    expect(falla({ clip: undefined })).toThrow("clip");
    expect(falla({ texto: "¿Hola?" })).toThrow("apertura");
    expect(falla({ decir: "Hola" })).toThrow("mismas palabras");
    expect(falla({ pantallas: [pantalla] })).toThrow("no las dos");
    expect(falla({ avisos: [{ ...aviso, en: "chau" }] })).toThrow("chau");
    expect(falla({ texto: "a".repeat(900), decir: undefined })).toThrow("máximo");
  });

  it("ubica cada palabra y mantiene la pantalla hasta que cambia la toma", () => {
    const medidas = estimar(prepararFrases({ frases }));
    expect(medidas[0].tiempos).toHaveLength(3);
    expect(medidas[1].at).toBeCloseTo("¿Hola, qué tal?\n\n".length / 15);
    const { tomas, avisos, pantallas, nombres, cierre } = armarEscenas(medidas, 60);
    expect(tomas.map((toma: { b: number }) => toma.b)).toEqual([medidas[1].at, medidas[3].at, 60]);
    expect(avisos[0].b).toBe(medidas[1].at);
    expect(pantallas.map((p: { a: number }) => p.a)).toEqual([medidas[1].at, medidas[1].tiempos[2]]);
    expect(pantallas[1].b).toBe(medidas[3].at);
    expect(nombres[0].b).toBe(medidas[3].at);
    expect(cierre).toBe(medidas[4].at);
  });
});
