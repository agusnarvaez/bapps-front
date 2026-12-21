/** HTML de una placa del carrusel (1080x1350) y de las escenas del video (1080x1920). */

const escape = (text) =>
  String(text).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);

// El título de portada va de 14 a 110 caracteres: el cuerpo se achica para que entre.
const coverSize = (length) => (length > 90 ? 84 : length > 60 ? 98 : 124);
const headingSize = (length) => (length > 60 ? 64 : 80);

export const FONT = `<link href="https://fonts.googleapis.com/css2?family=Commissioner:wght@400;600;700;800&display=swap" rel="stylesheet">`;

export const CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { background: #0A0A0F; color: #EDEDED; font-family: "Commissioner", system-ui, sans-serif; overflow: hidden; }
  h1 { font-weight: 800; line-height: 1.06; letter-spacing: -.025em; text-wrap: balance; }
  .kicker { color: #E7FB79; font-size: 34px; font-weight: 700; margin-bottom: 36px; }
  .number { color: #AD60E1; font-size: 150px; font-weight: 800; letter-spacing: -.04em; line-height: 1; margin-bottom: 28px; }
  .body { color: #B9B9C6; font-size: 44px; line-height: 1.38; margin-top: 40px; text-wrap: pretty; }
  ul { list-style: none; padding: 0; margin-top: 44px; }
  li { font-size: 36px; line-height: 1.3; padding: 22px 0; border-top: 2px solid #2A2A36; color: #B9B9C6; }
  li b { display: block; color: #EDEDED; font-size: 44px; font-weight: 700; }
  .fila { display: flex; justify-content: space-between; align-items: baseline; gap: 32px; padding: 34px 0; border-top: 2px solid #2A2A36; font-size: 44px; color: #B9B9C6; }
  .fila b { color: #EDEDED; font-size: 60px; font-weight: 800; letter-spacing: -.02em; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .fila.total { border-top: 6px solid #E7FB79; color: #EDEDED; font-weight: 700; }
  .fila.total b { color: #E7FB79; font-size: 92px; }
  .filas { margin-top: 56px; }
  .dato { color: #E7FB79; font-size: 400px; font-weight: 800; letter-spacing: -.06em; line-height: .9; }
  .contact { display: inline-block; margin-top: 56px; padding: 24px 44px; border-radius: 999px; background: #E7FB79; color: #0A0A0F; font-size: 42px; font-weight: 800; }
`;

const PLACA = `
  body { width: 1080px; height: 1350px; padding: 96px 88px 80px; display: flex; flex-direction: column; }
  main { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; }
  main > ul, main > .filas { align-self: stretch; }
  footer { display: flex; justify-content: space-between; align-items: center; color: #8A8A9A; font-size: 30px; font-weight: 600; }
  footer img { height: 62px; }
`;

const item = (entry) =>
  typeof entry === "string" ? `<li class="a">${escape(entry)}</li>` : `<li class="a"><b>${escape(entry.title)}</b>${escape(entry.text ?? "")}</li>`;

/** Contenido de una placa o escena. La clase "a" marca lo que entra de a uno en el video. */
export function slideBody(slide) {
  const title = (size) => `<h1 class="a" style="font-size:${size}px">${escape(slide.title ?? slide.heading)}</h1>`;
  const text = slide.body ? `<p class="body a"${slide.items?.length || slide.rows ? "" : ' style="font-size:52px"'}>${escape(slide.body)}</p>` : "";
  // Sin lista ni cuenta sobra lugar: título y texto van más grandes.
  const sparse = !slide.items?.length && !slide.rows;
  const size = headingSize((slide.title ?? slide.heading ?? "").length) + (sparse ? 24 : 0);
  switch (slide.kind) {
    case "cover":
      return `${slide.kicker ? `<p class="kicker a">${escape(slide.kicker)}</p>` : ""}${title(coverSize(slide.title.length))}
        ${slide.punch ? `<h1 class="a" style="font-size:${coverSize(slide.title.length)}px;color:#E7FB79;margin-top:.25em">${escape(slide.punch)}</h1>` : ""}`;
    case "cuenta": // filas [concepto, monto]; la última es el resultado
      return `${title(size)}<div class="filas">${slide.rows
        .map(([label, amount], i) => `<div class="fila a${i === slide.rows.length - 1 ? " total" : ""}"><span>${escape(label)}</span><b>${escape(amount)}</b></div>`)
        .join("")}</div>${text}`;
    case "dato":
      return `<p class="dato a">${escape(slide.value)}</p>${title(size)}${text}`;
    case "cta":
      return `${title(100)}${text}${slide.contact ? `<p class="contact a">${escape(slide.contact)}</p>` : ""}`;
    default:
      return `${slide.number ? `<p class="number a">${escape(slide.number)}</p>` : ""}${title(size)}${text}
        ${slide.items?.length ? `<ul>${slide.items.map(item).join("")}</ul>` : ""}`;
  }
}

export function slideHtml(slide, index, total, logoDataUrl) {
  const hint = index === 0 ? "Deslizá →" : index === total - 1 ? "bapps.com.ar" : `${index + 1} / ${total}`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">${FONT}<style>${CSS}${PLACA}</style></head>
    <body><main>${slideBody(slide)}</main>
    <footer><img src="${logoDataUrl}" alt="bapps"><span>${hint}</span></footer></body></html>`;
}
