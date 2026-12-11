import { invitationForGuests, sanitizeInvitation, type InvitationConfig } from "./invitation-config";

/** Guest links look like https://site/#i=1.<payload>; the fragment never reaches a server. */
export const SHARE_KEY = "i";
const MAX_DECODED_BYTES = 200_000;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function pipeThrough(
  bytes: Uint8Array<ArrayBuffer>,
  stream: { readable: ReadableStream<Uint8Array>; writable: WritableStream<BufferSource> },
): Promise<Uint8Array<ArrayBuffer>> {
  const writer = stream.writable.getWriter();
  void writer
    .write(bytes)
    .then(() => writer.close())
    .catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_DECODED_BYTES) throw new Error("Invitation link is too large");
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/** Text-only config -> compact URL-safe string. Music files are never included, only text. */
export async function encodeInvitation(config: InvitationConfig): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(invitationForGuests(config)));
  if (typeof CompressionStream !== "undefined") {
    try {
      return `1.${toBase64Url(await pipeThrough(bytes, new CompressionStream("deflate-raw")))}`;
    } catch {
      // fall through to the uncompressed form
    }
  }
  return `0.${toBase64Url(bytes)}`;
}

export async function decodeInvitation(payload: string): Promise<InvitationConfig | null> {
  try {
    const dot = payload.indexOf(".");
    const kind = payload.slice(0, dot);
    const body = payload.slice(dot + 1);
    if (dot < 1 || !/^[A-Za-z0-9_-]+$/.test(body) || body.length > MAX_DECODED_BYTES) return null;
    let bytes = fromBase64Url(body);
    if (kind === "1") bytes = await pipeThrough(bytes, new DecompressionStream("deflate-raw"));
    else if (kind !== "0") return null;
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof parsed !== "object" || parsed === null) return null;
    return invitationForGuests(sanitizeInvitation(parsed));
  } catch {
    return null;
  }
}

/** Reads the payload out of a location hash such as "#i=1.abc". */
export function readSharePayload(hash: string): string | null {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get(SHARE_KEY);
  return value && value.length > 2 ? value : null;
}
