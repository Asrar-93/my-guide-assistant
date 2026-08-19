import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/sessions")({
  head: () => ({
    meta: [
      { title: "الجلسات الإرشادية | سَند" },
      { name: "description", content: "توثيق الجلسات الإرشادية: النوع، الموضوع، الإجراءات والتوصيات." },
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
  action_taken: z.string().trim().max(2000).optional().or(z.literal("")),
  recommendation: z.string().trim().max(2000).optional().or(z.literal("")),
  status: z.string().max(30),
});

const STATUSES = ["مكتملة", "تحتاج متابعة", "مؤجلة"];

function SessionsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SessionRow | null>(null);
  const [toDelete, setToDelete] = useState<SessionRow | null>(null);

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

  return (
    <>
      <PageHeader
        title="الجلسات الإرشادية"
        subtitle="توثيق كل جلسة مع الطالبة والإجراءات والتوصيات"
        action={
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
                  <Input id="student_name" name="student_name" defaultValue={editing?.student_name ?? ""} />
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
                  <Textarea id="action_taken" name="action_taken" rows={3} defaultValue={editing?.action_taken ?? ""} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="recommendation">التوصيات</Label>
                  <Textarea id="recommendation" name="recommendation" rows={3} defaultValue={editing?.recommendation ?? ""} />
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
    </>
  );
}
