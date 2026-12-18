import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { posterMaxUploadMB, type CompressedPoster } from "@/lib/imageCompression";
import { Image, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface ActivityPosterFieldProps {
  language: "zh" | "en";
  preview: string | null;
  compressed: CompressedPoster | null;
  busy: boolean;
  shared?: boolean;
  onSelect: (file: File) => void;
  onRemove: () => void;
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

export function ActivityPosterField({ language, preview, compressed, busy, shared, onSelect, onRemove }: ActivityPosterFieldProps) {
  const { t } = useTranslation();
  const label = t(language === "zh" ? "admin.activities.fields.posterZh" : "admin.activities.fields.posterEn");
  const savings = compressed ? Math.round(100 * (1 - compressed.blob.size / compressed.originalSize)) : 0;

  return (
    <div className="rounded-xl border border-primary/10 bg-[#f7f9f8] p-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem] sm:items-start">
        <div className="min-w-0">
          <p className="text-sm font-medium text-dark">{label}</p>
          <Label className="relative mt-2 flex h-11 items-center justify-center gap-2 overflow-hidden rounded-xl border border-primary/20 bg-white text-primary focus-within:ring-2 focus-within:ring-primary/30 has-[:disabled]:opacity-50">
            <ImagePlus className="h-4 w-4" />
            {t(preview && !shared ? "admin.activities.fields.replacePoster" : "admin.activities.fields.selectPoster")}
            <Input
              id={`poster-${language}`}
              type="file"
              aria-label={label}
              className="absolute inset-0 cursor-pointer opacity-0 disabled:opacity-0"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy || shared}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onSelect(file);
                event.target.value = "";
              }}
            />
          </Label>
          <p className="mt-2 text-xs leading-5 text-foreground/55">
            {shared ? t("admin.activities.fields.samePosterHint") : t("admin.activities.fields.posterHint", { max: posterMaxUploadMB })}
          </p>
          <div role="status" className="mt-2 text-xs leading-5 text-primary">
            {busy ? (
              <span className="flex items-center gap-1.5"><Loader2 className="h-4 w-4 animate-spin" />{t("admin.activities.fields.compressing")}</span>
            ) : !shared && compressed && (
              <>
                <p className="font-semibold">WebP · {compressed.width} × {compressed.height} px</p>
                <p>{formatSize(compressed.originalSize)} → {formatSize(compressed.blob.size)}</p>
                {savings > 0 && <p>{t("admin.activities.fields.savings", { percent: savings })}</p>}
              </>
            )}
          </div>
        </div>
        <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border border-dashed border-primary/15 bg-white">
          {preview ? <img src={preview} alt={label} className="h-full w-full object-contain" /> : <Image className="h-8 w-8 text-primary/25" />}
          {shared && preview && <span className="absolute bottom-2 left-2 rounded-md bg-primary/85 px-2 py-1 text-[10px] font-semibold text-white">{t("admin.activities.fields.sharedPoster")}</span>}
          {!shared && preview && (
            <Button type="button" variant="outline" size="icon" disabled={busy} onClick={onRemove}
              aria-label={t("admin.activities.fields.removePoster")} title={t("admin.activities.fields.removePoster")}
              className="absolute right-2 top-2 h-8 w-8 border-red-200 bg-white/95 text-red-600 shadow-sm hover:bg-red-50 hover:text-red-700">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
