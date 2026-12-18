import { getR2 } from "./r2.ts";

// Keep the database path relative to the membership directory. Only ciphertext
// leaves the server for R2, even when the bucket has a public domain.
function objectKey(path: string) {
  if (!/^\d{4}\/[a-f0-9-]{36}\/[a-zA-Z0-9_-]+\.(webp|png|jpg|jpeg|pdf)$/.test(path)) {
    throw new Error("INVALID_MEMBERSHIP_PATH");
  }
  return `membership-applications/${path}.enc`;
}

async function encryptionKey() {
  const hex = Deno.env.get("R2_MEMBERSHIP_KEY") ?? "";
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error("MEMBERSHIP_KEY_NOT_CONFIGURED");
  const bytes = Uint8Array.from(hex.match(/../g)!, (pair) => parseInt(pair, 16));
  return await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const encoder = new TextEncoder();
const ivLength = 12;

export async function putMembershipFile(path: string, bytes: ArrayBuffer) {
  const key = objectKey(path);
  const { client, base } = getR2();
  const iv = crypto.getRandomValues(new Uint8Array(ivLength));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(key) }, await encryptionKey(), bytes,
  );
  // Layout: 12-byte nonce, encrypted bytes, 16-byte authentication tag.
  const payload = new Uint8Array(ivLength + ciphertext.byteLength);
  payload.set(iv);
  payload.set(new Uint8Array(ciphertext), ivLength);

  const response = await client.fetch(`${base}/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/octet-stream", "Cache-Control": "private, no-store", "If-None-Match": "*" },
    body: payload,
  });
  if (!response.ok) throw new Error(`MEMBERSHIP_PUT_${response.status}`);
}

export async function readMembershipFile(path: string) {
  const key = objectKey(path);
  const { client, base } = getR2();
  const response = await client.fetch(`${base}/${key}`);
  if (!response.ok) throw new Error(`MEMBERSHIP_GET_${response.status}`);
  const payload = new Uint8Array(await response.arrayBuffer());
  return await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: payload.subarray(0, ivLength), additionalData: encoder.encode(key) },
    await encryptionKey(),
    payload.subarray(ivLength),
  );
}

export async function removeMembershipFile(path: string) {
  const { client, base } = getR2();
  const response = await client.fetch(`${base}/${objectKey(path)}`, { method: "DELETE" });
  if (!response.ok && response.status !== 404) throw new Error("MEMBERSHIP_REMOVE_FAILED");
}
