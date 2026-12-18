import { ActivityPosterField } from "@/components/admin/ActivityPosterField";
import { compressPoster, isPosterFile, posterMaxUploadMB, type CompressedPoster } from "@/lib/imageCompression";
import { getActivityPosterUrl, PosterUploadError } from "@/lib/r2Storage";
import { ActivityScheduleGuide } from "@/components/admin/ActivityScheduleGuide";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { DetailValue } from "@/components/admin/DetailValue";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { listAdminActivities, saveActivity, setActivityPublished } from "@/lib/activityApi";
import type { Activity, ActivityCategory, ActivityFormat, ActivityInput, ActivityScheduleType } from "@/types/activity";
import { scheduleTypes } from "@/types/activity";
import { activitySchedule, isPastActivity } from "@/lib/activityStatus";
import { useMelbourneDate } from "@/hooks/useMelbourneDate";
import { toast } from "@/lib/toast";
import { CalendarDays, ExternalLink, Eye, EyeOff, FileText, Image, Loader2, Pencil, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

const categories = ["event", "course", "workshop", "reading", "community"] as const;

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
  end_date: string;
  ongoing: boolean;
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
  end_date: "",
  ongoing: false,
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
    end_date: activity.end_date || "",
    ongoing: activity.schedule_type === "recurring" && !activity.end_date,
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

interface ActivityDetailsProps {
  activity: Activity | null;
  today: string;
  onOpenChange: (open: boolean) => void;
  onEdit: (activity: Activity) => void;
}

function ActivityDetails({ activity, today, onOpenChange, onEdit }: ActivityDetailsProps) {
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
      {url ? <img src={url} alt={alt} className="h-full w-full object-contain" /> : <div className="px-4 text-center"><Image className="mx-auto h-8 w-8 text-primary/20" /><p className="mt-2 text-xs text-foreground/40">{t("admin.activities.details.noPoster")}</p></div>}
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
        <DetailValue label={t(english ? "admin.activities.fields.scheduleEn" : "admin.activities.fields.scheduleZh")} className="whitespace-pre-line [overflow-wrap:anywhere] md:col-span-2">{activity[`schedule_text_${language}`]}</DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.locationEn" : "admin.activities.fields.locationZh")}>{english ? activity.location_name_en : activity.location_name_zh}</DetailValue>
        <DetailValue label={t(english ? "admin.activities.fields.addressEn" : "admin.activities.fields.addressZh")}>{english ? activity.address_en : activity.address_zh}</DetailValue>
      </div>
    );
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-2xl border-0 bg-[#f7f9f8] p-0 sm:w-full sm:rounded-3xl">
        <DialogHeader className="sticky top-0 z-10 border-b border-primary/10 bg-white/95 px-5 py-5 pr-14 text-left backdrop-blur sm:px-7">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={activity.is_published ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700" : "rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-600"}>
              {activity.is_published ? t("admin.activities.status.published") : t("admin.activities.status.offline")}
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-primary">{t(`admin.activities.categories.${activity.category}`)}</span>
            {isPastActivity(activity, today) && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{t("admin.activities.past")}</span>}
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
          </section>

          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.steps.configuration")}</h3>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <DetailValue label={t("admin.activities.fields.category")}>{t(`admin.activities.categories.${activity.category}`)}</DetailValue>
              <DetailValue label={t("admin.activities.fields.format")}>{t(`admin.activities.formats.${activity.format}`)}</DetailValue>
              <DetailValue label={t("admin.activities.fields.scheduleType")}>{t(`admin.activities.scheduleTypes.${activity.schedule_type}`)}</DetailValue>
              <DetailValue label={t("admin.activities.fields.endDate")}>
                {activity.schedule_type === "recurring" && !activity.end_date
                  ? t("admin.activities.fields.ongoing") : formatDate(activity.end_date)}
              </DetailValue>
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
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("admin.common.close")}</Button>
          <Button type="button" onClick={() => { onOpenChange(false); onEdit(activity); }} className="gap-2 bg-primary text-white hover:bg-deep"><Pencil className="h-4 w-4" />{t("admin.activities.edit")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function usePoster(path: string | null, setError: (error: string) => void) {
  const { t } = useTranslation();
  const [compressed, setCompressed] = useState<CompressedPoster | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!compressed) return;
    const url = URL.createObjectURL(compressed.blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [compressed]);

  const onSelect = async (file: File) => {
    if (!isPosterFile(file)) {
      setError(t("admin.activities.errors.poster", { max: posterMaxUploadMB }));
      return;
    }
    setError("");
    setBusy(true);
    try {
      setCompressed(await compressPoster(file));
      setRemoved(false);
    } catch {
      setError(t("admin.activities.errors.compression"));
    } finally {
      setBusy(false);
    }
  };

  const onRemove = () => {
    setCompressed(null);
    setPreview(null);
    setRemoved(true);
    setError("");
  };

  return {
    removed,
    compressed,
    preview: removed ? null : preview || getActivityPosterUrl(path),
    busy,
    onSelect,
    onRemove,
  };
}

interface ActivityEditorProps {
  activity: Activity | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (activity: Activity) => void;
}

function ActivityEditor({ activity, onOpenChange, onSaved }: ActivityEditorProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<ActivityFormState>(() => activity ? activityToForm(activity) : emptyForm);
  const [language, setLanguage] = useState("zh");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const posterZh = usePoster(activity?.poster_path ?? null, setError);
  const posterEn = usePoster(activity?.poster_path_en ?? null, setError);
  const compressing = posterZh.busy || posterEn.busy;

  const update = <K extends keyof ActivityFormState>(key: K, value: ActivityFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const validate = (through: number) => {
    const missingTitle = !form.title_zh.trim();
    if (missingTitle || !form.schedule_text_zh.trim()) {
      setStep(1);
      setLanguage("zh");
      setError(t(missingTitle ? "admin.activities.errors.titleRequired" : "admin.activities.errors.scheduleRequired"));
      requestAnimationFrame(() => document.getElementById(missingTitle ? "title-zh" : "schedule-zh")?.focus());
      return false;
    }
    if (through >= 2 && !form.ongoing && !form.end_date) {
      setStep(2);
      setError(t("admin.activities.errors.endDateRequired"));
      requestAnimationFrame(() => document.getElementById("end-date")?.focus());
      return false;
    }
    setError("");
    return true;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || compressing || step !== 3 || !validate(step)) return;
    setSaving(true);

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
      end_date: form.ongoing ? null : form.end_date,
      timezone: "Australia/Melbourne",
      schedule_text_zh: form.schedule_text_zh.trim(),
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
      const { activity: saved, cleaned } = await saveActivity(payload, {
        zh: posterZh.compressed?.blob,
        en: posterEn.compressed?.blob,
        removeZh: posterZh.removed,
        removeEn: posterEn.removed,
      });
      onSaved(saved);
      onOpenChange(false);
      toast.success(activity ? t("admin.activities.notifications.updated") : t("admin.activities.notifications.created"));
      if (!cleaned) toast.info(t("admin.activities.errors.posterCleanup"));
    } catch (saveError) {
      const message = saveError instanceof PosterUploadError
        ? t(`admin.activities.errors.${saveError.message}`)
        : t("admin.activities.errors.save");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const goToNextStep = () => {
    if (validate(step)) setStep(step === 1 ? 2 : 3);
  };

  const steps = [
    t("admin.activities.steps.basic"),
    t("admin.activities.steps.configuration"),
    t("admin.activities.steps.publish"),
  ];

  return (
    <Dialog open onOpenChange={(next) => { if (!saving) onOpenChange(next); }}>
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
              <ActivityPosterField language="zh" {...posterZh} />
              <ActivityPosterField
                language="en"
                {...posterEn}
                shared={form.use_same_poster}
                preview={form.use_same_poster ? posterZh.preview : posterEn.preview}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
            <h3 className="mb-5 font-serif text-lg font-semibold text-primary">{t("admin.activities.form.basic")}</h3>
            <Tabs defaultValue="zh" value={language} onValueChange={setLanguage}>
              <TabsList className="w-full sm:w-auto">
                <TabsTrigger value="zh" className="flex-1 sm:flex-none">中文</TabsTrigger>
                <TabsTrigger value="en" className="flex-1 sm:flex-none">English</TabsTrigger>
              </TabsList>

              {(["zh", "en"] as const).map((lang) => {
                const chinese = lang === "zh";
                const suffix = chinese ? "Zh" : "En";
                const tagsKey = chinese ? "tags" : "tags_en";
                const field = (name: string) => t(`admin.activities.fields.${name}${suffix}`);
                return (
                  <TabsContent key={lang} value={lang} className="grid gap-5 md:grid-cols-2">
                    <div>
                      <Label htmlFor={`title-${lang}`}>{field("title")}{chinese && " *"}</Label>
                      <Input id={`title-${lang}`} required={chinese} maxLength={200} value={form[`title_${lang}`]} onChange={(e) => update(`title_${lang}`, e.target.value)} />
                    </div>
                    <div>
                      <Label htmlFor={`eyebrow-${lang}`}>{field("eyebrow")}</Label>
                      <Input id={`eyebrow-${lang}`} value={form[`eyebrow_${lang}`]} onChange={(e) => update(`eyebrow_${lang}`, e.target.value)} />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor={`tags-${lang}`}>{field("tags")}</Label>
                      <Input id={`tags-${lang}`} value={form[tagsKey]} onChange={(e) => update(tagsKey, e.target.value)} placeholder={field("tagsHint")} />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor={`description-${lang}`}>{field("description")}</Label>
                      <Textarea id={`description-${lang}`} maxLength={4000} value={form[`description_${lang}`]} onChange={(e) => update(`description_${lang}`, e.target.value)} />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor={`schedule-${lang}`}>{field("schedule")}{chinese && " *"}</Label>
                      <Textarea
                        id={`schedule-${lang}`} required={chinese} rows={2} className="min-h-16"
                        value={form[`schedule_text_${lang}`]} onChange={(e) => update(`schedule_text_${lang}`, e.target.value)}
                        placeholder={field("scheduleHint")} aria-describedby={`schedule-help-${lang}`}
                      />
                      <p id={`schedule-help-${lang}`} className="mt-2 text-xs leading-5 text-foreground/60">{t("admin.activities.fields.scheduleHelp")}</p>
                    </div>
                    <div>
                      <Label htmlFor={`location-${lang}`}>{field("location")}</Label>
                      <Input id={`location-${lang}`} value={form[`location_name_${lang}`]} onChange={(e) => update(`location_name_${lang}`, e.target.value)} />
                    </div>
                    <div>
                      <Label htmlFor={`address-${lang}`}>{field("address")}</Label>
                      <Input id={`address-${lang}`} value={form[`address_${lang}`]} onChange={(e) => update(`address_${lang}`, e.target.value)} />
                    </div>
                  </TabsContent>
                );
              })}
            </Tabs>
          </section>
          </>}

          {step === 2 && <>
            <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-lg font-semibold text-primary">{t("admin.activities.form.attributes")}</h3>
                <ActivityScheduleGuide selected={form.schedule_type} />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <div>
                  <Label htmlFor="activity-category">{t("admin.activities.fields.category")}</Label>
                  <Select value={form.category} onValueChange={(value) => update("category", value as ActivityCategory)}>
                    <SelectTrigger id="activity-category"><SelectValue /></SelectTrigger>
                    <SelectContent>{categories.map((value) => <SelectItem key={value} value={value}>{t(`admin.activities.categories.${value}`)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="activity-format">{t("admin.activities.fields.format")}</Label>
                  <Select value={form.format} onValueChange={(value) => update("format", value as ActivityFormat)}>
                    <SelectTrigger id="activity-format"><SelectValue /></SelectTrigger>
                    <SelectContent>{["offline", "online", "hybrid"].map((value) => <SelectItem key={value} value={value}>{t(`admin.activities.formats.${value}`)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="schedule-type">{t("admin.activities.fields.scheduleType")}</Label>
                  <Select value={form.schedule_type} onValueChange={(value) => {
                    setForm((current) => ({
                      ...current,
                      schedule_type: value as ActivityScheduleType,
                      ongoing: value === "recurring" && !current.end_date,
                    }));
                    setError("");
                  }}>
                    <SelectTrigger id="schedule-type"><SelectValue /></SelectTrigger>
                    <SelectContent>{scheduleTypes.map((value) => <SelectItem key={value} value={value}>{t(`admin.activities.scheduleTypes.${value}`)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-primary/10 bg-white p-5 sm:p-6">
              <h3 className="font-serif text-lg font-semibold text-primary">{t("admin.activities.form.archive")}</h3>
              <p className="mt-2 text-sm leading-6 text-foreground/65">{t(`admin.activities.scheduleHints.${form.schedule_type}`)}</p>
              {form.schedule_type === "recurring" && (
                <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-primary">
                  <Checkbox checked={form.ongoing} onCheckedChange={(value) => { update("ongoing", value); setError(""); }} />
                  {t("admin.activities.fields.ongoing")}
                </label>
              )}
              {!form.ongoing && (
                <div className="mt-5 max-w-sm">
                  <Label htmlFor="end-date">{t("admin.activities.fields.endDate")} *</Label>
                  <Input id="end-date" type="date" required value={form.end_date} onChange={(event) => { update("end_date", event.target.value); setError(""); }} />
                </div>
              )}
              <div className="mt-5 flex items-start gap-2 rounded-xl bg-secondary/60 px-4 py-3 text-sm leading-6 text-primary" role="status">
                <CalendarDays className="mt-1 h-4 w-4 shrink-0" />
                {t(form.ongoing ? "admin.activities.ongoingHint" : "admin.activities.archiveHint")}
              </div>
            </section>
          </>}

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
            <Button type="button" variant="outline" disabled={saving} onClick={() => { setError(""); if (step === 1) onOpenChange(false); else setStep(step === 3 ? 2 : 1); }}>
              {step === 1 ? t("admin.activities.cancel") : t("admin.activities.back")}
            </Button>
            {step < 3 ? (
              <Button key="next" type="button" disabled={compressing} onClick={goToNextStep} className="bg-primary text-white hover:bg-deep">{t("admin.activities.next")}</Button>
            ) : (
              <Button key="save" type="submit" disabled={saving} className="bg-primary text-white hover:bg-deep">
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
  const today = useMelbourneDate();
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
      if (phase === "current" && isPastActivity(activity, today)) return false;
      if (phase === "past" && !isPastActivity(activity, today)) return false;
      if (category !== "all" && activity.category !== category) return false;
      if (!query) return true;
      return [activity.title_zh, activity.title_en, activity.location_name_zh, activity.location_name_en, ...activity.tags, ...activity.tags_en]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [activities, category, phase, search, status, today]);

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
            {categories.map((value) => (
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
                  <th className="w-72 px-5 py-4 text-right">{t("admin.common.actions")}</th>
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
                    <td className="px-4 py-4 text-foreground/60"><span className="line-clamp-2 whitespace-pre-line [overflow-wrap:anywhere]">{activitySchedule(activity, isEnglish) || t("admin.activities.unscheduled")}</span></td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span className={activity.is_published ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700" : "inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600"}>
                          <span className={activity.is_published ? "h-1.5 w-1.5 rounded-full bg-emerald-500" : "h-1.5 w-1.5 rounded-full bg-stone-400"} />
                          {activity.is_published ? t("admin.activities.status.published") : t("admin.activities.status.offline")}
                        </span>
                        <span className={isPastActivity(activity, today) ? "inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600" : "inline-flex rounded-full bg-primary/6 px-2.5 py-1 text-xs font-semibold text-primary"}>
                          {isPastActivity(activity, today) ? t("admin.activities.past") : t("admin.activities.current")}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => openDetail(activity)} className="h-8 gap-1.5 rounded-lg px-2.5 text-primary hover:bg-primary/8 hover:text-primary">
                          <FileText className="h-3.5 w-3.5" />{t("admin.common.details")}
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
          <AdminPagination
            summary={t("admin.activities.pagination.summary", { count: filtered.length })}
            page={currentPage}
            pageCount={pageCount}
            onPageChange={setPage}
          />
        </div>
      )}

      <ActivityDetails activity={detailActivity} today={today} onOpenChange={(open) => !open && setDetailActivity(null)} onEdit={openEdit} />
      {editorOpen && <ActivityEditor activity={editing} onOpenChange={setEditorOpen} onSaved={handleSaved} />}
    </div>
  );
}
