import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SESSION_TYPES } from "@/lib/constants";
import { useSession, useProfile } from "@/lib/auth";
export const Route = createFileRoute("/_authenticated/sessions")({
  head: () => ({
    meta: [
      { title: "الجلسات الإرشادية | سَند" },
      {
        name: "description",
        content: "توثيق الجلسات الإرشادية: النوع، الموضوع، الإجراءات والتوصيات.",
      },
      { property: "og:title", content: "الجلسات الإرشادية | سَند" },
      { property: "og:description", content: "سجل الجلسات الإرشادية للطالبات." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SessionsPage,
});

type SessionRow = {
  id: string;
  student_id: string | null;
  student_name: string;
  session_type: string;
  session_date: string;
  topic: string;
  action_taken: string | null;
  recommendation: string | null;
  status: string;
};

const schema = z.object({
  student_id: z.string().uuid().nullable(),
  student_name: z.string().trim().min(2, "اختاري الطالبة أو اكتبي الاسم").max(120),
  session_type: z.string().max(60),
  session_date: z.string().min(4, "حددي تاريخ الجلسة"),
  topic: z.string().trim().min(2, "اكتبي موضوع الجلسة").max(200),
  action_taken: z.string().trim().max(2000),
  recommendation: z.string().trim().max(2000),
  status: z.string().max(30),
});

const STATUSES = ["مكتملة", "تحتاج متابعة", "مؤجلة"];

function SessionsPage() {
  const qc = useQueryClient();

  const { user } = useSession();
  const profile = useProfile(user);

  const [open, setOpen] = useState(false);

  const [editing, setEditing] = useState<SessionRow | null>(null);

  const [printingSession, setPrintingSession] = useState<SessionRow | null>(null);

  
  const [toDelete, setToDelete] = useState<SessionRow | null>(null);
  useEffect(() => {
  if (!printingSession) return;

  const timer = window.setTimeout(() => {
    window.print();
  }, 100);

  return () => window.clearTimeout(timer);
}, [printingSession]);

  const { data, isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .order("session_date", { ascending: false });
      if (error) throw error;
      return data as SessionRow[];
    },
  });

  const { data: students } = useQuery({
    queryKey: ["students-lite"],
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, full_name").order("full_name");
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      if (editing) {
        const { error } = await supabase.from("sessions").update(values).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("sessions").insert(values);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "تم تحديث الجلسة" : "تم تسجيل الجلسة");
      setOpen(false);
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ["sessions"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: () => toast.error("تعذّر الحفظ، حاولي مرة أخرى"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sessions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حذف الجلسة");
      setToDelete(null);
      void qc.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: () => toast.error("تعذّر الحذف — قد لا تملكين صلاحية حذف هذا السجل"),
  });

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const studentId = String(fd.get("student_id") || "");
    const picked = students?.find((s) => s.id === studentId);
    const parsed = schema.safeParse({
      student_id: studentId || null,
      student_name: picked?.full_name ?? String(fd.get("student_name") || ""),
      session_type: fd.get("session_type"),
      session_date: fd.get("session_date"),
      topic: fd.get("topic"),
      action_taken: fd.get("action_taken"),
      recommendation: fd.get("recommendation"),
      status: fd.get("status"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "بيانات غير صحيحة");
      return;
    }
    save.mutate(parsed.data);
  }
useEffect(() => {
  const style = document.createElement("style");

  style.innerHTML = `
  .report-print-root {
    display: none !important;
  }

  @media print {
    @page {
      size: A4;
      margin: 0;
    }

    html,
    body {
      margin: 0 !important;
      padding: 0 !important;
      background: white !important;
    }

    body * {
      visibility: hidden !important;
    }

    .report-print-root,
    .report-print-root * {
      visibility: visible !important;
    }

    .report-print-root {
  display: block !important;
  position: absolute !important;
  top: 0 !important;
  right: 0 !important;
  left: 0 !important;
  width: 210mm !important;
  margin: 0 !important;
  padding: 10mm !important;
  background: white !important;
  color: #111 !important;
}
  }
`;

  document.head.appendChild(style);

  return () => {
    document.head.removeChild(style);
  };
}, []);

  return (
    <>
      <PageHeader
        title="الجلسات الإرشادية"
        subtitle="توثيق كل جلسة مع الطالبة والإجراءات والتوصيات"
        action={
          <div className="flex items-center gap-2">
            <Dialog
              open={open}
              onOpenChange={(v) => {
                setOpen(v);
                if (!v) setEditing(null);
              }}
            >
              <DialogTrigger asChild>
                <Button className="rounded-full" size="lg">
                  <Plus className="size-4" /> جلسة جديدة
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>{editing ? "تعديل الجلسة" : "تسجيل جلسة جديدة"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="student_id">الطالبة</Label>
                    <select
                      id="student_id"
                      name="student_id"
                      defaultValue={editing?.student_id ?? ""}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="">— اختيار من السجل —</option>
                      {(students ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="student_name">أو اكتبي الاسم يدويًا</Label>
                    <Input
                      id="student_name"
                      name="student_name"
                      defaultValue={editing?.student_name ?? ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="session_type">نوع الجلسة</Label>
                    <select
                      id="session_type"
                      name="session_type"
                      defaultValue={editing?.session_type ?? SESSION_TYPES[0]}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {SESSION_TYPES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="session_date">تاريخ الجلسة</Label>
                    <Input
                      id="session_date"
                      name="session_date"
                      type="date"
                      defaultValue={editing?.session_date ?? new Date().toISOString().slice(0, 10)}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="topic">موضوع الجلسة</Label>
                    <Input id="topic" name="topic" defaultValue={editing?.topic ?? ""} />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="action_taken">الإجراءات المتخذة</Label>
                    <Textarea
                      id="action_taken"
                      name="action_taken"
                      rows={3}
                      defaultValue={editing?.action_taken ?? ""}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="recommendation">التوصيات</Label>
                    <Textarea
                      id="recommendation"
                      name="recommendation"
                      rows={3}
                      defaultValue={editing?.recommendation ?? ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">الحالة</Label>
                    <select
                      id="status"
                      name="status"
                      defaultValue={editing?.status ?? STATUSES[0]}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <DialogFooter className="sm:col-span-2">
                    <Button type="submit" className="rounded-full" disabled={save.isPending}>
                      حفظ
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-3xl" />
          ))}
        </div>
      ) : (data ?? []).length === 0 ? (
        <EmptyState title="لا توجد جلسات بعد" text="سجّلي أول جلسة إرشادية." />
      ) : (
        <div className="space-y-4">
          {data!.map((s) => (
            <article key={s.id} className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">{s.topic}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {s.student_name || "—"} · {s.session_type} · {s.session_date}
                  </p>
                </div>
                <Badge variant="secondary">{s.status}</Badge>
              </div>
              {(s.action_taken || s.recommendation) && (
                <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  {s.action_taken && (
                    <div className="rounded-2xl bg-muted/60 p-4">
                      <p className="mb-1 text-xs font-bold text-muted-foreground">الإجراءات</p>
                      {s.action_taken}
                    </div>
                  )}
                  {s.recommendation && (
                    <div className="rounded-2xl bg-muted/60 p-4">
                      <p className="mb-1 text-xs font-bold text-muted-foreground">التوصيات</p>
                      {s.recommendation}
                    </div>
                  )}
                </div>
              )}
              <div className="mt-5 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    setEditing(s);
                    setOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" /> تعديل
                </Button>
               <Button
  variant="outline"
  size="sm"
  className="rounded-full"
  onClick={() => setPrintingSession(s)}
>
  <Printer className="size-3.5" /> طباعة
</Button>

<Button
  variant="ghost"
  size="sm"
  className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
  onClick={() => setToDelete(s)}
>
  <Trash2 className="size-3.5" /> حذف
</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>سيتم حذف الجلسة نهائيًا.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => toDelete && remove.mutate(toDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <SessionPrintReport
  session={printingSession}
  schoolName={profile?.school_name ?? null}
  counselorName={profile?.full_name ?? null}
  principalName={profile?.principal_name ?? null}
/>
    </>
  );
}

function SessionPrintReport({
  session,
  schoolName,
  counselorName,
  principalName,
}: {
  session: SessionRow | null;
  schoolName?: string | null;
  counselorName?: string | null;
  principalName?: string | null;
}) {
  if (!session) return null;

  return (
    <div
      dir="rtl"
className="report-print-root w-full bg-white px-6 py-8 text-slate-900 print:w-[210mm] print:px-[10mm] print:py-[8mm]"
 >
      {/* رأس التقرير الرسمي */}
<header className="overflow-hidden border border-[#075f64]/30 bg-white">        <div className="relative min-h-[145px] bg-[#075f64] px-8 py-5 text-white">
          <div className="grid h-full grid-cols-[1fr_auto_1fr] items-center gap-6">
            <div className="text-center leading-7">
              <p className="text-base font-extrabold">
                المملكة العربية السعودية
              </p>
              <p className="text-base font-extrabold">
                وزارة التعليم
              </p>
              <p className="text-sm font-bold">
                إدارة التعليم بمنطقة المدينة المنورة
              </p>
            </div>

            <div className="h-20 w-px bg-white/80" />

            <div className="flex justify-center">
              <img
                src="/images/ministry-logo.png"
                alt="شعار وزارة التعليم"
                className="h-24 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        <div className="px-6 py-5 text-center">
          <h1 className="text-2xl font-black text-[#075f64]">
            تقرير جلسة إرشادية
          </h1>

          <p className="mt-1 text-sm text-slate-600">
            تقرير توثيق الجلسة والإجراءات والتوصيات
          </p>

          <p className="mt-3 text-xs font-bold text-slate-600">
            التاريخ: {session.session_date || "—"}
          </p>

          {schoolName && (
            <p className="mt-1 text-xs font-bold text-slate-600">
              المدرسة: {schoolName}
            </p>
          )}
        </div>
      </header>

      {/* بيانات الجلسة */}
      <section className="mt-6 break-inside-avoid">
        <div className="mb-3 border-r-4 border-[#075f64] pr-3">
          <h2 className="text-base font-black text-[#075f64]">
            بيانات الجلسة
          </h2>
        </div>

        <table className="w-full border-collapse text-sm">
          <tbody>
            <tr>
              <th className="w-1/4 border border-[#075f64]/20 bg-[#075f64] px-4 py-3 text-right text-white">
                اسم الطالبة
              </th>
              <td className="border border-slate-200 px-4 py-3 font-bold">
                {session.student_name || "—"}
              </td>
            </tr>

            <tr>
              <th className="border border-[#075f64]/20 bg-[#075f64] px-4 py-3 text-right text-white">
                نوع الجلسة
              </th>
              <td className="border border-slate-200 px-4 py-3">
                {session.session_type || "—"}
              </td>
            </tr>

            <tr>
              <th className="border border-[#075f64]/20 bg-[#075f64] px-4 py-3 text-right text-white">
                تاريخ الجلسة
              </th>
              <td className="border border-slate-200 px-4 py-3">
                {session.session_date || "—"}
              </td>
            </tr>

            <tr>
              <th className="border border-[#075f64]/20 bg-[#075f64] px-4 py-3 text-right text-white">
                الحالة
              </th>
              <td className="border border-slate-200 px-4 py-3">
                {session.status || "—"}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* موضوع الجلسة */}
      <section className="mt-6 break-inside-avoid">
        <div className="mb-3 border-r-4 border-[#075f64] pr-3">
          <h2 className="text-base font-black text-[#075f64]">
            موضوع الجلسة
          </h2>
        </div>

        <div className="min-h-[60px] border border-[#075f64]/20 bg-white p-4 text-sm leading-7">
          {session.topic || "لا يوجد موضوع مسجل."}
        </div>
      </section>

      {/* الإجراءات والتوصيات */}
      <section className="mt-6 break-inside-avoid">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <div className="mb-3 bg-[#075f64] px-4 py-2.5 text-center text-sm font-black text-white">
              الإجراءات المتخذة
            </div>

            <div className="min-h-[120px] border border-[#075f64]/20 p-4 text-sm leading-7">
              {session.action_taken || "لا توجد إجراءات مسجلة."}
            </div>
          </div>

          <div>
            <div className="mb-3 bg-[#075f64] px-4 py-2.5 text-center text-sm font-black text-white">
              التوصيات
            </div>

            <div className="min-h-[120px] border border-[#075f64]/20 p-4 text-sm leading-7">
              {session.recommendation || "لا توجد توصيات مسجلة."}
            </div>
          </div>
        </div>
      </section>

      {/* التوقيعات */}
      <section className="mt-8 break-inside-avoid">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="overflow-hidden border border-[#075f64]/20">
            <div className="bg-[#075f64] px-4 py-2.5 text-center text-sm font-black text-white">
              الموجهة الطلابية
            </div>

            <div className="min-h-[90px] px-5 py-4 text-sm">
              <p>
                الاسم:
                <span className="mr-2 font-bold">
                  {counselorName || "—"}
                </span>
              </p>

              <div className="mt-6 border-b border-slate-300 pb-2">
                التوقيع:
              </div>
            </div>
          </div>

          <div className="overflow-hidden border border-[#075f64]/20">
            <div className="bg-[#075f64] px-4 py-2.5 text-center text-sm font-black text-white">
              مديرة المدرسة
            </div>

            <div className="min-h-[90px] px-5 py-4 text-sm">
              <p>
                الاسم:
                <span className="mr-2 font-bold">
                  {principalName || "—"}
                </span>
              </p>

              <div className="mt-6 border-b border-slate-300 pb-2">
                التوقيع:
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-6 border-t border-slate-300 pt-3 text-center">
        <p className="text-[10px] text-slate-500">
          تقرير رسمي للاستخدام الداخلي
        </p>
      </footer>
    </div>
  );
}