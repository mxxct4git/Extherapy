import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.109.0";

export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const origins = (Deno.env.get("R2_ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);

type AdminHandler = (context: {
  supabase: SupabaseClient;
  body: Record<string, unknown>;
  headers: Headers;
  json: (body: object, status?: number) => Response;
  fail: (code: string, status: number) => Response;
}) => Promise<Response>;

export function serveAdmin(handler: AdminHandler) {
  Deno.serve(async (request) => {
    const origin = request.headers.get("Origin");
    if (!origin || !origins.includes(origin)) return new Response(null, { status: 403 });

    const headers = new Headers({
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
      "Cache-Control": "private, no-store",
      "Vary": "Origin",
    });
    const json = (body: object, status = 200) => Response.json(body, { status, headers });
    const fail = (error: string, status: number) => json({ error }, status);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return fail("METHOD_NOT_ALLOWED", 405);
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return fail("UNAUTHORIZED", 401);

    try {
      // Use the caller's JWT for every query so row-level policies still apply.
      const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: authorization } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: { user }, error: authError } = await supabase.auth.getUser(authorization.slice(7));
      if (authError || !user) return fail("UNAUTHORIZED", 401);
      if (user.app_metadata.role !== "site_admin") return fail("FORBIDDEN", 403);

      const { data: profile, error: profileError } = await supabase.from("admin_profiles")
        .select("is_active").eq("user_id", user.id).maybeSingle();
      if (profileError || !profile?.is_active) return fail("FORBIDDEN", 403);

      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object" || Array.isArray(body)) return fail("INVALID_REQUEST", 400);
      return await handler({ supabase, body, headers, json, fail });
    } catch (error) {
      if (error instanceof Error && error.message.endsWith("_NOT_CONFIGURED")) return fail("R2_NOT_CONFIGURED", 503);
      return fail("STORAGE_ERROR", 500);
    }
  });
}
