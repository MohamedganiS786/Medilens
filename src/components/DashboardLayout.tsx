import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Settings,
  Stethoscope,
  Sun,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMyContext } from "@/lib/auth.functions";
import { listNotifications } from "@/lib/notifications.functions";
import type { AppRole } from "@/lib/medilens-types";
import { Logo } from "@/components/Logo";

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}

const NAV: Record<AppRole, NavItem[]> = {
  patient: [
    { label: "Dashboard", to: "/patient", icon: LayoutDashboard, exact: true },
    { label: "Upload Report", to: "/patient/upload", icon: Upload },
    { label: "My Reports", to: "/patient/reports", icon: FileText },
    { label: "AI Chat", to: "/patient/chat", icon: MessageSquareText },
    { label: "Notifications", to: "/patient/notifications", icon: Bell },
    { label: "Profile", to: "/patient/profile", icon: User },
    { label: "Settings", to: "/patient/settings", icon: Settings },
  ],
  doctor: [
    { label: "Dashboard", to: "/doctor", icon: LayoutDashboard, exact: true },
    { label: "Review Reports", to: "/doctor/reports", icon: Stethoscope },
    { label: "Patients", to: "/doctor/patients", icon: Users },
    { label: "Notifications", to: "/doctor/notifications", icon: Bell },
    { label: "Profile", to: "/doctor/profile", icon: User },
    { label: "Settings", to: "/doctor/settings", icon: Settings },
  ],
  admin: [
    { label: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true },
    { label: "Users", to: "/admin/users", icon: Users },
    { label: "Reports", to: "/admin/reports", icon: FileText },
    { label: "Notifications", to: "/admin/notifications", icon: Bell },
    { label: "Profile", to: "/admin/profile", icon: User },
    { label: "Settings", to: "/admin/settings", icon: Settings },
  ],
};

const ROLE_LABEL: Record<AppRole, string> = {
  patient: "Patient",
  doctor: "Doctor",
  admin: "Administrator",
};

export function useMe() {
  const fetchMe = useServerFn(getMyContext);
  return useQuery({ queryKey: ["me"], queryFn: () => fetchMe(), staleTime: 60_000 });
}

export function DashboardLayout({
  role,
  title,
  children,
}: {
  role: AppRole;
  title: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const fetchNotifications = useServerFn(listNotifications);
  const { data: notif } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => fetchNotifications(),
    refetchInterval: 30_000,
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const unread = notif?.unreadCount ?? 0;
  const items = NAV[role];

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("medilens-theme", isDark ? "dark" : "light");
  }

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex items-center gap-2 px-5 py-6">
        <Logo className="h-9 w-9 rounded-xl" />
        <span className="font-display text-lg font-bold text-foreground">MediLens</span>
      </Link>
      <nav className="flex-1 space-y-1 px-3">
        {items.map((item) => {
          const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <item.icon className="h-4.5 w-4.5" />
              {item.label}
              {item.label === "Notifications" && unread > 0 && (
                <span className="ml-auto rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground">
                  {unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
            {(me?.profile?.full_name || "U").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {me?.profile?.full_name || "User"}
            </p>
            <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-4.5 w-4.5" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 glass-card rounded-none border-y-0 border-l-0 lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-card shadow-card">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1 text-muted-foreground hover:bg-muted"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 glass-card rounded-none border-x-0 border-t-0">
          <div className="flex items-center justify-between px-4 py-3 md:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-lg font-bold text-foreground md:text-xl">{title}</h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="rounded-xl p-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Toggle dark mode"
              >
                <Sun className="h-4.5 w-4.5 dark:hidden" />
                <Moon className="hidden h-4.5 w-4.5 dark:block" />
              </button>
              <Link
                to={`/${role}/notifications`}
                className="relative rounded-xl p-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
                )}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>

        <footer className="px-4 py-4 text-center text-xs text-muted-foreground md:px-8">
          Designed and Developed by{" "}
          <span className="bg-clip-text font-bold text-transparent gradient-hero">Team TensorTech</span>
        </footer>
      </div>
    </div>
  );
}
