/** Lo mínimo de la API de Buffer: canales, subida de archivos, crear un posteo y ver cómo salió. */

const key = process.env.BUFFER_API_KEY;

export async function buffer(query, variables = {}) {
  const response = await fetch("https://api.buffer.com", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.errors?.length) {
    const detail = body.errors?.map((error) => error.message).join("; ") || response.statusText;
    const error = new Error(`Buffer respondió ${response.status}: ${detail}`);
    error.rejected = response.status < 500; // con un 5xx no se sabe si llegó a crear el posteo
    throw error;
  }
  return body.data;
}

export async function getChannels() {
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
export async function upload(bytes, filename, organizationId) {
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

export async function createPost(input) {
  const { createPost: result } = await buffer(
    `mutation ($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess { post { id } }
        ... on MutationError { message }
      }
    }`,
    { input }
  );
  if (result.post) return result.post.id;
  throw Object.assign(new Error(result.message ?? "Buffer no creó el posteo"), { rejected: true });
}

export async function getPost(id) {
  const { post } = await buffer(`query ($id: PostId!) { post(input: { id: $id }) { status externalLink error { message } } }`, { id });
  return post;
}
