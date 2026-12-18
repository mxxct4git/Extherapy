import { useAuth } from "@/auth/AuthProvider";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

interface SidebarProps {
  collapsed: boolean;
  mobile: boolean;
  onClose: () => void;
  onToggle: () => void;
}

function Sidebar({ collapsed, mobile, onClose, onToggle }: SidebarProps) {
  const { t } = useTranslation();
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  const links = [
    { to: "/admin", label: t("admin.nav.dashboard"), icon: LayoutDashboard, end: true },
    { to: "/admin/activities", label: t("admin.nav.activities"), icon: CalendarDays, end: false },
    { to: "/admin/applications", label: t("admin.nav.applications"), icon: ClipboardList, end: false },
  ];

  return (
    <div className="flex h-full flex-col bg-[#072720] text-white">
      <div className={cn("flex h-[4.5rem] shrink-0 items-center border-b border-white/10 lg:h-20", collapsed && !mobile ? "justify-center" : "gap-3 px-5")}>
        <img
          src="/favicon.png"
          alt={collapsed && !mobile ? "CMETA" : ""}
          className={cn("shrink-0 object-contain", collapsed && !mobile ? "h-10 w-10" : "h-12 w-12")}
        />
        {(!collapsed || mobile) && (
          <div className="min-w-0 flex-1">
            <p className="font-serif text-xl font-semibold leading-tight tracking-[0.08em]">CMETA</p>
            <p className="mt-1 truncate text-[11px] font-medium uppercase tracking-[0.18em] text-gold">{t("admin.portal")}</p>
          </div>
        )}
        {mobile && (
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white" aria-label={t("admin.closeMenu")}>
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-6" aria-label={t("admin.navigation")}>
        {(!collapsed || mobile) && <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">{t("admin.menu")}</p>}
        <div className="space-y-1.5">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              title={collapsed && !mobile ? label : undefined}
              className={({ isActive }) => cn(
                "flex h-11 items-center rounded-xl text-sm font-medium transition",
                collapsed && !mobile ? "justify-center px-0" : "gap-3 px-3",
                isActive ? "bg-primary text-white shadow-lg shadow-black/10" : "text-white/60 hover:bg-white/[0.08] hover:text-white",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {(!collapsed || mobile) && <span>{label}</span>}
            </NavLink>
          ))}
        </div>
        {(!collapsed || mobile) && (
          <div className="mt-8 rounded-xl border border-dashed border-white/10 px-4 py-5 text-center text-xs leading-5 text-white/35">
            {t("admin.placeholder")}
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 p-3">
        {(!collapsed || mobile) && (
          <div className="mb-3 flex items-center gap-3 px-3 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/80 text-sm font-semibold">
              {(profile?.display_name || profile?.username || "A").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{profile?.display_name || profile?.username}</p>
              <p className="truncate text-[11px] text-white/40">@{profile?.username}</p>
            </div>
          </div>
        )}

        <NavLink
          to="/admin/settings"
          onClick={onClose}
          title={collapsed && !mobile ? t("admin.nav.settings") : undefined}
          className={({ isActive }) => cn(
            "flex h-10 items-center rounded-lg text-sm transition",
            collapsed && !mobile ? "justify-center" : "gap-3 px-3",
            isActive ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/[0.08] hover:text-white",
          )}
        >
          <Settings className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || mobile) && <span>{t("admin.nav.settings")}</span>}
        </NavLink>
        <button
          type="button"
          onClick={() => navigate("/")}
          title={collapsed && !mobile ? t("admin.nav.website") : undefined}
          className={cn("flex h-10 w-full items-center rounded-lg text-sm text-white/55 transition hover:bg-white/[0.08] hover:text-white", collapsed && !mobile ? "justify-center" : "gap-3 px-3")}
        >
          <ExternalLink className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || mobile) && <span>{t("admin.nav.website")}</span>}
        </button>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          title={collapsed && !mobile ? t("admin.nav.logout") : undefined}
          className={cn("flex h-10 w-full items-center rounded-lg text-sm text-white/55 transition hover:bg-red-500/10 hover:text-red-200", collapsed && !mobile ? "justify-center" : "gap-3 px-3")}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || mobile) && <span>{t("admin.nav.logout")}</span>}
        </button>
      </div>

      {!mobile && (
        <button
          type="button"
          onClick={onToggle}
          className="absolute -right-3 top-28 flex h-7 w-7 items-center justify-center rounded-full border border-primary/20 bg-background text-primary shadow-md transition hover:bg-primary hover:text-white"
          aria-label={collapsed ? t("admin.expandMenu") : t("admin.collapseMenu")}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

export function AdminLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("cmeta-admin-sidebar") === "collapsed");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value;
      localStorage.setItem("cmeta-admin-sidebar", next ? "collapsed" : "expanded");
      return next;
    });
  };

  const titles: Record<string, string> = {
    activities: t("admin.activities.title"),
    applications: t("admin.applications.title"),
    settings: t("admin.settings.title"),
  };
  const pageTitle = titles[location.pathname.split("/")[2]] ?? t("admin.dashboard.title");

  return (
    <div className="flex min-h-screen bg-[#f4f7f5] text-foreground">
      <aside className={cn("relative hidden shrink-0 transition-[width] duration-300 lg:block", collapsed ? "w-[76px]" : "w-[268px]")}>
        <div className="fixed inset-y-0 left-0 z-30" style={{ width: collapsed ? 76 : 268 }}>
          <Sidebar collapsed={collapsed} mobile={false} onClose={() => undefined} onToggle={toggleCollapsed} />
        </div>
      </aside>

      {mobileOpen && (
        <button type="button" className="fixed inset-0 z-40 bg-[#031a15]/55 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} aria-label={t("admin.closeMenu")} />
      )}
      <aside className={cn("fixed inset-y-0 left-0 z-50 w-[min(84vw,300px)] transform transition-transform duration-300 lg:hidden", mobileOpen ? "translate-x-0" : "-translate-x-full")}>
        <Sidebar collapsed={false} mobile onClose={() => setMobileOpen(false)} onToggle={() => undefined} />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[4.5rem] items-center justify-between border-b border-primary/10 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:h-20 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/10 text-primary hover:bg-primary/5 lg:hidden" aria-label={t("admin.openMenu")}>
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">{t("admin.portal")}</p>
              <h1 className="mt-1 truncate font-serif text-xl font-semibold text-primary sm:text-2xl">{pageTitle}</h1>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-xs text-foreground/45 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {t("admin.secureSession")}
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
