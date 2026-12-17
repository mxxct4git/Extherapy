import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getActivityPosterUrl, listAdminActivities, saveActivity, setActivityPublished } from "@/lib/activityApi";
import type { Activity, ActivityCategory, ActivityFormat, ActivityInput, ActivityScheduleType } from "@/types/activity";
import { isPastActivity } from "@/lib/activityStatus";
import { toast } from "@/lib/toast";
import { CalendarDays, ChevronLeft, ChevronRight, ExternalLink, Eye, EyeOff, FileText, Image, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

type ActivityFormState = {
  title_zh: string;
  title_en: string;
  eyebrow_zh: string;
  eyebrow_en: string;
  description_zh: string;
  description_en: string;
  category: ActivityCategory;
  tags: string;
  tags_en: string;
  format: ActivityFormat;
  schedule_type: ActivityScheduleType;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  schedule_text_zh: string;
  schedule_text_en: string;
  location_name_zh: string;
  location_name_en: string;
  address_zh: string;
  address_en: string;
  online_url: string;
  registration_url: string;
  use_same_poster: boolean;
  is_published: boolean;
};

const emptyForm: ActivityFormState = {
  title_zh: "",
  title_en: "",
  eyebrow_zh: "",
  eyebrow_en: "",
  description_zh: "",
  description_en: "",
  category: "event",
  tags: "",
  tags_en: "",
  format: "offline",
  schedule_type: "single",
  start_date: "",
  end_date: "",
  start_time: "",
  end_time: "",
  schedule_text_zh: "",
  schedule_text_en: "",
  location_name_zh: "",
  location_name_en: "",
  address_zh: "",
  address_en: "",
  online_url: "",
  registration_url: "",
  use_same_poster: true,
  is_published: false,
};

function activityToForm(activity: Activity): ActivityFormState {
  return {
    title_zh: activity.title_zh,
    title_en: activity.title_en || "",
    eyebrow_zh: activity.eyebrow_zh || "",
    eyebrow_en: activity.eyebrow_en || "",
    description_zh: activity.description_zh || "",
    description_en: activity.description_en || "",
    category: activity.category,
    tags: activity.tags.join(", "),
    tags_en: activity.tags_en.join(", "),
    format: activity.format,
    schedule_type: activity.schedule_type,
    start_date: activity.start_date || "",
    end_date: activity.end_date || "",
    start_time: activity.start_time?.slice(0, 5) || "",
    end_time: activity.end_time?.slice(0, 5) || "",
    schedule_text_zh: activity.schedule_text_zh || "",
    schedule_text_en: activity.schedule_text_en || "",
    location_name_zh: activity.location_name_zh || "",
    location_name_en: activity.location_name_en || "",
    address_zh: activity.address_zh || "",
    address_en: activity.address_en || "",
    online_url: activity.online_url || "",
    registration_url: activity.registration_url || "",
    use_same_poster: activity.use_same_poster,
    is_published: activity.is_published,
  };
}

function optional(value: string) {
  const output = value.trim();
  return output || null;
}

function DetailValue({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-xs font-medium text-foreground/40">{label}</p>
      <div className="mt-1.5 text-sm leading-6 text-dark">{children || "—"}</div>
    </div>
  );
}

interface ActivityDetailsProps {
  activity: Activity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (activity: Activity) => void;
}

function ActivityDetails({ activity, open, onOpenChange, onEdit }: ActivityDetailsProps) {
  const { t, i18n } = useTranslation();
  if (!activity) return null;

  const isEnglish = i18n.resolvedLanguage?.startsWith("en") ?? false;
  const localized = (english: string | null, chinese: string | null) => (isEnglish ? english || chinese : chinese || english) || "—";
  const posterZhUrl = getActivityPosterUrl(activity.poster_path);
  const posterEnUrl = activity.use_same_poster ? posterZhUrl : getActivityPosterUrl(activity.poster_path_en);
  const formatDate = (value: string | null) => {
    if (!value) return "—";
    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat(isEnglish ? "en-AU" : "zh-CN", {
      timeZone: "UTC",
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(Date.UTC(year, month - 1, day)));
  };
  const renderPoster = (url: string | null, alt: string, shared = false) => (
    <div className="relative flex aspect-[3/4] w-full max-w-48 items-center justify-center overflow-hidden rounded-xl border border-dashed border-primary/15 bg-[#f7f9f8]">
      {url ? <img src={url} alt={alt} className="h-full w-full object-cover" /> : <div className="px-4 text-center"><Image className="mx-auto h-8 w-8 text-primary/20" /><p className="mt-2 text-xs text-foreground/40">{t("admin.activities.details.noPoster")}</p></div>}
      {shared && url && <span className="absolute bottom-2 left-2 rounded-md bg-primary/85 px-2 py-1 text-[10px] font-semibold text-white">{t("admin.activities.fields.sharedPoster")}</span>}
    </div>
  );

  const renderLanguageDetails = (language: "zh" | "en") => {
    const english = language === "en";
    const tags = english ? activity.tags_en : activity.tags;
    return (
      <div className="grid gap-5 md:grid-cols-2">
        <DetailValue label={t(english ? "admin.activities.fields.titleEn" : "admin.activities.fields.titleZh")}>{english ? activity.title_en : activity.title_zh}</DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.eyebrowEn" : "admin.activities.fields.eyebrowZh")}>{english ? activity.eyebrow_en : activity.eyebrow_zh}</DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.tagsEn" : "admin.activities.fields.tagsZh")} className="md:col-span-2">
          {tags.length > 0 ? <div className="flex flex-wrap gap-2">{tags.map((tag) => <span key={tag} className="rounded-full bg-primary/6 px-2.5 py-1 text-xs font-medium text-primary">#{tag}</span>)}</div> : "—"}
        </DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.descriptionEn" : "admin.activities.fields.descriptionZh")} className="md:col-span-2"><p className="whitespace-pre-wrap">{(english ? activity.description_en : activity.description_zh) || "—"}</p></DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.scheduleEn" : "admin.activities.fields.scheduleZh")} className="md:col-span-2">{english ? activity.schedule_text_en : activity.schedule_text_zh}</DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.locationEn" : "admin.activities.fields.locationZh")}>{english ? activity.location_name_en : activity.location_name_zh}</DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.addressEn" : "admin.activities.fields.addressZh")}>{english ? activity.address_en : activity.address_zh}</DetailValue>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-2xl border-0 bg-[#f7f9f8] p-0 sm:w-full sm:rounded-3xl">
        <DialogHeader className="sticky top-0 z-10 border-b border-primary/10 bg-white/95 px-5 py-5 pr-14 text-left backdrop-blur sm:px-7">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={activity.is_published ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700" : "rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-600"}>
              {activity.is_published ? t("admin.activities.status.published") : t("admin.activities.status.offline")}
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-primary">{t(`admin.activities.categories.${activity.category}`)}</span>
            {isPastActivity(activity) && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{t("admin.activities.past")}</span>}
          </div>
          <DialogTitle className="font-serif text-2xl leading-tight text-primary sm:text-3xl">{localized(activity.title_en, activity.title_zh)}</DialogTitle>
          <DialogDescription>{localized(activity.eyebrow_en, activity.eyebrow_zh)}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 px-5 py-6 sm:px-7">
          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.poster")}</h3>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-primary/10 bg-[#f7f9f8] p-4"><p className="mb-2 text-sm font-semibold text-dark">{t("admin.activities.fields.posterZh")}</p>{renderPoster(posterZhUrl, activity.title_zh)}</div>
              <div className="rounded-xl border border-primary/10 bg-[#f7f9f8] p-4"><p className="mb-2 text-sm font-semibold text-dark">{t("admin.activities.fields.posterEn")}</p>{renderPoster(posterEnUrl, activity.title_en || activity.title_zh, activity.use_same_poster)}</div>
            </div>
          </section>

          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.basic")}</h3>
            <Tabs defaultValue="zh">
              <TabsList className="w-full sm:w-auto"><TabsTrigger value="zh" className="flex-1 sm:flex-none">中文</TabsTrigger><TabsTrigger value="en" className="flex-1 sm:flex-none">English</TabsTrigger></TabsList>
              <TabsContent value="zh">{renderLanguageDetails("zh")}</TabsContent>
              <TabsContent value="en">{renderLanguageDetails("en")}</TabsContent>
            </Tabs>
            <div className="mt-6 border-t border-primary/10 pt-5"><DetailValue label={t("admin.activities.fields.category")}>{t(`admin.activities.categories.${activity.category}`)}</DetailValue></div>
          </section>

          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.schedule")}</h3>
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailValue label={t("admin.activities.fields.scheduleType")}>{t(`admin.activities.scheduleTypes.${activity.schedule_type}`)}</DetailValue>
              <DetailValue label={t("admin.activities.fields.format")}>{t(`admin.activities.formats.${activity.format}`)}</DetailValue>
            </div>
            <div className="mt-5 grid gap-5 border-t border-primary/10 pt-5 sm:grid-cols-2 lg:grid-cols-4">
              <DetailValue label={t("admin.activities.fields.startDate")}>{formatDate(activity.start_date)}</DetailValue>
              <DetailValue label={t("admin.activities.fields.endDate")}>{formatDate(activity.end_date)}</DetailValue>
              <DetailValue label={t("admin.activities.fields.startTime")}>{activity.start_time?.slice(0, 5) || "—"}</DetailValue>
              <DetailValue label={t("admin.activities.fields.endTime")}>{activity.end_time?.slice(0, 5) || "—"}</DetailValue>
            </div>
          </section>

          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.steps.publish")}</h3>
            <div className="grid gap-5 md:grid-cols-3">
              <DetailValue label={t("admin.activities.fields.onlineUrl")}>{activity.online_url ? <a href={activity.online_url} target="_blank" rel="noreferrer" className="inline-flex break-all font-medium text-primary hover:underline">{activity.online_url}<ExternalLink className="ml-1.5 mt-1 h-3.5 w-3.5 shrink-0" /></a> : "—"}</DetailValue>
              <DetailValue label={t("admin.activities.fields.registrationUrl")}>{activity.registration_url ? <a href={activity.registration_url} target="_blank" rel="noreferrer" className="inline-flex break-all font-medium text-primary hover:underline">{activity.registration_url}<ExternalLink className="ml-1.5 mt-1 h-3.5 w-3.5 shrink-0" /></a> : "—"}</DetailValue>
              <DetailValue label={t("admin.activities.fields.status")}><span className={activity.is_published ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700" : "inline-flex rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600"}>{activity.is_published ? t("admin.activities.status.published") : t("admin.activities.status.offline")}</span></DetailValue>
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-primary/10 bg-white/95 px-5 py-4 backdrop-blur sm:flex-row sm:justify-end sm:px-7">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("admin.activities.close")}</Button>
          <Button type="button" onClick={() => { onOpenChange(false); onEdit(activity); }} className="gap-2 bg-primary text-white hover:bg-deep"><Pencil className="h-4 w-4" />{t("admin.activities.edit")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface ActivityEditorProps {
  open: boolean;
  activity: Activity | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (activity: Activity) => void;
}

function ActivityEditor({ open, activity, onOpenChange, onSaved }: ActivityEditorProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<ActivityFormState>(emptyForm);
  const [posterZh, setPosterZh] = useState<File | null>(null);
  const [posterEn, setPosterEn] = useState<File | null>(null);
  const [removePosterZh, setRemovePosterZh] = useState(false);
  const [removePosterEn, setRemovePosterEn] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const posterZhInputRef = useRef<HTMLInputElement>(null);
  const posterEnInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(activity ? activityToForm(activity) : emptyForm);
    setPosterZh(null);
    setPosterEn(null);
    setRemovePosterZh(false);
    setRemovePosterEn(false);
    setStep(1);
    if (posterZhInputRef.current) posterZhInputRef.current.value = "";
    if (posterEnInputRef.current) posterEnInputRef.current.value = "";
    setError("");
  }, [activity, open]);

  const update = <K extends keyof ActivityFormState>(key: K, value: ActivityFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handlePoster = (language: "zh" | "en", file: File | undefined) => {
    setError("");
    if (!file) {
      if (language === "zh") setPosterZh(null);
      else setPosterEn(null);
      return;
    }
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
      setError(t("admin.activities.errors.poster"));
      return;
    }
    if (language === "zh") {
      setPosterZh(file);
      setRemovePosterZh(false);
    } else {
      setPosterEn(file);
      setRemovePosterEn(false);
    }
  };

  const handleRemovePoster = (language: "zh" | "en") => {
    if (language === "zh") {
      setPosterZh(null);
      setRemovePosterZh(true);
      if (posterZhInputRef.current) posterZhInputRef.current.value = "";
    } else {
      setPosterEn(null);
      setRemovePosterEn(true);
      if (posterEnInputRef.current) posterEnInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title_zh.trim()) {
      setStep(1);
      setError(t("admin.activities.errors.titleRequired"));
      return;
    }
    setSaving(true);
    setError("");

    const id = activity?.id || crypto.randomUUID();
    const payload: ActivityInput = {
      id,
      title_zh: form.title_zh.trim(),
      title_en: optional(form.title_en),
      eyebrow_zh: optional(form.eyebrow_zh),
      eyebrow_en: optional(form.eyebrow_en),
      description_zh: optional(form.description_zh),
      description_en: optional(form.description_en),
      category: form.category,
      tags: form.tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
      tags_en: form.tags_en.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
      format: form.format,
      schedule_type: form.schedule_type,
      start_date: form.start_date || null,
      end_date: form.schedule_type === "single" ? form.end_date || form.start_date || null : form.end_date || null,
      start_time: form.start_time || null,
      end_time: form.end_time || null,
      timezone: "Australia/Melbourne",
      schedule_text_zh: optional(form.schedule_text_zh),
      schedule_text_en: optional(form.schedule_text_en),
      location_name_zh: optional(form.location_name_zh),
      location_name_en: optional(form.location_name_en),
      address_zh: optional(form.address_zh),
      address_en: optional(form.address_en),
      online_url: optional(form.online_url),
      registration_url: optional(form.registration_url),
      poster_path: activity?.poster_path || null,
      poster_path_en: activity?.poster_path_en || null,
      use_same_poster: form.use_same_poster,
      is_published: form.is_published,
    };

    try {
      const saved = await saveActivity(payload, {
        zh: posterZh,
        en: posterEn,
        removeZh: removePosterZh,
        removeEn: removePosterEn,
      });
      onSaved(saved);
      onOpenChange(false);
      toast.success(activity ? t("admin.activities.notifications.updated") : t("admin.activities.notifications.created"));
    } catch (saveError) {
      console.error("Failed to save activity", saveError);
      setError(t("admin.activities.errors.save"));
      toast.error(t("admin.activities.errors.save"));
    } finally {
      setSaving(false);
    }
  };

  const existingPosterZh = activity?.poster_path ? getActivityPosterUrl(activity.poster_path) : null;
  const existingPosterEn = activity?.poster_path_en ? getActivityPosterUrl(activity.poster_path_en) : null;
  const posterPreviewZh = useMemo(() => removePosterZh ? null : posterZh ? URL.createObjectURL(posterZh) : existingPosterZh, [existingPosterZh, posterZh, removePosterZh]);
  const posterPreviewEn = useMemo(() => removePosterEn ? null : posterEn ? URL.createObjectURL(posterEn) : existingPosterEn, [existingPosterEn, posterEn, removePosterEn]);

  useEffect(() => {
    if (!posterZh || !posterPreviewZh) return;
    return () => URL.revokeObjectURL(posterPreviewZh);
  }, [posterPreviewZh, posterZh]);

  useEffect(() => {
    if (!posterEn || !posterPreviewEn) return;
    return () => URL.revokeObjectURL(posterPreviewEn);
  }, [posterEn, posterPreviewEn]);

  const goToNextStep = () => {
    if (step === 1 && !form.title_zh.trim()) {
      setError(t("admin.activities.errors.titleRequired"));
      return;
    }
    setError("");
    setStep((current) => Math.min(current + 1, 3) as 1 | 2 | 3);
  };

  const steps = [
    t("admin.activities.steps.basic"),
    t("admin.activities.steps.schedule"),
    t("admin.activities.steps.publish"),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-2xl border-0 bg-[#f7f9f8] p-0 sm:w-full sm:rounded-3xl">
        <DialogHeader className="sticky top-0 z-10 border-b border-primary/10 bg-white/95 px-5 py-5 pr-14 text-left backdrop-blur sm:px-7">
          <DialogTitle className="font-serif text-2xl text-primary">
            {activity ? t("admin.activities.form.editTitle") : t("admin.activities.form.createTitle")}
          </DialogTitle>
          <DialogDescription>{t("admin.activities.form.description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-7 px-5 py-6 sm:px-7">
          <ol className="grid grid-cols-3 gap-2" aria-label={t("admin.activities.steps.label")}>
            {steps.map((label, index) => {
              const stepNumber = (index + 1) as 1 | 2 | 3;
              const active = stepNumber === step;
              const complete = stepNumber < step;
              return (
                <li key={label} className="relative flex flex-col items-center text-center">
                  {index > 0 && <span className={`absolute right-1/2 top-4 h-px w-full ${complete || active ? "bg-primary" : "bg-primary/15"}`} />}
                  <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition-colors ${active || complete ? "border-primary bg-primary text-white" : "border-primary/15 bg-white text-foreground/35"}`}>
                    {stepNumber}
                  </span>
                  <span className={`mt-2 text-xs font-semibold sm:text-sm ${active ? "text-primary" : complete ? "text-primary/65" : "text-foreground/35"}`}>{label}</span>
                </li>
              );
            })}
          </ol>

          {step === 1 && <>
          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-serif text-lg font-semibold text-primary">{t("admin.activities.form.poster")}</h3>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-dark">
                <Checkbox checked={form.use_same_poster} onCheckedChange={(checked) => update("use_same_poster", checked)} />
                <span>{t("admin.activities.fields.useSamePoster")}</span>
              </label>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-primary/10 bg-[#f7f9f8] p-4">
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem] sm:items-start">
                  <div>
                    <Label htmlFor="poster-zh">{t("admin.activities.fields.posterZh")}</Label>
                    <Input ref={posterZhInputRef} id="poster-zh" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePoster("zh", e.target.files?.[0])} />
                    <p className="mt-2 text-xs leading-5 text-foreground/45">{t("admin.activities.fields.posterHint")}</p>
                  </div>
                  <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border border-dashed border-primary/15 bg-white">
                    {posterPreviewZh ? <img src={posterPreviewZh} alt={form.title_zh} className="h-full w-full object-cover" /> : <Image className="h-8 w-8 text-primary/25" />}
                    {posterPreviewZh && (
                      <Button type="button" variant="outline" size="icon" onClick={() => handleRemovePoster("zh")} aria-label={t("admin.activities.fields.removePoster")} title={t("admin.activities.fields.removePoster")} className="absolute right-2 top-2 h-8 w-8 border-red-200 bg-white/95 text-red-600 shadow-sm hover:bg-red-50 hover:text-red-700">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-primary/10 bg-[#f7f9f8] p-4">
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem] sm:items-start">
                  <div>
                    <Label htmlFor="poster-en">{t("admin.activities.fields.posterEn")}</Label>
                    <Input ref={posterEnInputRef} id="poster-en" type="file" accept="image/jpeg,image/png,image/webp" disabled={form.use_same_poster} onChange={(e) => handlePoster("en", e.target.files?.[0])} />
                    <p className="mt-2 text-xs leading-5 text-foreground/45">
                      {form.use_same_poster ? t("admin.activities.fields.samePosterHint") : t("admin.activities.fields.posterHint")}
                    </p>
                  </div>
                  <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border border-dashed border-primary/15 bg-white">
                    {(form.use_same_poster ? posterPreviewZh : posterPreviewEn) ? (
                      <img src={(form.use_same_poster ? posterPreviewZh : posterPreviewEn) || ""} alt={form.title_en || form.title_zh} className="h-full w-full object-cover" />
                    ) : <Image className="h-8 w-8 text-primary/25" />}
                    {form.use_same_poster && posterPreviewZh && <span className="absolute bottom-2 left-2 rounded-md bg-primary/85 px-2 py-1 text-[10px] font-semibold text-white">{t("admin.activities.fields.sharedPoster")}</span>}
                    {!form.use_same_poster && posterPreviewEn && (
                      <Button type="button" variant="outline" size="icon" onClick={() => handleRemovePoster("en")} aria-label={t("admin.activities.fields.removePoster")} title={t("admin.activities.fields.removePoster")} className="absolute right-2 top-2 h-8 w-8 border-red-200 bg-white/95 text-red-600 shadow-sm hover:bg-red-50 hover:text-red-700">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.basic")}</h3>
            <Tabs defaultValue="zh">
              <TabsList className="w-full sm:w-auto">
                <TabsTrigger value="zh" className="flex-1 sm:flex-none">中文</TabsTrigger>
                <TabsTrigger value="en" className="flex-1 sm:flex-none">English</TabsTrigger>
              </TabsList>

              <TabsContent value="zh" className="grid gap-5 md:grid-cols-2">
                <div><Label htmlFor="title-zh">{t("admin.activities.fields.titleZh")} *</Label><Input id="title-zh" required maxLength={200} value={form.title_zh} onChange={(e) => update("title_zh", e.target.value)} /></div>
                <div><Label htmlFor="eyebrow-zh">{t("admin.activities.fields.eyebrowZh")}</Label><Input id="eyebrow-zh" value={form.eyebrow_zh} onChange={(e) => update("eyebrow_zh", e.target.value)} /></div>
                <div className="md:col-span-2"><Label htmlFor="tags-zh">{t("admin.activities.fields.tagsZh")}</Label><Input id="tags-zh" value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder={t("admin.activities.fields.tagsHintZh")} /></div>
                <div className="md:col-span-2"><Label htmlFor="description-zh">{t("admin.activities.fields.descriptionZh")}</Label><Textarea id="description-zh" maxLength={4000} value={form.description_zh} onChange={(e) => update("description_zh", e.target.value)} /></div>
                <div className="md:col-span-2"><Label htmlFor="schedule-zh">{t("admin.activities.fields.scheduleZh")}</Label><Input id="schedule-zh" value={form.schedule_text_zh} onChange={(e) => update("schedule_text_zh", e.target.value)} placeholder={t("admin.activities.fields.scheduleHintZh")} /></div>
                <div><Label htmlFor="location-zh">{t("admin.activities.fields.locationZh")}</Label><Input id="location-zh" value={form.location_name_zh} onChange={(e) => update("location_name_zh", e.target.value)} /></div>
                <div><Label htmlFor="address-zh">{t("admin.activities.fields.addressZh")}</Label><Input id="address-zh" value={form.address_zh} onChange={(e) => update("address_zh", e.target.value)} /></div>
              </TabsContent>

              <TabsContent value="en" className="grid gap-5 md:grid-cols-2">
                <div><Label htmlFor="title-en">{t("admin.activities.fields.titleEn")}</Label><Input id="title-en" maxLength={200} value={form.title_en} onChange={(e) => update("title_en", e.target.value)} /></div>
                <div><Label htmlFor="eyebrow-en">{t("admin.activities.fields.eyebrowEn")}</Label><Input id="eyebrow-en" value={form.eyebrow_en} onChange={(e) => update("eyebrow_en", e.target.value)} /></div>
                <div className="md:col-span-2"><Label htmlFor="tags-en">{t("admin.activities.fields.tagsEn")}</Label><Input id="tags-en" value={form.tags_en} onChange={(e) => update("tags_en", e.target.value)} placeholder={t("admin.activities.fields.tagsHintEn")} /></div>
                <div className="md:col-span-2"><Label htmlFor="description-en">{t("admin.activities.fields.descriptionEn")}</Label><Textarea id="description-en" maxLength={4000} value={form.description_en} onChange={(e) => update("description_en", e.target.value)} /></div>
                <div className="md:col-span-2"><Label htmlFor="schedule-en">{t("admin.activities.fields.scheduleEn")}</Label><Input id="schedule-en" value={form.schedule_text_en} onChange={(e) => update("schedule_text_en", e.target.value)} placeholder={t("admin.activities.fields.scheduleHintEn")} /></div>
                <div><Label htmlFor="location-en">{t("admin.activities.fields.locationEn")}</Label><Input id="location-en" value={form.location_name_en} onChange={(e) => update("location_name_en", e.target.value)} /></div>
                <div><Label htmlFor="address-en">{t("admin.activities.fields.addressEn")}</Label><Input id="address-en" value={form.address_en} onChange={(e) => update("address_en", e.target.value)} /></div>
              </TabsContent>
            </Tabs>

            <div className="mt-6 border-t border-primary/10 pt-5">
              <Label>{t("admin.activities.fields.category")}</Label>
              <Select value={form.category} onValueChange={(value) => update("category", value as ActivityCategory)}>
                <SelectTrigger className="mt-2 w-full sm:max-w-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{["event", "course", "workshop", "reading", "community"].map((value) => <SelectItem key={value} value={value}>{t(`admin.activities.categories.${value}`)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </section>
          </>}

          {step === 2 && (
          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.schedule")}</h3>
            <div className="grid gap-5 sm:grid-cols-2">
              <div><Label>{t("admin.activities.fields.scheduleType")}</Label><Select value={form.schedule_type} onValueChange={(value) => update("schedule_type", value as ActivityScheduleType)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["single", "multiple", "recurring"].map((value) => <SelectItem key={value} value={value}>{t(`admin.activities.scheduleTypes.${value}`)}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>{t("admin.activities.fields.format")}</Label><Select value={form.format} onValueChange={(value) => update("format", value as ActivityFormat)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["offline", "online", "hybrid"].map((value) => <SelectItem key={value} value={value}>{t(`admin.activities.formats.${value}`)}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <p className="mt-4 rounded-xl bg-secondary/60 px-4 py-3 text-xs leading-5 text-foreground/55">{t(`admin.activities.scheduleHints.${form.schedule_type}`)}</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div><Label htmlFor="start-date">{t("admin.activities.fields.startDate")}</Label><Input id="start-date" type="date" value={form.start_date} onChange={(e) => update("start_date", e.target.value)} /></div>
              <div><Label htmlFor="end-date">{t("admin.activities.fields.endDate")}</Label><Input id="end-date" type="date" min={form.start_date || undefined} value={form.end_date} onChange={(e) => update("end_date", e.target.value)} /></div>
              <div><Label htmlFor="start-time">{t("admin.activities.fields.startTime")}</Label><Input id="start-time" type="time" value={form.start_time} onChange={(e) => update("start_time", e.target.value)} /></div>
              <div><Label htmlFor="end-time">{t("admin.activities.fields.endTime")}</Label><Input id="end-time" type="time" value={form.end_time} onChange={(e) => update("end_time", e.target.value)} /></div>
            </div>
          </section>
          )}

          {step === 3 && <>
          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.links")}</h3>
            <div className="grid gap-5 md:grid-cols-2">
              <div><Label htmlFor="online-url">{t("admin.activities.fields.onlineUrl")}</Label><Input id="online-url" type="url" value={form.online_url} onChange={(e) => update("online_url", e.target.value)} placeholder="https://" /></div>
              <div><Label htmlFor="registration-url">{t("admin.activities.fields.registrationUrl")}</Label><Input id="registration-url" type="url" value={form.registration_url} onChange={(e) => update("registration_url", e.target.value)} placeholder="https://" /></div>
            </div>
          </section>

          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.publish")}</h3>
            <div className="max-w-sm">
              <Label>{t("admin.activities.fields.status")}</Label><Select value={form.is_published ? "published" : "offline"} onValueChange={(value) => update("is_published", value === "published")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="offline">{t("admin.activities.status.offline")}</SelectItem><SelectItem value="published">{t("admin.activities.status.published")}</SelectItem></SelectContent></Select>
            </div>
          </section>
          </>}

          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

          <div className="sticky bottom-0 -mx-5 flex flex-col-reverse gap-3 border-t border-primary/10 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-7 sm:flex-row sm:justify-between sm:px-7">
            <Button type="button" variant="outline" onClick={() => step === 1 ? onOpenChange(false) : setStep((step - 1) as 1 | 2)}>
              {step === 1 ? t("admin.activities.cancel") : t("admin.activities.back")}
            </Button>
            {step < 3 ? (
              <Button type="button" onClick={goToNextStep} className="bg-primary text-white hover:bg-deep">{t("admin.activities.next")}</Button>
            ) : (
              <Button type="submit" disabled={saving} className="bg-primary text-white hover:bg-deep">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{saving ? t("admin.activities.saving") : t("admin.activities.save")}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminActivities() {
  const { t, i18n } = useTranslation();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [phase, setPhase] = useState("all");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [detailActivity, setDetailActivity] = useState<Activity | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    void listAdminActivities()
      .then(setActivities)
      .catch((loadError) => {
        console.error("Failed to load activities", loadError);
        setError(t("admin.activities.errors.load"));
      })
      .finally(() => setLoading(false));
  }, [t]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return activities.filter((activity) => {
      if (status === "published" && !activity.is_published) return false;
      if (status === "offline" && activity.is_published) return false;
      if (phase === "current" && isPastActivity(activity)) return false;
      if (phase === "past" && !isPastActivity(activity)) return false;
      if (category !== "all" && activity.category !== category) return false;
      if (!query) return true;
      return [activity.title_zh, activity.title_en, activity.location_name_zh, activity.location_name_en, ...activity.tags, ...activity.tags_en]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [activities, category, phase, search, status]);

  useEffect(() => {
    setPage(1);
  }, [category, phase, search, status]);

  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paginatedActivities = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openCreate = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (activity: Activity) => {
    setEditing(activity);
    setEditorOpen(true);
  };

  const openDetail = (activity: Activity) => {
    setDetailActivity(activity);
  };

  const handleSaved = (saved: Activity) => {
    setActivities((current) => {
      const exists = current.some((activity) => activity.id === saved.id);
      return exists ? current.map((activity) => activity.id === saved.id ? saved : activity) : [saved, ...current];
    });
  };

  const togglePublished = async (activity: Activity) => {
    setUpdatingId(activity.id);
    setError("");
    try {
      const updated = await setActivityPublished(activity.id, !activity.is_published);
      handleSaved(updated);
      toast.success(activity.is_published ? t("admin.activities.notifications.offline") : t("admin.activities.notifications.published"));
    } catch (updateError) {
      console.error("Failed to update activity status", updateError);
      setError(t("admin.activities.errors.status"));
      toast.error(t("admin.activities.errors.status"));
    } finally {
      setUpdatingId(null);
    }
  };

  const isEnglish = i18n.resolvedLanguage?.startsWith("en") ?? false;
  const localizedTitle = (activity: Activity) => isEnglish ? activity.title_en || activity.title_zh : activity.title_zh;
  const localizedTags = (activity: Activity) => isEnglish && activity.tags_en.length > 0 ? activity.tags_en : activity.tags;
  const localizedSchedule = (activity: Activity) => (
    isEnglish ? activity.schedule_text_en || activity.schedule_text_zh : activity.schedule_text_zh || activity.schedule_text_en
  ) || activity.start_date || t("admin.activities.unscheduled");
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="grid gap-3 rounded-2xl border border-primary/10 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_10rem_10rem_10rem_auto]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/45" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} className="pl-10" placeholder={t("admin.activities.search")} />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.activities.status.all")}</SelectItem>
            <SelectItem value="published">{t("admin.activities.status.published")}</SelectItem>
            <SelectItem value="offline">{t("admin.activities.status.offline")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={phase} onValueChange={setPhase}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.activities.phase.all")}</SelectItem>
            <SelectItem value="current">{t("admin.activities.current")}</SelectItem>
            <SelectItem value="past">{t("admin.activities.past")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.activities.filters.allCategories")}</SelectItem>
            {["event", "course", "workshop", "reading", "community"].map((value) => (
              <SelectItem key={value} value={value}>{t(`admin.activities.categories.${value}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={openCreate} className="h-11 gap-2 bg-primary px-5 text-white hover:bg-deep sm:col-span-2 lg:col-span-1"><Plus className="h-4 w-4" />{t("admin.activities.create")}</Button>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-primary/10 bg-white"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : filtered.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-primary/15 bg-white px-6 text-center">
          <CalendarDays className="h-10 w-10 text-primary/25" />
          <p className="mt-4 font-serif text-xl text-primary">{t("admin.activities.empty")}</p>
          <p className="mt-2 text-sm text-foreground/45">{t("admin.activities.emptyHint")}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px] border-collapse text-left text-sm">
              <thead className="border-b border-primary/10 bg-[#f7f9f8] text-xs font-semibold uppercase tracking-wide text-foreground/45">
                <tr>
                  <th className="px-5 py-4">{t("admin.activities.table.title")}</th>
                  <th className="w-32 px-4 py-4">{t("admin.activities.table.category")}</th>
                  <th className="w-44 px-4 py-4">{t("admin.activities.table.tags")}</th>
                  <th className="w-52 px-4 py-4">{t("admin.activities.table.schedule")}</th>
                  <th className="w-44 px-4 py-4">{t("admin.activities.table.status")}</th>
                  <th className="w-72 px-5 py-4 text-right">{t("admin.activities.table.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/8">
                {paginatedActivities.map((activity) => (
                  <tr key={activity.id} className="transition-colors hover:bg-primary/[0.025]">
                    <td className="px-5 py-4">
                      <p className="max-w-xs truncate font-semibold text-dark">{localizedTitle(activity)}</p>
                    </td>
                    <td className="px-4 py-4"><span className="inline-flex rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">{t(`admin.activities.categories.${activity.category}`)}</span></td>
                    <td className="px-4 py-4">
                      {localizedTags(activity).length > 0
                        ? <div className="flex max-w-44 flex-wrap gap-1.5">{localizedTags(activity).slice(0, 3).map((tag) => <span key={tag} className="rounded-md bg-primary/5 px-2 py-1 text-[11px] text-primary">{tag}</span>)}</div>
                        : <span className="text-foreground/30">—</span>}
                    </td>
                    <td className="px-4 py-4 text-foreground/60"><span className="line-clamp-2">{localizedSchedule(activity)}</span></td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span className={activity.is_published ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700" : "inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600"}>
                          <span className={activity.is_published ? "h-1.5 w-1.5 rounded-full bg-emerald-500" : "h-1.5 w-1.5 rounded-full bg-stone-400"} />
                          {activity.is_published ? t("admin.activities.status.published") : t("admin.activities.status.offline")}
                        </span>
                        <span className={isPastActivity(activity) ? "inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600" : "inline-flex rounded-full bg-primary/6 px-2.5 py-1 text-xs font-semibold text-primary"}>
                          {isPastActivity(activity) ? t("admin.activities.past") : t("admin.activities.current")}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => openDetail(activity)} className="h-8 gap-1.5 rounded-lg px-2.5 text-primary hover:bg-primary/8 hover:text-primary">
                          <FileText className="h-3.5 w-3.5" />{t("admin.activities.details.action")}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openEdit(activity)} className="h-8 gap-1.5 rounded-lg border-primary/20 bg-white px-2.5 text-primary hover:bg-secondary hover:text-primary">
                          <Pencil className="h-3.5 w-3.5" />{t("admin.activities.edit")}
                        </Button>
                        <Button
                          variant={activity.is_published ? "outline" : "default"}
                          size="sm"
                          disabled={updatingId === activity.id}
                          onClick={() => void togglePublished(activity)}
                          className={activity.is_published
                            ? "h-8 gap-1.5 rounded-lg border-amber-200 bg-amber-50/70 px-2.5 text-amber-800 hover:bg-amber-100 hover:text-amber-900"
                            : "h-8 gap-1.5 rounded-lg bg-primary px-2.5 text-white hover:bg-deep"}
                        >
                          {updatingId === activity.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : activity.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {activity.is_published ? t("admin.activities.takeOffline") : t("admin.activities.publish")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-primary/10 bg-[#f7f9f8] px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-foreground/50">{t("admin.activities.pagination.summary", { count: filtered.length })}</p>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <Button type="button" variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="gap-1.5 border-primary/15 bg-white text-primary hover:bg-secondary">
                <ChevronLeft className="h-4 w-4" />{t("admin.activities.pagination.previous")}
              </Button>
              <span className="min-w-20 text-center text-xs font-medium text-foreground/55">{t("admin.activities.pagination.page", { page: currentPage, pages: pageCount })}</span>
              <Button type="button" variant="outline" size="sm" disabled={currentPage === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="gap-1.5 border-primary/15 bg-white text-primary hover:bg-secondary">
                {t("admin.activities.pagination.next")}<ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <ActivityDetails activity={detailActivity} open={!!detailActivity} onOpenChange={(open) => !open && setDetailActivity(null)} onEdit={openEdit} />
      <ActivityEditor open={editorOpen} activity={editing} onOpenChange={setEditorOpen} onSaved={handleSaved} />
    </div>
  );
}
