import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, CalendarCheck, Sparkles, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useSession, useProfile } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "الرئيسية | سَند" },
      { name: "description", content: "لوحة متابعة أعمال التوجيه والإرشاد: الطالبات، الجلسات، البرامج والنماذج." },
      { property: "og:title", content: "الرئيسية | سَند" },
      { property: "og:description", content: "نظرة عامة على أعمال التوجيه والإرشاد الطلابي." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

async function fetchStats() {
  const [students, sessions, programs, forms, recent] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }),
    supabase.from("sessions").select("id", { count: "exact", head: true }),
    supabase.from("programs").select("id", { count: "exact", head: true }),
    supabase.from("form_records").select("id", { count: "exact", head: true }),
    supabase
      .from("sessions")
      .select("id, student_name, session_type, session_date, topic, status")
      .order("session_date", { ascending: false })
      .limit(6),
  ]);
  return {
    students: students.count ?? 0,
    sessions: sessions.count ?? 0,
    programs: programs.count ?? 0,
    forms: forms.count ?? 0,
    recent: recent.data ?? [],
  };
}

const cards = [
  { key: "students", label: "الطالبات", icon: Users, to: "/students" },
  { key: "sessions", label: "الجلسات", icon: CalendarCheck, to: "/sessions" },
  { key: "programs", label: "البرامج", icon: Sparkles, to: "/programs" },
  { key: "forms", label: "النماذج المحفوظة", icon: FileText, to: "/forms" },
] as const;

function Dashboard() {
  const { user } = useSession();
  const profile = useProfile(user);
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: fetchStats });

  return (
    <>
      <PageHeader
        title={`أهلًا ${profile?.full_name || "بكِ"} 👋`}
        subtitle={profile?.school_name || "نظرة عامة على أعمال التوجيه والإرشاد"}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.key}
            to={c.to}
            className="group rounded-3xl bg-card p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
          >
            <div className="flex items-center justify-between">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <c.icon className="size-5" />
              </div>
              {isLoading ? (
                <Skeleton className="h-9 w-12" />
              ) : (
                <span className="text-3xl font-extrabold text-primary">{data?.[c.key] ?? 0}</span>
              )}
            </div>
            <p className="mt-4 text-sm font-semibold text-muted-foreground">{c.label}</p>
          </Link>
        ))}
      </div>

      <section className="mt-8 rounded-3xl bg-card p-6 shadow-soft">
        <h2 className="mb-5 text-lg font-bold">آخر الجلسات</h2>
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        ) : data && data.recent.length > 0 ? (
          <ul className="space-y-3">
            {data.recent.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 px-5 py-4"
              >
                <div>
                  <p className="font-semibold">{s.student_name || "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.session_type} · {s.topic || "بدون موضوع"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{s.status}</Badge>
                  <span className="text-xs text-muted-foreground">{s.session_date}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="لا توجد جلسات بعد" text="ابدئي بتسجيل أول جلسة إرشادية من صفحة الجلسات." />
        )}
      </section>
    </>
  );
}
