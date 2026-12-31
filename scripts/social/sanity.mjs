/** Lo mínimo de la API de Sanity, sin dependencias: publicar.mjs corre en el CI sin instalar nada. */

const API = "https://e0j2vmjw.api.sanity.io/v2025-02-19";
const DATASET = "production";

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${process.env.SANITY_KEY_BAPPS_UPLOAD}`, ...options.headers },
  });
  if (!response.ok) throw new Error(`Sanity respondió ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return response.json();
}

export async function query(groq, params = {}, perspective = "published") {
  const search = new URLSearchParams({ query: groq, perspective });
  for (const [name, value] of Object.entries(params)) search.set(`$${name}`, JSON.stringify(value));
  return (await request(`/data/query/${DATASET}?${search}`)).result;
}

export const getDoc = async (id) => (await request(`/data/doc/${DATASET}/${id}`)).documents[0];

export const mutate = (mutations, { dryRun = false } = {}) =>
  request(`/data/mutate/${DATASET}?dryRun=${dryRun}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mutations }),
  });

/** kind: "images" o "files". El mismo archivo subido dos veces devuelve el mismo id. */
export const uploadAsset = async (kind, bytes, filename, type) =>
  (await request(`/assets/${kind}/${DATASET}?${new URLSearchParams({ filename })}`, { method: "POST", headers: { "Content-Type": type }, body: bytes })).document._id;

/** Qué se mandó de cada nota. Va como borrador porque Sanity no avisa sus cambios: no dispara otro deploy. */
export const sentId = (noteId) => `drafts.redes-envio-${noteId}`;
