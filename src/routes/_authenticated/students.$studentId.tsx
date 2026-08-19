import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/students/$studentId")({
  head: () => ({
    meta: [
      { title: "ملف الطالبة | سَند" },
      { name: "description", content: "الملف الإرشادي للطالبة: البيانات والجلسات والنماذج المرتبطة." },
      { property: "og:title", content: "ملف الطالبة | سَند" },
      { property: "og:description", content: "عرض الملف الإرشادي الكامل للطالبة." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudentDetails,
});

function StudentDetails() {
  const { studentId } = Route.useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["student", studentId],
    queryFn: async () => {
      const [student, sessions, forms] = await Promise.all([
        supabase.from("students").select("*").eq("id", studentId).maybeSingle(),
        supabase
          .from("sessions")
          .select("id, session_type, session_date, topic, status")
          .eq("student_id", studentId)
          .order("session_date", { ascending: false }),
        supabase
          .from("form_records")
          .select("id, form_type, title, record_date")
          .eq("student_id", studentId)
          .order("record_date", { ascending: false }),
      ]);
      return {
        student: student.data,
        sessions: sessions.data ?? [],
        forms: forms.data ?? [],
      };
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full rounded-3xl" />;
  if (!data?.student) return <EmptyState title="الطالبة غير موجودة" />;

  const s = data.student;

  return (
    <>
      <PageHeader
        title={s.full_name}
        subtitle={`${s.grade}${s.classroom ? ` · ${s.classroom}` : ""}`}
        action={
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/students">
              <ArrowRight className="size-4" /> رجوع
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl bg-card p-6 shadow-soft">
          <h2 className="mb-4 text-lg font-bold">البيانات الأساسية</h2>
          <dl className="space-y-3 text-sm">
            <Row label="رقم الهوية" value={s.national_id} />
            <Row label="الحالة" value={s.status} />
            <Row label="جوال الطالبة" value={s.phone} />
            <Row label="ولي الأمر" value={s.guardian_name} />
            <Row label="جوال ولي الأمر" value={s.guardian_phone} />
            <Row label="ملاحظات" value={s.notes} />
          </dl>
        </section>

        <section className="rounded-3xl bg-card p-6 shadow-soft lg:col-span-2">
          <h2 className="mb-4 text-lg font-bold">الجلسات ({data.sessions.length})</h2>
          {data.sessions.length === 0 ? (
            <EmptyState title="لا توجد جلسات مسجّلة لهذه الطالبة" />
          ) : (
            <ul className="space-y-3">
              {data.sessions.map((x) => (
                <li
                  key={x.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 px-5 py-4"
                >
                  <div>
                    <p className="font-semibold">{x.topic || x.session_type}</p>
                    <p className="text-xs text-muted-foreground">{x.session_type}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">{x.status}</Badge>
                    <span className="text-xs text-muted-foreground">{x.session_date}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h2 className="mb-4 mt-8 text-lg font-bold">النماذج المرتبطة ({data.forms.length})</h2>
          {data.forms.length === 0 ? (
            <EmptyState title="لا توجد نماذج مرتبطة" />
          ) : (
            <ul className="space-y-3">
              {data.forms.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-5 py-4"
                >
                  <span className="font-semibold">{f.title || f.form_type}</span>
                  <span className="text-xs text-muted-foreground">{f.record_date}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between gap-4 border-b pb-2 last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-left font-medium">{value || "—"}</dd>
    </div>
  );
}
