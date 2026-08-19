import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FORM_TYPES } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { title: "التقارير الإحصائية | سَند" },
      { name: "description", content: "تقارير إحصائية عن الطالبات والجلسات والبرامج والنماذج، قابلة للطباعة." },
      { property: "og:title", content: "التقارير الإحصائية | سَند" },
      { property: "og:description", content: "ملخص إحصائي شامل لأعمال التوجيه والإرشاد." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReportsPage,
});

function ReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      const [students, sessions, programs, forms] = await Promise.all([
        supabase.from("students").select("status"),
        supabase.from("sessions").select("session_type, status"),
        supabase.from("programs").select("program_type, beneficiaries"),
        supabase.from("form_records").select("form_type"),
      ]);
      const tally = <T,>(rows: T[] | null, key: (r: T) => string) => {
        const m: Record<string, number> = {};
        for (const r of rows ?? []) {
          const k = key(r) || "غير محدد";
          m[k] = (m[k] ?? 0) + 1;
        }
        return m;
      };
      return {
        studentsTotal: students.data?.length ?? 0,
        sessionsTotal: sessions.data?.length ?? 0,
        programsTotal: programs.data?.length ?? 0,
        formsTotal: forms.data?.length ?? 0,
        beneficiaries: (programs.data ?? []).reduce((a, p) => a + (p.beneficiaries ?? 0), 0),
        byStudentStatus: tally(students.data, (r) => r.status),
        bySessionType: tally(sessions.data, (r) => r.session_type),
        byProgramType: tally(programs.data, (r) => r.program_type),
        byFormType: tally(forms.data, (r) => r.form_type),
      };
    },
  });

  if (isLoading || !data) {
    return (
      <>
        <PageHeader title="التقارير الإحصائية" subtitle="ملخص شامل لأعمال التوجيه والإرشاد" />
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-3xl" />
          ))}
        </div>
      </>
    );
  }

  const formLabel = (slug: string) => FORM_TYPES.find((f) => f.slug === slug)?.title ?? slug;

  return (
    <>
      <PageHeader
        title="التقارير الإحصائية"
        subtitle="ملخص شامل لأعمال التوجيه والإرشاد"
        action={
          <Button className="rounded-full" onClick={() => window.print()}>
            <Printer className="size-4" /> طباعة التقرير
          </Button>
        }
      />

      <div className="print-sheet space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Stat label="الطالبات" value={data.studentsTotal} />
          <Stat label="الجلسات" value={data.sessionsTotal} />
          <Stat label="البرامج" value={data.programsTotal} />
          <Stat label="المستفيدات" value={data.beneficiaries} />
          <Stat label="النماذج المحفوظة" value={data.formsTotal} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Breakdown title="الطالبات حسب الحالة" map={data.byStudentStatus} />
          <Breakdown title="الجلسات حسب النوع" map={data.bySessionType} />
          <Breakdown title="البرامج حسب النوع" map={data.byProgramType} />
          <Breakdown title="النماذج حسب الصنف" map={data.byFormType} labeler={formLabel} />
        </div>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-3xl bg-card p-6 shadow-soft">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-extrabold text-primary">{value}</p>
    </div>
  );
}

function Breakdown({
  title,
  map,
  labeler,
}: {
  title: string;
  map: Record<string, number>;
  labeler?: (k: string) => string;
}) {
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <section className="rounded-3xl bg-card p-6 shadow-soft">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا توجد بيانات بعد.</p>
      ) : (
        <ul className="space-y-3">
          {entries.map(([k, v]) => (
            <li key={k}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{labeler ? labeler(k) : k}</span>
                <span className="font-bold">{v}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(v / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
