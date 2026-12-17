import { supabase } from "@/lib/supabase";
import type { Activity, ActivityInput } from "@/types/activity";

const activityColumns = `
  id, title_zh, title_en, eyebrow_zh, eyebrow_en, description_zh, description_en,
  category, tags, tags_en, format, schedule_type, start_date, end_date, start_time, end_time,
  timezone, schedule_text_zh, schedule_text_en, location_name_zh, location_name_en,
  address_zh, address_en, online_url, registration_url, poster_path, poster_path_en,
  use_same_poster, is_published, published_at, created_at, updated_at
`;

function safeFileName(name: string) {
  const extension = name.split(".").pop()?.toLowerCase() || "jpg";
  return `${crypto.randomUUID()}.${extension.replace(/[^a-z0-9]/g, "") || "jpg"}`;
}

export function getActivityPosterUrl(path: string | null) {
  if (!path) return null;
  return supabase.storage.from("activity-posters").getPublicUrl(path).data.publicUrl;
}

export async function listAdminActivities() {
  const { data, error } = await supabase
    .from("activities")
    .select(activityColumns)
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data || []) as Activity[];
}

export async function listPublishedActivities() {
  const { data, error } = await supabase
    .from("activities")
    .select(activityColumns)
    .eq("is_published", true)
    .order("updated_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data || []) as Activity[];
}

async function uploadPoster(activityId: string, language: "zh" | "en", file: File) {
  const path = `${activityId}/${language}/${safeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from("activity-posters")
    .upload(path, file, { cacheControl: "3600", contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

interface ActivityPosterFiles {
  zh?: File | null;
  en?: File | null;
  removeZh?: boolean;
  removeEn?: boolean;
}

export async function saveActivity(input: ActivityInput, posters: ActivityPosterFiles = {}) {
  let uploadedZhPath: string | null = null;
  let uploadedEnPath: string | null = null;
  const previousZhPath = input.poster_path || null;
  const previousEnPath = input.poster_path_en || null;

  try {
    if (posters.zh) uploadedZhPath = await uploadPoster(input.id, "zh", posters.zh);
    if (posters.en && !input.use_same_poster) uploadedEnPath = await uploadPoster(input.id, "en", posters.en);

    const payload = {
      ...input,
      poster_path: uploadedZhPath || (posters.removeZh ? null : previousZhPath),
      poster_path_en: uploadedEnPath || (posters.removeEn ? null : previousEnPath),
    };

    const { data, error } = await supabase
      .from("activities")
      .upsert(payload, { onConflict: "id" })
      .select(activityColumns)
      .single();

    if (error) throw error;

    const replacedPaths = [
      previousZhPath && (uploadedZhPath || posters.removeZh) ? previousZhPath : null,
      previousEnPath && (uploadedEnPath || posters.removeEn) ? previousEnPath : null,
    ].filter((path): path is string => Boolean(path));
    if (replacedPaths.length > 0) {
      await supabase.storage.from("activity-posters").remove(replacedPaths);
    }

    return data as Activity;
  } catch (error) {
    const uploadedPaths = [uploadedZhPath, uploadedEnPath].filter((path): path is string => Boolean(path));
    if (uploadedPaths.length > 0) await supabase.storage.from("activity-posters").remove(uploadedPaths);
    throw error;
  }
}

export async function setActivityPublished(id: string, isPublished: boolean) {
  const { data, error } = await supabase
    .from("activities")
    .update({ is_published: isPublished })
    .eq("id", id)
    .select(activityColumns)
    .single();

  if (error) throw error;
  return data as Activity;
}
