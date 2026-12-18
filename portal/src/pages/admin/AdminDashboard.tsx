import { useAuth } from "@/auth/AuthProvider";
import { ArrowUpRight, CalendarDays, ClipboardList, Construction, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function AdminDashboard() {
  const { t } = useTranslation();
  const { profile } = useAuth();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-primary px-6 py-8 text-white shadow-[0_22px_55px_rgba(0,137,123,0.18)] sm:px-8 sm:py-10">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[40px] border-white/5" />
        <div className="absolute -bottom-24 right-32 h-52 w-52 rounded-full bg-gold/15 blur-2xl" />
        <div className="relative max-w-2xl">
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
            <ShieldCheck className="h-6 w-6 text-gold" />
          </div>
          <p className="text-sm text-white/65">{t("admin.dashboard.welcome")}</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">{profile?.display_name || profile?.username}</h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/65">{t("admin.dashboard.description")}</p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          { icon: ClipboardList, title: t("admin.applications.title"), description: t("admin.dashboard.cards.applicationsDesc"), to: "/admin/applications" },
          { icon: CalendarDays, title: t("admin.dashboard.cards.activities"), description: t("admin.dashboard.cards.activitiesDesc"), to: "/admin/activities" },
          { icon: Construction, title: t("admin.dashboard.cards.more"), description: t("admin.dashboard.cards.moreDesc") },
        ].map(({ icon: Icon, title, description, to }) => (
          <article key={title} className="group relative rounded-2xl border border-primary/10 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/8 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-5 w-5 text-foreground/20 transition group-hover:text-primary" />
            </div>
            <h3 className="mt-5 font-serif text-xl font-semibold text-dark">
              {to ? <Link to={to} className="after:absolute after:inset-0">{title}</Link> : title}
            </h3>
            <p className="mt-2 text-sm leading-6 text-foreground/55">{description}</p>
            {!to && <span className="mt-5 inline-block rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">{t("admin.comingSoon")}</span>}
          </article>
        ))}
      </section>
    </div>
  );
}
