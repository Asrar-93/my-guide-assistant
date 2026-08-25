import { createFileRoute, Link } from "@tanstack/react-router";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowRight,
  CalendarCheck,
  FileText,
  Phone,
  Plus,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SESSION_TYPES } from "@/lib/constants";

export const Route = createFileRoute(
  "/_authenticated/students_/$studentId",
)({
  head: () => ({
    meta: [
      { title: "ملف الطالبة | سَند" },
      {
        name: "description",
        content: "الملف الإرشادي للطالبة: البيانات والجلسات والنماذج المرتبطة.",
      },
      { property: "og:title", content: "ملف الطالبة | سَند" },
      {
        property: "og:description",
        content: "عرض الملف الإرشادي الكامل للطالبة.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudentDetails,
});

function StudentDetails() {
  const { studentId } = Route.useParams();
  
  const { data, isLoading, error } = useQuery({
    queryKey: ["student", studentId],
    queryFn: async () => {
      const [student, sessions, forms] = await Promise.all([
        supabase.from("students").select("*").eq("id", studentId).maybeSingle(),

        supabase
          .from("sessions")
          .select(
  "id, session_type, session_date, topic, action_taken, recommendation, status",)
          .eq("student_id", studentId)
          .order("session_date", { ascending: false }),

        supabase
          .from("form_records")
          .select("id, form_type, title, record_date")
          .eq("student_id", studentId)
          .order("record_date", { ascending: false }),
      ]);

      if (student.error) throw student.error;
      if (sessions.error) throw sessions.error;
      if (forms.error) throw forms.error;

      return {
        student: student.data,
        sessions: sessions.data ?? [],
        forms: forms.data ?? [],
      };
    },
  });
  const qc = useQueryClient();
const [sessionOpen, setSessionOpen] = useState(false);

const addSession = useMutation({
  mutationFn: async (values: {
    session_type: string;
    session_date: string;
    topic: string;
    action_taken: string;
    recommendation: string;
    status: string;
  }) => {
    const { error } = await supabase.from("sessions").insert({
      student_id: studentId,
      student_name: data?.student?.full_name ?? "",
      ...values,
    });

    if (error) throw error;
  },

  onSuccess: () => {
    toast.success("تم تسجيل الجلسة بنجاح");
    setSessionOpen(false);
    void qc.invalidateQueries({ queryKey: ["student", studentId] });
    void qc.invalidateQueries({ queryKey: ["sessions"] });
    void qc.invalidateQueries({ queryKey: ["dashboard"] });
  },

  onError: () => {
    toast.error("تعذّر حفظ الجلسة، حاولي مرة أخرى");
  },
});

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full rounded-3xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-3xl" />
          <Skeleton className="h-80 rounded-3xl lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState title="تعذر تحميل ملف الطالبة" />
    );
  }

  if (!data?.student) {
    return (
      <EmptyState title="الطالبة غير موجودة" />
    );
  }

  const s = data.student;

  const statusLabel = s.status || "غير محدد";

  const statusClass =
    statusLabel === "نشطة" || statusLabel === "نشط"
      ? "bg-emerald-100 text-emerald-700"
      : statusLabel === "متابعة"
        ? "bg-amber-100 text-amber-700"
        : "bg-purple-100 text-purple-700";

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.full_name}
        subtitle={`${s.grade}${s.classroom ? ` · ${s.classroom}` : ""}`}
        action={
  <div className="flex flex-wrap items-center gap-2">
    <Button
      className="rounded-full"
      onClick={() => setSessionOpen(true)}
    >
      <Plus className="size-4" />
      إضافة جلسة
    </Button>

    <Button asChild variant="outline" className="rounded-full">
      <Link to="/students">
        <ArrowRight className="size-4" />
        رجوع للطالبات
      </Link>
    </Button>
  </div>
}
      />
<Dialog open={sessionOpen} onOpenChange={setSessionOpen}>
  <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
    <DialogHeader>
      <DialogTitle>تسجيل جلسة جديدة</DialogTitle>
    </DialogHeader>

    <form
      onSubmit={(e) => {
        e.preventDefault();

        const fd = new FormData(e.currentTarget);

        addSession.mutate({
          session_type: String(fd.get("session_type") || ""),
          session_date: String(fd.get("session_date") || ""),
          topic: String(fd.get("topic") || ""),
          action_taken: String(fd.get("action_taken") || ""),
          recommendation: String(fd.get("recommendation") || ""),
          status: String(fd.get("status") || "مكتملة"),
        });
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      {/* الطالبة محددة تلقائيًا */}
      <div className="rounded-2xl bg-muted/50 p-4 sm:col-span-2">
        <p className="text-xs text-muted-foreground">الطالبة</p>
        <p className="mt-1 font-bold">{s.full_name}</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="session_type">نوع الجلسة</Label>
        <select
          id="session_type"
          name="session_type"
          defaultValue={SESSION_TYPES[0]}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          {SESSION_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="session_date">تاريخ الجلسة</Label>
        <Input
          id="session_date"
          name="session_date"
          type="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
        />
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="topic">موضوع الجلسة</Label>
        <Input
          id="topic"
          name="topic"
          placeholder="اكتبي موضوع الجلسة"
        />
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="action_taken">الإجراءات المتخذة</Label>
        <Textarea
          id="action_taken"
          name="action_taken"
          rows={3}
          placeholder="اكتبي الإجراءات المتخذة..."
        />
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="recommendation">التوصيات</Label>
        <Textarea
          id="recommendation"
          name="recommendation"
          rows={3}
          placeholder="اكتبي التوصيات والمتابعة..."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">الحالة</Label>
        <select
          id="status"
          name="status"
          defaultValue="مكتملة"
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option>مكتملة</option>
          <option>تحتاج متابعة</option>
          <option>مؤجلة</option>
        </select>
      </div>

      <DialogFooter className="sm:col-span-2">
        <Button
          type="submit"
          className="rounded-full"
          disabled={addSession.isPending}
        >
          {addSession.isPending ? "جاري الحفظ..." : "حفظ الجلسة"}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>

      {/* بطاقة تعريف الطالبة */}
      <section className="rounded-3xl bg-card p-6 shadow-soft">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UserRound className="size-8" />
            </div>

            <div>
              <h2 className="text-xl font-extrabold">{s.full_name}</h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {s.grade}
                {s.classroom ? ` · فصل ${s.classroom}` : ""}
              </p>
            </div>
          </div>

          <Badge className={`rounded-full px-4 py-2 ${statusClass}`}>
            {statusLabel}
          </Badge>
        </div>
      </section>

      {/* الإحصائيات */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={CalendarCheck}
          label="الجلسات"
          value={data.sessions.length}
        />

        <StatCard
          icon={FileText}
          label="النماذج"
          value={data.forms.length}
        />

        <StatCard
          icon={Users}
          label="الصف"
          value={s.classroom || "—"}
        />
      </div>
      {/* المحتوى الرئيسي */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* البيانات الأساسية */}
        <section className="rounded-3xl bg-card p-6 shadow-soft">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserRound className="size-5" />
            </div>

            <div>
              <h2 className="text-lg font-bold">البيانات الأساسية</h2>
              <p className="text-xs text-muted-foreground">
                المعلومات الأساسية للطالبة
              </p>
            </div>
          </div>

          <dl className="space-y-1">
            <Row label="رقم الهوية" value={s.national_id} />
            <Row label="الصف" value={s.grade} />
            <Row label="الفصل" value={s.classroom} />
            <Row label="الحالة" value={s.status} />
            <Row label="جوال الطالبة" value={s.phone} />
            <Row label="ولي الأمر" value={s.guardian_name} />
            <Row label="جوال ولي الأمر" value={s.guardian_phone} />
          </dl>


          {s.notes && (
            <div className="mt-5 rounded-2xl bg-muted/50 p-4">
              <p className="mb-2 text-sm font-bold">ملاحظات</p>
              <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                {s.notes}
              </p>
            </div>
          )}
        </section>

        {/* الجلسات والنماذج */}
        <section className="space-y-6 lg:col-span-2">
          {/* الجلسات */}
          <div className="rounded-3xl bg-card p-6 shadow-soft">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">الجلسات الإرشادية</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  سجل الجلسات المرتبطة بالطالبة
                </p>
              </div>

              <Badge variant="secondary" className="rounded-full">
                {data.sessions.length} جلسة
              </Badge>
            </div>

            {data.sessions.length === 0 ? (
              <EmptyState title="لا توجد جلسات مسجّلة لهذه الطالبة" />
            ) : (
              <ul className="space-y-3">
                {data.sessions.map((session) => (
                  <li
                    key={session.id}
                    className="rounded-2xl border bg-muted/30 p-4 transition-colors hover:bg-muted/50"
                  >
                    <details>
                      <summary className="cursor-pointer list-none">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold">
                              {session.topic ||
                                session.session_type ||
                                "جلسة إرشادية"}
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              {session.session_type || "—"}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className="rounded-full"
                            >
                              {session.status || "—"}
                            </Badge>

                            <span className="text-xs text-muted-foreground">
                              {session.session_date || "—"}
                            </span>
                          </div>
                        </div>
                      </summary>

                      <div className="mt-4 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2">
                        <div className="rounded-2xl bg-background p-4">
                          <p className="mb-2 text-xs font-bold text-muted-foreground">
                            موضوع الجلسة
                          </p>
                          <p className="leading-7">
                            {session.topic || "—"}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-background p-4">
                          <p className="mb-2 text-xs font-bold text-muted-foreground">
                            نوع الجلسة
                          </p>
                          <p className="leading-7">
                            {session.session_type || "—"}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-background p-4 sm:col-span-2">
                          <p className="mb-2 text-xs font-bold text-muted-foreground">
                            الإجراءات المتخذة
                          </p>
                          <p className="whitespace-pre-wrap leading-7">
                            {session.action_taken ||
                              "لا توجد إجراءات مسجلة"}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-background p-4 sm:col-span-2">
                          <p className="mb-2 text-xs font-bold text-muted-foreground">
                            التوصيات
                          </p>
                          <p className="whitespace-pre-wrap leading-7">
                            {session.recommendation ||
                              "لا توجد توصيات مسجلة"}
                          </p>
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* النماذج المرتبطة */}
          <div className="rounded-3xl bg-card p-6 shadow-soft">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">النماذج المرتبطة</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  النماذج والسجلات الرسمية الخاصة بالطالبة
                </p>
              </div>

              <Badge variant="secondary" className="rounded-full">
                {data.forms.length} نموذج
              </Badge>
            </div>

            {data.forms.length === 0 ? (
              <EmptyState title="لا توجد نماذج مرتبطة بهذه الطالبة" />
            ) : (
              <ul className="space-y-3">
                {data.forms.map((form) => (
                  <li
                    key={form.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-muted/30 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <FileText className="size-5" />
                      </div>

                      <div>
                        <p className="font-semibold">
                          {form.title || form.form_type || "نموذج"}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {form.form_type || "—"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">
                        {form.record_date || "—"}
                      </span>

                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                      >
                        <Link
                          to="/forms/$slug"
                          params={{ slug: form.form_type }}
                          search={{ recordId: form.id }}
                        >
                          عرض النموذج
                        </Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarCheck;
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft">
      <div className="flex items-center gap-4">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>

        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-extrabold">{value}</p>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-3 last:border-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-left text-sm font-semibold">{value || "—"}</dd>
    </div>
  );
}