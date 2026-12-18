import { getActivityPosterUrl } from "@/lib/r2Storage";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock3, MapPin, Repeat2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import weeklyZoom from "@/assets/activities/weekly_zoom.jpg";
import workshop from "@/assets/activities/workshop.jpg";
import marchEvent from "@/assets/activities/0322_yangsheng.jpg";
import mayEvent from "@/assets/activities/0524_yangsheng.jpg";
import juneEvent from "@/assets/activities/0628_yangsheng.jpg";
import julyEvent from "@/assets/activities/0726_gift.jpg";
import { listPublishedActivities } from "@/lib/activityApi";
import type { Activity } from "@/types/activity";
import { isPastActivity } from "@/lib/activityStatus";

type Poster = { id: string; image: string; titleKey: string; metaKey: string; altKey: string };
type ActivitiesMode = "preview" | "full";
type LoadState = "loading" | "success" | "error";

const ONGOING_PREVIEW_LIMIT = 2;
const PAST_PREVIEW_LIMIT = 3;
const PAST_PAGE_SIZE = 5;

const pastActivities: Poster[] = [
  { id: "july", image: julyEvent, titleKey: "activities.past.july.title", metaKey: "activities.past.july.meta", altKey: "activities.past.july.alt" },
  { id: "june", image: juneEvent, titleKey: "activities.past.june.title", metaKey: "activities.past.june.meta", altKey: "activities.past.june.alt" },
  { id: "may", image: mayEvent, titleKey: "activities.past.may.title", metaKey: "activities.past.may.meta", altKey: "activities.past.may.alt" },
  { id: "march", image: marchEvent, titleKey: "activities.past.march.title", metaKey: "activities.past.march.meta", altKey: "activities.past.march.alt" },
];

function sortByUpdatedAtDesc(left: Activity, right: Activity) {
  return right.updated_at.localeCompare(left.updated_at) || right.created_at.localeCompare(left.created_at);
}

function ActivitiesHeader({ mode }: { mode: ActivitiesMode }) {
  const { t } = useTranslation();
  const Heading = mode === "full" ? "h1" : "h2";

  return (
    <div className="mb-12 grid gap-6 border-b border-white/15 pb-10 lg:grid-cols-[1fr_0.8fr] lg:items-end">
      <div>
        <p className="section-kicker text-gold">Events &amp; Courses</p>
        <Heading className="font-serif text-4xl font-medium md:text-5xl">
          {mode === "full" ? t("activities.allTitle") : t("activities.title")}
        </Heading>
      </div>
      {mode === "full" && <p className="max-w-xl leading-7 text-white/60 lg:justify-self-end">{t("activities.intro")}</p>}
    </div>
  );
}

