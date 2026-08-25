import { createFileRoute, Outlet, Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Sparkles,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  HeartHandshake,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useSession, useProfile, useSignOut } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthenticatedLayout,
});

const nav = [
  { to: "/dashboard", label: "الرئيسية", icon: LayoutDashboard },
  { to: "/students", label: "الطالبات", icon: Users },
  { to: "/sessions", label: "الجلسات", icon: CalendarCheck },
  { to: "/programs", label: "البرامج", icon: Sparkles },
  { to: "/forms", label: "النماذج الرسمية", icon: FileText },
  { to: "/reports", label: "التقارير", icon: BarChart3 },
  { to: "/settings", label: "الإعدادات", icon: Settings },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex flex-col gap-1.5">
      {nav.map((item) => {
        const active = pathname === item.to || pathname.startsWith(item.to + "/");
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const { user } = useSession();
  const profile = useProfile(user);
  const signOut = useSignOut();

  return (
    <div className="flex h-full flex-col bg-sidebar p-5 text-sidebar-foreground">
      <Link to="/dashboard" onClick={onNavigate} className="mb-8 flex items-center gap-3 px-2">
        <HeartHandshake className="size-8 text-sidebar-primary" />
        <div>
          <p className="text-xl font-extrabold leading-none">سَند</p>
          <p className="mt-1 text-[11px] text-sidebar-foreground/60">التوجيه والإرشاد الطلابي</p>
        </div>
      </Link>

      <NavLinks onNavigate={onNavigate} />

      <div className="mt-auto space-y-3 pt-6">
        <div className="rounded-2xl bg-sidebar-accent/70 p-4">
          <p className="truncate text-sm font-bold">{profile?.full_name || "المرشدة الطلابية"}</p>
          <p className="truncate text-[11px] text-sidebar-foreground/60">
            {profile?.school_name || user?.email}
          </p>
        </div>
        <button
          onClick={() => void signOut()}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <LogOut className="size-5" />
          تسجيل الخروج
        </button>
      </div>
    </div>
  );
}

function AuthenticatedLayout() {
  const { authed, loading } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !authed) {
      void router.navigate({
        to: "/auth",
        search: { redirect: window.location.pathname },
        replace: true,
      });
    }
  }, [loading, authed, router]);

  if (loading || !authed) {

    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-72 lg:block">
        <SidebarContent />
      </aside>

      <div className="lg:mr-72">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-background/80 px-4 py-3 backdrop-blur lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 border-0 p-0">
              <SheetTitle className="sr-only">القائمة</SheetTitle>
              <SidebarContent onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="text-lg font-extrabold">سَند</span>
        </header>

        <main className="p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
