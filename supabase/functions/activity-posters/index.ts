import { serveAdmin, uuid } from "../_shared/admin.ts";
import { getR2 } from "../_shared/r2.ts";

serveAdmin(async ({ body, supabase, json, fail }) => {
  if (typeof body.activityId !== "string" || !uuid.test(body.activityId)) return fail("INVALID_ACTIVITY", 400);
  const { client: r2, base } = getR2();
  const prefix = Deno.env.get("R2_ACTIVITY_PREFIX") ?? "activities";
  const expires = Number(Deno.env.get("R2_SIGNED_URL_EXPIRY") ?? 300);
  const maxBytes = Number(Deno.env.get("R2_POSTER_MAX_SIZE_KB") ?? 1024) * 1024;
  if (!/^[a-z0-9_-]+$/.test(prefix)
    || !Number.isSafeInteger(expires) || expires < 1 || expires > 604800
    || !Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    return fail("R2_NOT_CONFIGURED", 503);
  }

  const directory = `${prefix}/${body.activityId}/`;

  if (body.action === "sign") {
    if ((body.language !== "zh" && body.language !== "en") ||
      typeof body.size !== "number" || !Number.isSafeInteger(body.size) || body.size < 1 || body.size > maxBytes) {
      return fail("INVALID_POSTER", 400);
    }
    const path = `${directory}poster-${body.language}-${crypto.randomUUID()}.webp`;
    // The browser supplies Content-Length automatically for a Blob PUT.
    const signed = await r2.sign(`${base}/${path}?X-Amz-Expires=${expires}`, {
      method: "PUT",
      headers: { "Content-Type": "image/webp", "Content-Length": String(body.size) },
      aws: { signQuery: true, allHeaders: true },
    });
    return json({ path, uploadUrl: signed.url });
  }

  if (body.action === "remove") {
    const path = body.path;
    if (typeof path !== "string" || !path.startsWith(directory)) return fail("INVALID_PATH", 400);
    const filename = /^poster-(zh|en)-([0-9a-f-]+)\.webp$/.exec(path.slice(directory.length));
    if (!filename || !uuid.test(filename[2])) return fail("INVALID_PATH", 400);

    // A timed-out database write may actually have committed. Never remove a live poster.
    const { data, error } = await supabase.from("activities").select("id")
      .or(`poster_path.eq.${path},poster_path_en.eq.${path}`).limit(1);
    if (error) return fail("REFERENCE_CHECK_FAILED", 500);
    if (data.length) return fail("POSTER_IN_USE", 409);

    const response = await r2.fetch(`${base}/${path}`, { method: "DELETE" });
    if (!response.ok && response.status !== 404) return fail("REMOVE_FAILED", 502);
    return json({ removed: true });
  }
  return fail("INVALID_ACTION", 400);
});
