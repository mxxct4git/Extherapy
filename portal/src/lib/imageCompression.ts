function positive(value: string | undefined, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const posterMaxUploadMB = positive(import.meta.env.VITE_POSTER_MAX_UPLOAD_MB, 15);
const maxDimension = positive(import.meta.env.VITE_POSTER_MAX_DIMENSION, 1920);
const initialQuality = Math.min(positive(import.meta.env.VITE_POSTER_WEBP_QUALITY, 0.85), 1);
const maxBytes = 1024 * 1024;
const targetBytes = Math.min(positive(import.meta.env.VITE_POSTER_TARGET_SIZE_KB, 500) * 1024, maxBytes);

export interface CompressedPoster {
  blob: Blob;
  originalSize: number;
  width: number;
  height: number;
}

export function isPosterFile(file: File) {
  return ["image/jpeg", "image/png", "image/webp"].includes(file.type)
    && file.size > 0 && file.size <= posterMaxUploadMB * 1024 * 1024;
}

export async function encodeWebP(context: CanvasRenderingContext2D, quality: number) {
  const canvas = context.canvas;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  if (blob?.type === "image/webp" && blob.size) return blob;

  // Some browsers silently export PNG when WebP encoding isn't available.
  const { default: encode } = await import("@jsquash/webp/encode.js");
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const bytes = await encode(pixels, { quality: Math.round(quality * 100) });
  return new Blob([bytes], { type: "image/webp" });
}

export async function compressPoster(file: File): Promise<CompressedPoster> {
  if (!isPosterFile(file)) throw new Error("INVALID_POSTER");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  try {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("CANVAS_UNAVAILABLE");
    const ratio = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    // Always redraw from the original. Keep small type legible by limiting quality loss.
    for (const scale of [1, 0.85, 0.72, 0.6]) {
      const width = Math.max(1, Math.round(bitmap.width * ratio * scale));
      const height = Math.max(1, Math.round(bitmap.height * ratio * scale));
      canvas.width = width;
      canvas.height = height;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, width, height);
      const quality = scale === 1 ? initialQuality : Math.min(initialQuality, 0.8);
      let blob = await encodeWebP(context, quality);
      if (blob.size > targetBytes && quality > 0.74) blob = await encodeWebP(context, 0.74);
      if (blob.size <= targetBytes || (scale === 0.6 && blob.size <= maxBytes)) {
        return { blob, width, height, originalSize: file.size };
      }
    }
    throw new Error("POSTER_TOO_LARGE");
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
