/**
 * Pantallas de la app que se ven en el celular del short (HTML de 320x692).
 * [data-boton] y [data-elegida] marcan dónde apoya el dedo antes de pasar a la siguiente.
 */

const esc = (text) => String(text ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);

export const CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { width: 320px; height: 692px; overflow: hidden; font-family: Commissioner; color: #17121F; background: #F7F5FA; font-weight: 500; position: relative; -webkit-font-smoothing: antialiased; }
  .barra { position: absolute; z-index: 3; top: 0; left: 0; right: 0; padding: 13px 24px 0; display: flex; justify-content: space-between; font-size: 14px; font-weight: 700; }
  .barra i { display: flex; gap: 4px; align-items: end; height: 14px; }
  .barra i b { width: 3px; background: currentColor; border-radius: 1px; }
  .barra em { width: 22px; height: 11px; border: 1.5px solid currentColor; border-radius: 4px; padding: 1.5px; margin-left: 4px; }
  .barra em::after { content: ""; display: block; height: 100%; width: 75%; background: currentColor; border-radius: 1.5px; }
  .inicio { position: absolute; bottom: 8px; left: 110px; width: 100px; height: 4px; border-radius: 4px; background: currentColor; opacity: .25; z-index: 4; }
  h1 { font-size: 28px; font-weight: 800; letter-spacing: -.6px; line-height: 1.08; }
  h2 { font-size: 16px; font-weight: 800; margin: 18px 0 9px; letter-spacing: -.2px; }
  .g { color: #776E85; }
  .fuerte { font-weight: 800; }
  .card { background: #fff; border-radius: 18px; box-shadow: 0 1px 2px #1b0f2a0d, 0 8px 20px -12px #1b0f2a2e; }
  .fila { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 0; font-size: 16px; }
  .fila + .fila { border-top: 1px solid #EEEAF3; }
  .fila b { font-weight: 800; text-align: right; }
  .btn { position: absolute; left: 18px; right: 18px; bottom: 26px; height: 58px; border-radius: 18px; background: #8A3DBF; color: #fff; display: grid; place-items: center; font-size: 19px; font-weight: 800; box-shadow: 0 12px 26px -8px #8A3DBF99; }
  .btn.off { background: #E4DEEB; color: #A79FB3; box-shadow: none; }
  .ok { width: 104px; height: 104px; border-radius: 50%; background: #E7FB79; display: grid; place-items: center; margin: 0 auto; }
`;

const barra = (color = "#17121F", hora = "18:02") =>
  `<div class="barra" style="color:${color}"><span>${esc(hora)}</span><i><b style="height:5px"></b><b style="height:8px"></b><b style="height:11px"></b><em></em></i></div><div class="inicio" style="color:${color}"></div>`;
const tilde = (size, color = "#17121F", width = 3) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const boton = (texto, activo = true) => (texto ? `<div class="btn ${activo ? "" : "off"}" data-boton>${esc(texto)}</div>` : "");
const COLORES = ["#C98DF0", "#FF9A6B", "#7CC6FF", "#8EDB9F"];

const PANTALLAS = {
  // Elegir una opción: horario, producto, talle. Repetida con "elegida", se ve el toque.
  elegir: ({ negocio, detalle, item, itemDetalle, precio, titulo, opciones, elegida, boton: texto }, foto) => `${barra("#fff")}<main>
    <div style="height:186px;background:linear-gradient(#0000 25%,#0e0816e6),url(${foto}) 50% 30%/cover;color:#fff;padding:0 18px 26px;display:flex;flex-direction:column;justify-content:flex-end"><h1 style="font-size:25px">${esc(negocio)}</h1><div style="font-size:14px;margin-top:5px;opacity:.9">${esc(detalle)}</div></div>
    <div style="padding:0 18px">${item ? `<div class="card" style="margin-top:-14px;padding:13px 15px;display:flex;justify-content:space-between;align-items:center;gap:10px;position:relative"><div><b class="fuerte" style="font-size:17px">${esc(item)}</b><div class="g" style="font-size:14px;margin-top:2px">${esc(itemDetalle)}</div></div><b class="fuerte" style="font-size:18px;white-space:nowrap">${esc(precio)}</b></div>` : ""}
    <h2>${esc(titulo)}</h2><div style="display:grid;grid-template-columns:repeat(${Math.max(...opciones.map((o) => o.length)) > 8 ? 2 : 3},1fr);gap:8px">${opciones
      .map((opcion) => `<div class="card fuerte" ${opcion === elegida ? "data-elegida" : ""} style="text-align:center;padding:13px 4px;border-radius:14px;font-size:17px;${opcion === elegida ? "background:#E7FB79;box-shadow:0 0 0 2.5px #17121F" : ""}">${esc(opcion)}</div>`)
      .join("")}</div></div></main>${boton(texto, Boolean(elegida))}`,

  // Confirmación con tilde y resumen.
  listo: ({ titulo, detalle, filas = [], boton: texto }) => `${barra()}<main style="padding:112px 22px 0;text-align:center"><div class="ok">${tilde(60)}</div><h1 style="margin-top:24px">${esc(titulo)}</h1><div class="g" style="font-size:17px;margin-top:8px;line-height:1.35">${esc(detalle)}</div>
    ${filas.length ? `<div class="card" style="margin-top:28px;padding:6px 18px;text-align:left">${filas.map(([a, b]) => `<div class="fila"><span class="g">${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div>` : ""}</main>${boton(texto)}`,

  // Celular bloqueado al que le llega un mensaje. Sin "texto", todavía no llegó; con "respuesta", ya contestó.
  mensaje: ({ hora, fecha, negocio, texto, botones = [], respuesta }, foto) => `<div style="position:absolute;inset:0;background:radial-gradient(120% 70% at 85% 8%,#C98DF0,#0000 60%),radial-gradient(110% 60% at 0 100%,#ff9a6bcc,#0000 62%),linear-gradient(160deg,#6b2fa0,#1c1030)"></div>${barra("#fff", "")}<main style="position:relative;padding:74px 12px 0">
    <div style="color:#fff;text-align:center"><div style="font-size:17px;font-weight:700">${esc(fecha)}</div><div class="fuerte" style="font-size:84px;letter-spacing:-4px;line-height:1">${esc(hora)}</div></div>
    ${texto ? `<div style="margin-top:60px;background:#ffffffee;border-radius:24px;padding:16px;box-shadow:0 20px 40px -16px #0008"><div style="display:flex;gap:11px;align-items:center"><div style="width:42px;height:42px;border-radius:12px;background:url(${foto}) 50% 30%/cover"></div><div class="fuerte" style="flex:1;font-size:17px">${esc(negocio)}</div><span class="g" style="font-size:13px">ahora</span></div><div style="font-size:18px;line-height:1.35;margin:12px 0 ${respuesta || botones.length ? 14 : 2}px">${esc(texto)}</div>
      ${respuesta ? `<div class="fuerte" style="background:#E7FB79;border-radius:14px;padding:12px 0;font-size:17px;display:flex;justify-content:center;gap:8px;align-items:center">${tilde(22)} ${esc(respuesta)}</div>` : `<div class="fuerte" style="display:flex;gap:8px;font-size:17px;text-align:center">${botones.map((b, i) => `<div ${i ? "" : "data-boton"} style="flex:1;${i ? "background:#ECE7F2" : "background:#8A3DBF;color:#fff"};border-radius:14px;padding:13px 4px">${esc(b)}</div>`).join("")}</div>`}</div>` : ""}</main>`,

  // Pagar algo.
  pago: ({ titulo, detalle, concepto, monto, nota, medios = ["Billetera virtual", "Tarjeta", "Transferencia"], boton: texto }) => `${barra()}<main style="padding:62px 18px 0"><h1>${esc(titulo)}</h1><div class="g" style="font-size:16px;margin-top:6px">${esc(detalle)}</div>
    <div style="margin-top:18px;border-radius:24px;padding:20px;color:#fff;background:radial-gradient(120% 120% at 100% 0,#C98DF0,#0000 55%),#6b2fa0"><div style="font-size:15px;opacity:.9">${esc(concepto)}</div><div class="fuerte" style="font-size:46px;letter-spacing:-2px;margin-top:20px">${esc(monto)}</div><div style="font-size:15px;opacity:.9">${esc(nota)}</div></div>
    <h2>Cómo pagás?</h2><div class="card" style="padding:2px 16px">${medios.map((medio, i) => `<div class="fila" style="font-size:17px;font-weight:700">${esc(medio)}<span style="width:24px;height:24px;border-radius:50%;border:${i ? "2px solid #D5CDDF" : "7px solid #8A3DBF"}"></span></div>`).join("")}</div></main>${boton(texto)}`,

  // Lo que ve el dueño: dos números y una lista de [nombre, detalle, estado, está bien?].
  panel: ({ negocio, titulo, numeros = [], subtitulo, lista = [], boton: texto }) => `${barra()}<main style="padding:58px 18px 0"><div class="g" style="font-size:15px">${esc(negocio)}</div><h1 style="margin-top:2px">${esc(titulo)}</h1>
    <div style="display:flex;gap:9px;margin-top:16px">${numeros.map(([nombre, valor], i) => `<div style="flex:${i ? 1 : 1.35};border-radius:20px;padding:15px;${i ? "background:#E7FB79" : "background:#17121F;color:#fff"}"><div style="font-size:14px;opacity:.8">${esc(nombre)}</div><div class="fuerte" style="font-size:${String(valor).length > 8 ? 23 : 29}px;letter-spacing:-1px;margin-top:6px;white-space:nowrap">${esc(valor)}</div></div>`).join("")}</div>
    <h2>${esc(subtitulo)}</h2>${lista
      .map(([nombre, detalle, estado, bien], i) => `<div class="card" style="display:flex;align-items:center;gap:12px;padding:12px 13px;margin-bottom:9px"><div class="fuerte" style="flex:none;width:46px;height:46px;border-radius:15px;background:${COLORES[i % 4]};display:grid;place-items:center;font-size:20px">${esc(nombre[0])}</div><div style="flex:1;min-width:0"><b class="fuerte" style="font-size:17px">${esc(nombre)}</b><div class="g" style="font-size:14px">${esc(detalle)}</div></div>${estado ? `<div class="fuerte" style="font-size:15px;border-radius:11px;padding:8px 11px;display:flex;gap:4px;align-items:center;white-space:nowrap;${bien ? "background:#D6F5DF;color:#12693A" : "background:#FFE9D6;color:#A34A00"}">${bien ? tilde(16, "#12693A", 4) : ""}${esc(estado)}</div>` : ""}</div>`)
      .join("")}</main>${boton(texto)}`,
};

export const TIPOS = Object.keys(PANTALLAS);
export const pantallaHtml = (pantalla, foto) => PANTALLAS[pantalla.tipo](pantalla, foto);
