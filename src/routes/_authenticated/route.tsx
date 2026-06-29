import { Camera } from "lucide-react";
import { createFileRoute, Outlet, redirect, useRouter, useRouterState, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Droplets, CloudSun, BarChart3, Lightbulb,
  Activity, Bell, User, Settings as SettingsIcon, Sprout, Search, Sun, Moon, Globe, LogOut, Menu,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar, SidebarHeader, SidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/lib/theme";
import { useI18n, type Lang } from "@/lib/i18n";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex w-full flex-1 flex-col">
          <TopBar />
          <main className="flex-1 px-4 py-6 md:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppSidebar() {
  const { t } = useI18n();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const items = [
    { to: "/dashboard", label: t("dashboard"), icon: LayoutDashboard },
    { to: "/irrigation", label: t("irrigation"), icon: Droplets },
    { to: "/environment", label: t("environment"), icon: CloudSun },
    { to: "/animals", label: "Animal Detection", icon: Camera },
    { to: "/analytics", label: t("analytics"), icon: BarChart3 },
    { to: "/insights", label: t("insights"), icon: Lightbulb },
    { to: "/status", label: t("status"), icon: Activity },
    { to: "/notifications", label: t("notifications"), icon: Bell },
    { to: "/profile", label: t("profile"), icon: User },
    { to: "/settings", label: t("settings"), icon: SettingsIcon },
  ] as const;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className={`flex items-center gap-2 py-3 ${collapsed ? "justify-center px-0" : "px-2"}`}>
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Sprout className="h-4 w-4" />
          </div>
          {!collapsed && <span className="text-base font-bold">GreenFarm</span>}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild isActive={pathname === item.to} tooltip={item.label}>
                    <Link to={item.to} className={`flex items-center gap-2 ${collapsed ? "justify-center" : ""}`}>
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {!collapsed && <p className="px-3 py-2 text-xs text-muted-foreground">{t("tagline")}</p>}
      </SidebarFooter>
    </Sidebar>
  );
}

const NAV_ITEMS = [
  { to: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { to: "/irrigation", key: "irrigation", icon: Droplets },
  { to: "/environment", key: "environment", icon: CloudSun },
  
  { to: "/analytics", key: "analytics", icon: BarChart3 },
  { to: "/insights", key: "insights", icon: Lightbulb },
  { to: "/status", key: "status", icon: Activity },
  { to: "/notifications", key: "notifications", icon: Bell },
  { to: "/profile", key: "profile", icon: User },
  { to: "/settings", key: "settings", icon: SettingsIcon },
] as const;

function TopBar() {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const router = useRouter();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchQ, setSearchQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);


  const { data: profile } = useQuery({
    queryKey: ["profile-mini"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
      return data;
    },
  });

  const { data: unread } = useQuery({
    queryKey: ["notif-unread"],
    queryFn: async () => {
      const { count } = await supabase.from("notifications").select("*", { count: "exact", head: true }).eq("read", false);
      return count ?? 0;
    },
    refetchInterval: 15000,
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    router.invalidate();
    navigate({ to: "/auth", replace: true });
  }

  const initials = (profile?.full_name || profile?.email || "U").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur md:px-8">
      <SidebarTrigger className="md:hidden"><Menu className="h-5 w-5" /></SidebarTrigger>
      <SidebarTrigger className="hidden md:inline-flex" />
      <div className="relative ml-2 hidden max-w-md flex-1 md:block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={t("search")}
          className="pl-9"
          value={searchQ}
          onChange={(e) => { setSearchQ(e.target.value); setSearchOpen(true); }}
          onFocus={() => setSearchOpen(true)}
          onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const q = searchQ.trim().toLowerCase();
              const match = NAV_ITEMS.find((i) => t(i.key).toLowerCase().includes(q) || i.to.includes(q));
              if (match) { navigate({ to: match.to }); setSearchOpen(false); setSearchQ(""); }
            } else if (e.key === "Escape") {
              setSearchOpen(false);
            }
          }}
        />
        {searchOpen && searchQ.trim() && (
          <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-72 overflow-auto rounded-md border bg-popover p-1 shadow-md">
            {(() => {
              const q = searchQ.trim().toLowerCase();
              const matches = NAV_ITEMS.filter((i) => t(i.key).toLowerCase().includes(q) || i.to.includes(q));
              if (matches.length === 0) {
                return <div className="px-3 py-2 text-sm text-muted-foreground">{t("search")}: —</div>;
              }
              return matches.map((m) => (
                <button
                  key={m.to}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigate({ to: m.to });
                    setSearchOpen(false);
                    setSearchQ("");
                  }}
                >
                  <m.icon className="h-4 w-4 text-muted-foreground" />
                  <span>{t(m.key)}</span>
                </button>
              ));
            })()}
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1">
        <Button asChild variant="ghost" size="icon" className="relative">
          <Link to="/notifications">
            <Bell className="h-4 w-4" />
            {unread ? (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-destructive text-[10px] text-destructive-foreground">
                {unread > 9 ? "9+" : unread}
              </span>
            ) : null}
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon"><Globe className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t("language")}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {(["en", "hi", "ta", "te"] as Lang[]).map((l) => (
              <DropdownMenuItem key={l} onClick={() => setLang(l)}>
                {l === "en" ? "English" : l === "hi" ? "हिन्दी" : l === "ta" ? "தமிழ்" : "తెలుగు"}
                {lang === l && <Badge variant="secondary" className="ml-auto">✓</Badge>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon" onClick={toggle}>
          {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="text-sm font-semibold">{profile?.full_name || "User"}</div>
              <div className="text-xs text-muted-foreground">{profile?.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link to="/profile">{t("profile")}</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link to="/settings">{t("settings")}</Link></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" /> {t("signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
