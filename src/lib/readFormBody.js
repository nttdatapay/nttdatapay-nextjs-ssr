const MAX_BYTES = 100 * 1024;

/** Reads a urlencoded request body, rejecting anything over 100 KB. */
export async function readFormBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BYTES) {
      throw new Error("Request body too large");
    }
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
}
