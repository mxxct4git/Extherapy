import { supabase } from "@/lib/supabase";

const publicUrl = (import.meta.env.VITE_R2_PUBLIC_URL as string | undefined)?.trim().replace(/\/+$/, "");

function isR2Poster(path: string) {
  return /^[a-z0-9_-]+\/[a-f0-9-]+\/poster-(zh|en)-[a-f0-9-]+\.webp$/i.test(path);
}

export function getActivityPosterUrl(path: string | null) {
  return publicUrl && path && isR2Poster(path) ? `${publicUrl}/${path}` : null;
}

export class PosterUploadError extends Error {
  constructor(key: "posterService" | "posterUpload") {
    super(key);
  }
}

export async function uploadPoster(activityId: string, language: "zh" | "en", file: Blob) {
  if (!publicUrl || file.type !== "image/webp") throw new PosterUploadError("posterService");
  const { data, error } = await supabase.functions.invoke<{ path: string; uploadUrl: string }>("activity-posters", {
    body: { action: "sign", activityId, language, size: file.size },
  });
  if (error || !data?.uploadUrl || !data.path || !isR2Poster(data.path)) {
    throw new PosterUploadError("posterService");
  }

  const response = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  }).catch(() => null);
  if (!response?.ok) {
    // The PUT may have reached storage even when the browser lost the response.
    await removePosters(activityId, [data.path]);
    throw new PosterUploadError("posterUpload");
  }
  return data.path;
}

// Cleanup is best effort. A cleanup failure must never roll back a successful save.
export async function removePosters(activityId: string, paths: string[]) {
  const results = await Promise.allSettled([...new Set(paths)].map(async (path) => {
    const { error } = await supabase.functions.invoke("activity-posters", {
      body: { action: "remove", activityId, path },
    });
    if (error) throw error;
  }));
  return results.every((result) => result.status === "fulfilled");
}