function ViewAllActivities() {
  const { t } = useTranslation();

  return (
    <div className="mt-12 flex justify-center border-t border-white/15 pt-10">
      <Link to="/activities" className="inline-flex items-center gap-3 border border-gold bg-gold px-6 py-3.5 font-semibold text-deep transition-colors hover:bg-[#d8ad67]">
        {t("activities.viewAll")} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function ManagedActivities({ activities, mode }: { activities: Activity[]; mode: ActivitiesMode }) {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState<{ image: string; title: string; description: string } | null>(null);
  const [pastVisibleCount, setPastVisibleCount] = useState(PAST_PAGE_SIZE);
  const isEnglish = i18n.resolvedLanguage?.startsWith("en") ?? false;
  const sorted = [...activities].sort(sortByUpdatedAtDesc);
  const current = sorted.filter((activity) => !isPastActivity(activity));
  const archive = sorted.filter((activity) => isPastActivity(activity));
  const visibleCurrent = mode === "preview" ? current.slice(0, ONGOING_PREVIEW_LIMIT) : current;
  const visibleArchive = archive.slice(0, mode === "preview" ? PAST_PREVIEW_LIMIT : pastVisibleCount);
  const hasMore = mode === "preview" && (current.length > ONGOING_PREVIEW_LIMIT || archive.length > PAST_PREVIEW_LIMIT);
  const hasMorePast = mode === "full" && visibleArchive.length < archive.length;
  const tags = (activity: Activity) => isEnglish && activity.tags_en.length > 0 ? activity.tags_en : activity.tags;
  const posterPath = (activity: Activity) => isEnglish && !activity.use_same_poster
    ? activity.poster_path_en || activity.poster_path
    : activity.poster_path;

  const text = (activity: Activity, field: "title" | "eyebrow" | "description" | "schedule" | "location") => {
    const english = {
      title: activity.title_en,
      eyebrow: activity.eyebrow_en,
      description: activity.description_en,
      schedule: activity.schedule_text_en,
      location: activity.location_name_en,
    }[field];
    const chinese = {
      title: activity.title_zh,
      eyebrow: activity.eyebrow_zh,
      description: activity.description_zh,
      schedule: activity.schedule_text_zh,
      location: activity.location_name_zh,
    }[field];
    return (isEnglish ? english || chinese : chinese || english) || "";
  };

  const openPoster = (activity: Activity) => {
    const image = getActivityPosterUrl(posterPath(activity));
    if (image) setSelected({ image, title: text(activity, "title"), description: text(activity, "description") });
  };

  return (
    <section id={mode === "preview" ? "activities" : undefined} className="section-anchor min-h-[60vh] overflow-hidden bg-deep py-20 text-white md:py-28">
      <div className="container mx-auto px-6 md:px-8">
        <ActivitiesHeader mode={mode} />

        {activities.length === 0 ? (
          <div className="border border-white/15 bg-white/[0.035] px-6 py-14 text-center text-white/60">
            <p className="font-serif text-2xl text-white/85">{t("activities.empty")}</p>
            <p className="mt-3 text-sm">{t("activities.emptyHint")}</p>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-gold shadow-[0_0_0_5px_rgba(201,155,80,0.14)]" />
              <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-gold">{t("activities.ongoingTitle")}</h3>
            </div>

            {visibleCurrent.length > 0 ? (
              <div className="grid gap-5 lg:grid-cols-2">
                {visibleCurrent.map((activity, index) => (
                  <article key={activity.id} className="flex min-h-[27rem] flex-col justify-between border border-gold/30 bg-white/[0.045] p-7 transition-colors hover:bg-white/[0.07] md:p-10">
                    <div>
                      <div className="mb-10 flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-2 bg-gold px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-deep">
                          {activity.schedule_type === "recurring" && <Repeat2 className="h-3.5 w-3.5" />}
                          {text(activity, "eyebrow") || t(`admin.activities.categories.${activity.category}`)}
                        </span>
                        <span className="font-serif text-4xl text-white/15">{String(index + 1).padStart(2, "0")}</span>
                      </div>
                      <h4 className="max-w-xl font-serif text-3xl leading-tight md:text-4xl">{text(activity, "title")}</h4>
                      <p className="mt-5 max-w-2xl leading-7 text-white/60">{text(activity, "description")}</p>
                      {tags(activity).length > 0 && <p className="mt-4 text-xs tracking-wide text-gold/75">{tags(activity).map((tag) => `#${tag}`).join("  ")}</p>}
                    </div>
                    <div>
                      <div className="mt-8 grid gap-3 border-t border-white/15 pt-6 text-sm text-white/75 sm:grid-cols-2">
                        <span className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{text(activity, "schedule") || activity.start_date || "—"}</span>
                        {(activity.start_time || activity.end_time) && <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-gold" />{[activity.start_time?.slice(0, 5), activity.end_time?.slice(0, 5)].filter(Boolean).join("–")}</span>}
                        {text(activity, "location") && <span className="flex items-start gap-2 sm:col-span-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{text(activity, "location")}</span>}
                      </div>
                      {posterPath(activity) && <button type="button" onClick={() => openPoster(activity)} className="mt-7 inline-flex items-center gap-2 border border-gold px-5 py-3 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-deep">{t("activities.viewPoster")} <ArrowUpRight className="h-4 w-4" /></button>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="border border-white/15 bg-white/[0.035] px-5 py-8 text-center text-sm text-white/55">{t("activities.noOngoing")}</p>
            )}

            <div className="mt-20 md:mt-24">
              <div className="mb-8 border-b border-white/15 pb-6">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Archive</p>
                <h3 className="mt-2 font-serif text-3xl md:text-4xl">{t("activities.pastTitle")}</h3>
              </div>
              {visibleArchive.length > 0 ? (
                <>
                  <div className="border-t border-white/15">
                    {visibleArchive.map((activity, index) => (
                      <article key={activity.id} className="grid gap-3 border-b border-white/15 py-5 md:grid-cols-[3rem_minmax(0,1fr)_auto] md:items-center md:gap-5 md:py-6">
                        <span className="font-serif text-2xl text-gold/70">{String(index + 1).padStart(2, "0")}</span>
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">{[text(activity, "schedule"), text(activity, "location"), t("activities.completed")].filter(Boolean).join(" · ")}</p>
                          <h4 className="mt-1.5 text-xl font-semibold md:text-2xl">{text(activity, "title")}</h4>
                          <p className="mt-1.5 max-w-3xl text-sm leading-6 text-white/55">{text(activity, "description")}</p>
                        </div>
                        {posterPath(activity) && <button type="button" onClick={() => openPoster(activity)} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-white/70 transition-colors hover:text-gold md:justify-self-end">{t("activities.viewPoster")} <ArrowUpRight className="h-4 w-4" /></button>}
                      </article>
                    ))}
                  </div>
                  {hasMorePast && (
                    <div className="mt-8 flex justify-center">
                      <button type="button" onClick={() => setPastVisibleCount((count) => count + PAST_PAGE_SIZE)} className="border border-gold px-6 py-3 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-deep">
                        {t("activities.loadMore", { count: archive.length - visibleArchive.length })}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <p className="border border-white/15 bg-white/[0.035] px-5 py-8 text-center text-sm text-white/55">{t("activities.noPast")}</p>
              )}
            </div>

            {hasMore && <ViewAllActivities />}
          </>
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto border-0 bg-[#f5f0e7] p-0 sm:max-w-4xl">
          {selected && <><DialogHeader className="sr-only"><DialogTitle>{selected.title}</DialogTitle><DialogDescription>{selected.description}</DialogDescription></DialogHeader><div className="mx-auto max-w-3xl"><img src={selected.image} alt={selected.title} className="h-auto w-full" /></div></>}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function StaticActivities({ mode }: { mode: ActivitiesMode }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<Poster | null>(null);
  const [pastVisibleCount, setPastVisibleCount] = useState(PAST_PAGE_SIZE);
  const weeklyPoster: Poster = { id: "weekly", image: weeklyZoom, titleKey: "activities.weekly.title", metaKey: "activities.weekly.meta", altKey: "activities.weekly.alt" };
  const workshopPoster: Poster = { id: "workshop", image: workshop, titleKey: "activities.workshop.title", metaKey: "activities.workshop.meta", altKey: "activities.workshop.alt" };
  const visiblePastActivities = pastActivities.slice(0, mode === "preview" ? PAST_PREVIEW_LIMIT : pastVisibleCount);
  const hasMorePast = mode === "full" && visiblePastActivities.length < pastActivities.length;

  return (
    <section id={mode === "preview" ? "activities" : undefined} className="section-anchor min-h-[60vh] overflow-hidden bg-deep py-20 text-white md:py-28">
      <div className="container mx-auto px-6 md:px-8">
        <ActivitiesHeader mode={mode} />

        <div className="mb-6 flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-gold shadow-[0_0_0_5px_rgba(201,155,80,0.14)]" />
          <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-gold">{t("activities.ongoingTitle")}</h3>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <article className="flex min-h-[27rem] flex-col justify-between border border-gold/30 bg-white/[0.045] p-7 transition-colors hover:bg-white/[0.07] md:p-10">
            <div>
              <div className="mb-10 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 bg-gold px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-deep"><Repeat2 className="h-3.5 w-3.5" />{t("activities.recurring")}</span>
                <span className="font-serif text-4xl text-white/15">01</span>
              </div>
              <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-gold">{t("activities.weekly.eyebrow")}</p>
              <h4 className="mt-3 max-w-md font-serif text-3xl leading-tight md:text-4xl">{t("activities.weekly.title")}</h4>
              <p className="mt-5 max-w-xl leading-7 text-white/60">{t("activities.weekly.desc")}</p>
            </div>
            <div>
              <div className="mt-8 grid gap-3 border-t border-white/15 pt-6 text-sm text-white/75 sm:grid-cols-2">
                <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-gold" />{t("activities.weekly.date")}</span>
                <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-gold" />18:30–19:30</span>
                <span className="flex items-center gap-2 sm:col-span-2"><MapPin className="h-4 w-4 text-gold" />{t("activities.weekly.location")}</span>
              </div>
              <button type="button" onClick={() => setSelected(weeklyPoster)} className="mt-7 inline-flex items-center gap-2 border border-gold px-5 py-3 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-deep">{t("activities.viewPoster")} <ArrowUpRight className="h-4 w-4" /></button>
            </div>
          </article>

          <article className="flex min-h-[27rem] flex-col justify-between border border-white/15 bg-white/[0.07] p-7 text-white transition-colors hover:bg-white/[0.1] md:p-10">
            <div>
              <div className="mb-10 flex items-center justify-between gap-4">
                <span className="bg-gold px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-deep">{t("activities.inProgress")}</span>
                <span className="font-serif text-4xl text-white/15">02</span>
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">{t("activities.workshop.eyebrow")}</p>
              <h4 className="mt-3 max-w-xl font-serif text-3xl leading-tight md:text-4xl">{t("activities.workshop.title")}</h4>
              <p className="mt-5 max-w-2xl leading-7 text-white/60">{t("activities.workshop.desc")}</p>
            </div>
            <div>
              <div className="mt-8 grid gap-3 border-t border-white/15 pt-6 text-sm text-white/75 sm:grid-cols-2">
                <span className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{t("activities.workshop.dates")}</span>
                <span className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />Point Cook Community Learning Centre</span>
              </div>
              <button type="button" onClick={() => setSelected(workshopPoster)} className="mt-7 inline-flex items-center gap-2 border border-gold px-5 py-3 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-deep">{t("activities.viewPoster")} <ArrowUpRight className="h-4 w-4" /></button>
            </div>
          </article>
        </div>

        <div className="mt-20 md:mt-24">
          <div className="mb-8 border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Archive</p>
            <h3 className="mt-2 font-serif text-3xl md:text-4xl">{t("activities.pastTitle")}</h3>
          </div>
          <div className="border-t border-white/15">
            {visiblePastActivities.map((activity, index) => (
              <article key={activity.id} className="grid gap-3 border-b border-white/15 py-5 md:grid-cols-[3rem_minmax(0,1fr)_auto] md:items-center md:gap-5 md:py-6">
                <span className="font-serif text-2xl text-gold/70">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">{t(activity.metaKey)} · {t("activities.completed")}</p>
                  <h4 className="mt-1.5 text-xl font-semibold md:text-2xl">{t(activity.titleKey)}</h4>
                  <p className="mt-1.5 max-w-3xl text-sm leading-6 text-white/55">{t(`activities.past.${activity.id}.desc`)}</p>
                </div>
                <button type="button" onClick={() => setSelected(activity)} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-white/70 transition-colors hover:text-gold md:justify-self-end">{t("activities.viewPoster")} <ArrowUpRight className="h-4 w-4" /></button>
              </article>
            ))}
          </div>
          {hasMorePast && (
            <div className="mt-8 flex justify-center">
              <button type="button" onClick={() => setPastVisibleCount((count) => count + PAST_PAGE_SIZE)} className="border border-gold px-6 py-3 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-deep">
                {t("activities.loadMore", { count: pastActivities.length - visiblePastActivities.length })}
              </button>
            </div>
          )}
        </div>

        {mode === "preview" && pastActivities.length > PAST_PREVIEW_LIMIT && <ViewAllActivities />}
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto border-0 bg-[#f5f0e7] p-0 sm:max-w-4xl">
          {selected && (
            <div className={selected.id === "workshop" ? "" : "mx-auto max-w-xl"}>
              <DialogHeader className="sr-only">
                <DialogTitle>{t(selected.titleKey)}</DialogTitle>
                <DialogDescription>{t(selected.metaKey)}</DialogDescription>
              </DialogHeader>
              <img src={selected.image} alt={t(selected.altKey)} className="h-auto w-full" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function Activities({ mode = "preview" }: { mode?: ActivitiesMode }) {
  const { t } = useTranslation();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [managedActivities, setManagedActivities] = useState<Activity[]>([]);

  useEffect(() => {
    let active = true;
    setLoadState("loading");
    void listPublishedActivities()
      .then((data) => {
        if (!active) return;
        setManagedActivities(data);
        setLoadState("success");
      })
      .catch(() => {
        if (active) setLoadState("error");
      });
    return () => { active = false; };
  }, []);

  if (loadState === "error") return <StaticActivities mode={mode} />;
  if (loadState === "success") return <ManagedActivities activities={managedActivities} mode={mode} />;

  return (
    <section id={mode === "preview" ? "activities" : undefined} className="section-anchor min-h-[60vh] overflow-hidden bg-deep py-20 text-white md:py-28">
      <div className="container mx-auto px-6 md:px-8">
        <ActivitiesHeader mode={mode} />
        <div role="status" className="grid gap-5 lg:grid-cols-2" aria-live="polite">
          <span className="sr-only">{t("activities.loading")}</span>
          {[0, 1].map((index) => <div key={index} className="min-h-[20rem] animate-pulse border border-white/10 bg-white/[0.035]" />)}
        </div>
      </div>
    </section>
  );
}

export function ActivitiesPage() {
  return <Activities mode="full" />;
}
