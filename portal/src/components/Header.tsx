import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutDashboard, LogIn, LogOut, Menu, UserRound, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import logoUrl from "@/assets/logo.png";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";

const sectionIds = ["home", "about", "membership", "knowledge", "activities", "contact"];

function sectionForPath(pathname: string) {
  if (pathname.startsWith("/activities")) return "activities";
  if (pathname.startsWith("/knowledge")) return "knowledge";
  if (pathname.startsWith("/membership")) return "membership";
  return "";
}

export function Header() {
  const { t, i18n } = useTranslation();
  const { profile, isAdmin, loading: authLoading, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const accountRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { name: t("nav.home"), id: "home" },
    { name: t("nav.about"), id: "about" },
    { name: t("nav.membership"), id: "membership" },
    { name: t("knowledge.title"), id: "knowledge" },
    { name: t("nav.activities"), id: "activities" },
    { name: t("nav.contact"), id: "contact" },
  ];

  useEffect(() => {
    if (location.pathname !== "/") {
      setActiveSection(sectionForPath(location.pathname));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActiveSection(visible.target.id);
      },
      { rootMargin: "-24% 0px -60% 0px", threshold: [0, 0.2, 0.5] },
    );
    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [location.pathname]);

  useEffect(() => {
    setAccountOpen(false);
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const closeAccountMenu = (event: MouseEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", closeAccountMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeAccountMenu);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const goTo = (id: string) => {
    setIsOpen(false);
    if (location.pathname !== "/") {
      navigate(`/#${id}`);
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 0);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `/#${id}`);
  };

  const toggleLanguage = () => {
    void i18n.changeLanguage(i18n.language === "zh" ? "en" : "zh");
  };

  const handleSignOut = async () => {
    setAccountOpen(false);
    setIsOpen(false);
    await signOut();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-primary/10 bg-background/95 backdrop-blur-xl">
      <div className="container mx-auto flex h-20 items-center justify-between px-4 md:px-8">
        <button type="button" onClick={() => goTo("home")} className="flex items-center gap-3 text-left" aria-label={t("nav.home")}>
          <img src={logoUrl} alt="CMETA" className="h-16 w-auto object-contain" />
          <div className="hidden flex-col md:flex">
            <span className="text-base font-bold leading-tight text-primary">{t("footer.brand")}</span>
            <span className="mt-1 text-[11px] tracking-wide text-muted-foreground">{t("footer.brandSub")}</span>
          </div>
        </button>

        <nav className="hidden items-center gap-4 xl:flex" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => goTo(link.id)}
              className={cn(
                "relative py-2 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-left after:bg-gold after:transition-transform",
                activeSection === link.id ? "text-primary after:scale-x-100" : "text-foreground/65 after:scale-x-0 hover:text-primary",
              )}
            >
              {link.name}
            </button>
          ))}
          <Button variant="ghost" size="sm" onClick={toggleLanguage} className="ml-2 border-l border-primary/15 pl-5 text-primary">
            {t("nav.switchLang")}
          </Button>
          <Button size="sm" onClick={() => navigate("/membership/apply")} className="bg-primary px-4 text-white hover:bg-deep">
            {t("nav.join")}
          </Button>
          <div ref={accountRef} className="relative ml-1 border-l border-primary/15 pl-4">
            {authLoading ? (
              <span className="block h-8 w-20 animate-pulse rounded-lg bg-primary/8" />
            ) : isAdmin ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAccountOpen((value) => !value)}
                  className="gap-2 text-primary"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                >
                  <UserRound className="h-4 w-4" />
                  <span className="max-w-24 truncate">{profile?.display_name || profile?.username || t("nav.admin")}</span>
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", accountOpen && "rotate-180")} />
                </Button>
                {accountOpen && (
                  <div className="absolute right-0 top-11 z-50 w-52 overflow-hidden rounded-xl border border-primary/10 bg-background p-1.5 shadow-[0_16px_45px_rgba(7,39,32,0.16)]" role="menu">
                    <div className="border-b border-primary/10 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-dark">{profile?.display_name || profile?.username}</p>
                      <p className="mt-0.5 truncate text-xs text-foreground/45">@{profile?.username}</p>
                    </div>
                    <button type="button" onClick={() => navigate("/admin")} className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-foreground/70 transition hover:bg-primary/5 hover:text-primary" role="menuitem">
                      <LayoutDashboard className="h-4 w-4" />{t("nav.dashboard")}
                    </button>
                    <button type="button" onClick={() => void handleSignOut()} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-foreground/70 transition hover:bg-red-50 hover:text-red-700" role="menuitem">
                      <LogOut className="h-4 w-4" />{t("nav.logout")}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => navigate("/login")} className="gap-2 text-primary">
                <LogIn className="h-4 w-4" />{t("nav.login")}
              </Button>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-1 xl:hidden">
          <Button variant="ghost" size="sm" onClick={toggleLanguage}>{t("nav.switchLang")}</Button>
          <Button variant="ghost" size="icon" onClick={() => setIsOpen((value) => !value)} aria-label={isOpen ? "Close menu" : "Open menu"} aria-expanded={isOpen}>
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {isOpen && (
        <nav className="absolute inset-x-0 top-20 max-h-[calc(100vh-5rem)] overflow-y-auto border-b border-primary/10 bg-background px-5 py-5 shadow-xl xl:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-xl flex-col pb-[env(safe-area-inset-bottom)]">
            {navLinks.map((link) => (
              <button key={link.id} type="button" onClick={() => goTo(link.id)} className={cn("border-b border-primary/10 py-3 text-left text-base", activeSection === link.id ? "font-semibold text-primary" : "text-foreground/70")}>
                {link.name}
              </button>
            ))}
            <button type="button" onClick={() => { setIsOpen(false); navigate("/membership/apply"); }} className="mt-4 bg-primary px-4 py-3 text-left font-semibold text-white">
              {t("nav.join")}
            </button>
            <div className="mt-4 border-t border-primary/10 pt-3">
              {isAdmin ? (
                <>
                  <div className="mb-2 flex items-center gap-3 px-1 py-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                      {(profile?.display_name || profile?.username || "A").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-dark">{profile?.display_name || profile?.username}</p>
                      <p className="truncate text-xs text-foreground/45">@{profile?.username}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => { setIsOpen(false); navigate("/admin"); }} className="flex w-full items-center gap-3 rounded-lg px-1 py-3 text-left text-primary">
                    <LayoutDashboard className="h-5 w-5" />{t("nav.dashboard")}
                  </button>
                  <button type="button" onClick={() => void handleSignOut()} className="flex w-full items-center gap-3 rounded-lg px-1 py-3 text-left text-red-700">
                    <LogOut className="h-5 w-5" />{t("nav.logout")}
                  </button>
                </>
              ) : !authLoading && (
                <button type="button" onClick={() => { setIsOpen(false); navigate("/login"); }} className="flex w-full items-center gap-3 rounded-lg px-1 py-3 text-left font-semibold text-primary">
                  <LogIn className="h-5 w-5" />{t("nav.login")}
                </button>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
