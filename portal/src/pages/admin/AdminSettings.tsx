import { useAuth } from "@/auth/AuthProvider";
import { LockKeyhole, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AdminSettings() {
  const { t } = useTranslation();
  const { profile } = useAuth();

  return (
    <div className="mx-auto max-w-4xl">
      <section className="rounded-3xl border border-primary/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 border-b border-primary/10 pb-7 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-2xl font-semibold text-white">
            {(profile?.display_name || profile?.username || "A").slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-primary">{profile?.display_name || profile?.username}</h2>
            <p className="mt-1 text-sm text-foreground/50">@{profile?.username}</p>
          </div>
        </div>

        <div className="grid gap-4 pt-7 sm:grid-cols-2">
          <div className="rounded-2xl bg-secondary/60 p-5">
            <UserRound className="h-5 w-5 text-primary" />
            <p className="mt-3 text-xs uppercase tracking-wide text-foreground/40">{t("admin.settings.role")}</p>
            <p className="mt-1 font-semibold text-dark">{t("admin.settings.siteAdmin")}</p>
          </div>
          <div className="rounded-2xl bg-secondary/60 p-5">
            <LockKeyhole className="h-5 w-5 text-primary" />
            <p className="mt-3 text-xs uppercase tracking-wide text-foreground/40">{t("admin.settings.status")}</p>
            <p className="mt-1 font-semibold text-emerald-700">{t("admin.settings.active")}</p>
          </div>
        </div>

        <p className="mt-6 rounded-xl border border-dashed border-primary/15 px-4 py-4 text-sm leading-6 text-foreground/50">
          {t("admin.settings.placeholder")}
        </p>
      </section>
    </div>
  );
}
