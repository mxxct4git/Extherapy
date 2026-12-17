import { useAuth } from "@/auth/AuthProvider";
import logoUrl from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function Login() {
  const { t } = useTranslation();
  const { signIn, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && isAdmin) navigate("/", { replace: true });
  }, [authLoading, isAdmin, navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await signIn(email, password);
      navigate("/", { replace: true });
    } catch (signInError) {
      const code = signInError instanceof Error ? signInError.message : "INVALID_CREDENTIALS";
      setError(code === "ADMIN_ACCESS_REQUIRED" ? t("auth.errors.access") : t("auth.errors.credentials"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative isolate min-h-[calc(100vh-5rem)] overflow-hidden bg-secondary/25 px-4 py-10 sm:px-6 sm:py-16">
      <div className="pointer-events-none absolute -left-28 top-16 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-4 h-80 w-80 rounded-full bg-gold/15 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-primary/10 bg-card shadow-[0_28px_80px_rgba(7,39,32,0.14)] lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative hidden min-h-[620px] overflow-hidden bg-primary p-12 text-white lg:flex lg:flex-col">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,0.16),transparent_35%),radial-gradient(circle_at_90%_90%,rgba(206,170,92,0.25),transparent_40%)]" />
          <div className="relative flex flex-1 items-center">
            <div>
              <p className="max-w-sm font-serif text-4xl leading-tight">{t("auth.panelTitle")}</p>
              <p className="mt-5 max-w-sm text-sm leading-7 text-white/70">{t("auth.panelDescription")}</p>
            </div>
          </div>

          <p className="relative text-xs tracking-wide text-white/45">Healing from the Outside In, Naturally.</p>
        </div>

        <div className="flex min-h-[560px] items-center px-6 py-10 sm:px-12 lg:min-h-[620px] lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <img src={logoUrl} alt="CMETA" className="h-14 w-auto" />
              <div>
                <p className="font-serif font-semibold text-primary">{t("footer.brand")}</p>
                <p className="text-[10px] tracking-[0.16em] text-muted-foreground">CMETA AUSTRALIA</p>
              </div>
            </div>

            <p className="section-kicker">ADMIN PORTAL</p>
            <h1 className="font-serif text-3xl font-semibold text-primary sm:text-4xl">{t("auth.title")}</h1>
            <p className="mt-3 text-sm leading-6 text-foreground/60">{t("auth.description")}</p>

            <form className="mt-9 space-y-5" onSubmit={handleSubmit}>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-dark">{t("auth.email")}</span>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary/55" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    inputMode="email"
                    required
                    className="h-12 w-full rounded-xl border border-primary/15 bg-background pl-12 pr-4 text-base outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    placeholder={t("auth.emailPlaceholder")}
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-dark">{t("auth.password")}</span>
                <span className="relative block">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary/55" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                    className="h-12 w-full rounded-xl border border-primary/15 bg-background pl-12 pr-12 text-base outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    placeholder={t("auth.passwordPlaceholder")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-foreground/45 transition hover:bg-primary/5 hover:text-primary"
                    aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </span>
              </label>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {error}
                </div>
              )}

              <Button type="submit" disabled={submitting || authLoading} className="h-12 w-full rounded-xl bg-primary text-base text-white shadow-lg shadow-primary/15 hover:bg-deep">
                {submitting ? (
                  <><span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />{t("auth.signingIn")}</>
                ) : t("auth.submit")}
              </Button>
            </form>

            <button type="button" onClick={() => navigate("/")} className="mt-7 inline-flex items-center gap-2 text-sm text-foreground/55 transition hover:text-primary">
              <ArrowLeft className="h-4 w-4" />
              {t("auth.backHome")}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
