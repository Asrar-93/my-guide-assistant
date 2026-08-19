import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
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
import { GRADES } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/students")({
  head: () => ({
    meta: [
      { title: "الطالبات | سَند" },
      { name: "description", content: "سجل الطالبات: البيانات الأساسية وبيانات ولي الأمر والحالة." },
      { property: "og:title", content: "الطالبات | سَند" },
      { property: "og:description", content: "إدارة سجل الطالبات في منصة سَند." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudentsPage,
});

type Student = {
  id: string;
  full_name: string;
  national_id: string | null;
  grade: string;
  classroom: string;
  phone: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  status: string;
  notes: string | null;
};

const schema = z.object({
  full_name: z.string().trim().min(3, "اكتبي اسم الطالبة كاملًا").max(120),
  national_id: z.string().trim().max(20).optional().or(z.literal("")),
  grade: z.string().trim().max(60),
  classroom: z.string().trim().max(30),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  guardian_name: z.string().trim().max(120).optional().or(z.literal("")),
  guardian_phone: z.string().trim().max(20).optional().or(z.literal("")),
  status: z.string().trim().max(30),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

const STATUSES = ["نشطة", "تحت المتابعة", "حالة خاصة", "منقولة"];

function StudentsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [toDelete, setToDelete] = useState<Student | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Student[];
    },
  });

  const save = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      if (editing) {
        const { error } = await supabase.from("students").update(values).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("students").insert(values);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "تم تحديث بيانات الطالبة" : "تمت إضافة الطالبة");
      setOpen(false);
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ["students"] });
    },
    onError: () => toast.error("تعذّر الحفظ، تأكدي من البيانات وحاولي مجددًا"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("students").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حذف الطالبة");
      setToDelete(null);
      void qc.invalidateQueries({ queryKey: ["students"] });
    },
    onError: () => toast.error("تعذّر الحذف — قد لا تملكين صلاحية حذف هذا السجل"),
  });

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = schema.safeParse(fd);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "بيانات غير صحيحة");
      return;
    }
    save.mutate(parsed.data);
  }

  const filtered = (data ?? []).filter((s) =>
    [s.full_name, s.national_id, s.grade, s.classroom]
      .filter(Boolean)
      .join(" ")
      .includes(q.trim()),
  );

  return (
    <>
      <PageHeader
        title="الطالبات"
        subtitle="سجل الطالبات وبياناتهن الأساسية"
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
                <Plus className="size-4" /> إضافة طالبة
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editing ? "تعديل بيانات الطالبة" : "إضافة طالبة جديدة"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
                <Field label="اسم الطالبة" name="full_name" defaultValue={editing?.full_name} required />
                <Field label="رقم الهوية" name="national_id" defaultValue={editing?.national_id ?? ""} />
                <div className="space-y-2">
                  <Label htmlFor="grade">الصف</Label>
                  <select
                    id="grade"
                    name="grade"
                    defaultValue={editing?.grade ?? GRADES[0]}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <Field label="الفصل" name="classroom" defaultValue={editing?.classroom} />
                <Field label="جوال الطالبة" name="phone" defaultValue={editing?.phone ?? ""} />
                <Field label="اسم ولي الأمر" name="guardian_name" defaultValue={editing?.guardian_name ?? ""} />
                <Field label="جوال ولي الأمر" name="guardian_phone" defaultValue={editing?.guardian_phone ?? ""} />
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
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="notes">ملاحظات</Label>
                  <Textarea id="notes" name="notes" rows={3} defaultValue={editing?.notes ?? ""} />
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

      <div className="relative mb-6">
        <Search className="absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحثي بالاسم أو الهوية أو الصف..."
          className="h-12 rounded-2xl pr-11"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-3xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={q ? "لا توجد نتائج مطابقة" : "لا توجد طالبات بعد"}
          text={q ? undefined : "أضيفي أول طالبة لبدء بناء السجل الإرشادي."}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((s) => (
            <article key={s.id} className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link
                    to="/students/$studentId"
                    params={{ studentId: s.id }}
                    className="truncate text-lg font-bold hover:text-primary"
                  >
                    {s.full_name}
                  </Link>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {s.grade} {s.classroom && `· ${s.classroom}`}
                  </p>
                </div>
                <Badge variant="secondary">{s.status}</Badge>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <Info label="رقم الهوية" value={s.national_id} />
                <Info label="ولي الأمر" value={s.guardian_name} />
                <Info label="جوال ولي الأمر" value={s.guardian_phone} />
                <Info label="جوال الطالبة" value={s.phone} />
              </dl>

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
            <AlertDialogDescription>
              سيتم حذف الطالبة «{toDelete?.full_name}» نهائيًا. لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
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

function Field({
  label,
  name,
  defaultValue,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={defaultValue ?? ""} required={required} />
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value || "—"}</dd>
    </div>
  );
}
