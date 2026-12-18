import { supabase } from "@/lib/supabase";
import type { MembershipApplicationDetails, MembershipApplicationSummary } from "@/types/membership";

export const applicationPageSize = 10;

interface ApplicationQuery {
  page: number;
  search: string;
  status: string;
  membershipType: string;
}

export async function listMembershipApplications(
  { page, search, status, membershipType }: ApplicationQuery,
  signal: AbortSignal,
) {
  const from = (page - 1) * applicationPageSize;
  let query = supabase
    .from("membership_applications")
    .select("id, reference_number, name_chinese, name_english, membership_type, status, payment_status, submitted_at", { count: "exact" });

  if (status !== "all") query = query.eq("status", status);
  if (membershipType !== "all") query = query.eq("membership_type", membershipType);
  if (search) {
    // Quote the pattern for PostgREST's OR syntax and escape LIKE wildcards.
    const pattern = JSON.stringify(`%${search.replace(/[\\%_]/g, "\\$&").replaceAll("*", "\\%")}%`);
    query = query.or(`reference_number.ilike.${pattern},name_chinese.ilike.${pattern},name_english.ilike.${pattern}`);
  }

  const { data, count, error } = await query
    .order("submitted_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + applicationPageSize - 1)
    .abortSignal(signal);

  if (error) throw error;
  return { applications: data as MembershipApplicationSummary[], total: count ?? 0 };
}

export async function getMembershipApplicationDetails(id: string, signal: AbortSignal) {
  const { data, error } = await supabase
    .from("membership_applications")
    .select(`
      preferred_language, gender, date_of_birth, contact_number, email, residential_address,
      mailing_address, professional_background, declaration_accepted, declaration_version,
      signed_at, payment_reference, payment_receipt_storage_path,
      reviewed_at, approved_at
    `)
    .eq("id", id)
    .abortSignal(signal)
    .single();

  if (error) throw error;
  return data as MembershipApplicationDetails;
}

export async function getMembershipFile(applicationId: string, kind: "signature" | "receipt") {
  const { data, error, response } = await supabase.functions.invoke<Blob>("membership-files", {
    body: { applicationId, kind },
  });
  if (error) throw error;
  const mime = response?.headers.get("X-File-Type");
  if (!(data instanceof Blob) || !mime || !["image/webp", "image/png", "image/jpeg", "application/pdf"].includes(mime)) {
    throw new Error("INVALID_MEMBERSHIP_FILE");
  }
  return data.slice(0, data.size, mime);
}
