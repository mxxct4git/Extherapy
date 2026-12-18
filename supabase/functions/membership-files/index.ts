import { serveAdmin, uuid } from "../_shared/admin.ts";
import { readMembershipFile } from "../_shared/membershipFiles.ts";

serveAdmin(async ({ body, supabase, headers, fail }) => {
  const { applicationId, kind } = body;
  if (typeof applicationId !== "string" || !uuid.test(applicationId)
    || (kind !== "signature" && kind !== "receipt")) return fail("INVALID_REQUEST", 400);

  // Accept an application ID, never an arbitrary object path from the browser.
  const { data, error } = await supabase.from("membership_applications")
    .select("signature_storage_path,signature_mime_type,payment_receipt_storage_path,payment_receipt_mime_type")
    .eq("id", applicationId).maybeSingle();
  if (error) return fail("LOOKUP_FAILED", 500);
  if (!data) return fail("FILE_NOT_FOUND", 404);

  const path = kind === "signature" ? data.signature_storage_path : data.payment_receipt_storage_path;
  const mime = kind === "signature" ? data.signature_mime_type : data.payment_receipt_mime_type;
  if (!path || path.split("/")[1] !== applicationId) return fail("FILE_NOT_FOUND", 404);
  if (!["image/webp", "image/png", "image/jpeg", "application/pdf"].includes(mime)) return fail("INVALID_FILE", 422);

  const bytes = await readMembershipFile(path);
  // supabase.functions.invoke decodes image/* responses as text, so return a binary Blob.
  headers.set("Content-Type", "application/octet-stream");
  headers.set("X-File-Type", mime);
  headers.set("Access-Control-Expose-Headers", "X-File-Type");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(bytes, { headers });
});
