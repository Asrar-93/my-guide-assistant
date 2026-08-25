import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { useSession } from "@/lib/auth";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, MapPin, Users, Camera, Image as ImageIcon } from "lucide-react";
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
import { PROGRAM_TYPES, PROGRAM_CATEGORIES, PROGRAM_LIBRARY } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/programs")({
  head: () => ({
    meta: [
      { title: "البرامج الإرشادية | سَند" },
      {
        name: "description",
        content: "إدارة البرامج والحملات الإرشادية: الفئة المستهدفة والمستفيدات والنتائج.",
      },
      { property: "og:title", content: "البرامج الإرشادية | سَند" },
      { property: "og:description", content: "تخطيط ومتابعة البرامج الإرشادية المدرسية." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProgramsPage,
});

type Program = {
  id: string;
  title: string;
  program_type: string;
  target_group: string;
  program_date: string;
  location: string | null;
  beneficiaries: number;
  goals: string | null;
  status: string;
};

const schema = z.object({
  title: z.string().trim().min(3, "اكتبي عنوان البرنامج").max(150),
  program_type: z.string().max(60),
  target_group: z.string().trim().max(120),
  program_date: z.string().min(4, "حددي تاريخ البرنامج"),
  location: z.string().trim().max(120),
  beneficiaries: z.coerce.number().int().min(0).max(100000),
  goals: z.string().trim().max(2000),
  status: z.string().max(30),
});

const STATUSES = ["مخطط", "قيد التنفيذ", "منفّذ", "ملغى"];

function ProgramsPage() {
  const { user } = useSession();

  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Program | null>(null);
  const [toDelete, setToDelete] = useState<Program | null>(null);
  const [evidenceProgram, setEvidenceProgram] = useState<Program | null>(null);

  const [evidenceImages, setEvidenceImages] = useState<{ name: string; url: string }[]>([]);

  const [isLoadingEvidence, setIsLoadingEvidence] = useState(false);
  const [isUploadingEvidence, setIsUploadingEvidence] = useState(false);
  const [programCategory, setProgramCategory] = useState("البرامج الوزارية");

  const [programTitle, setProgramTitle] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["programs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programs")
        .select("*")
        .order("program_date", { ascending: false });
      if (error) throw error;
      return data as Program[];
    },
  });

  const save = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      if (editing) {
        const { error } = await supabase.from("programs").update(values).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("programs").insert(values);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "تم تحديث البرنامج" : "تمت إضافة البرنامج");
      setOpen(false);
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ["programs"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: () => toast.error("تعذّر الحفظ، حاولي مرة أخرى"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("programs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حذف البرنامج");
      setToDelete(null);
      void qc.invalidateQueries({ queryKey: ["programs"] });
    },
    onError: () => toast.error("تعذّر الحذف — قد لا تملكين صلاحية حذف هذا السجل"),
  });
  async function loadEvidence(program: Program) {
    if (!user) {
      toast.error("يجب تسجيل الدخول");
      return;
    }

    setEvidenceProgram(program);
    setEvidenceImages([]);
    setIsLoadingEvidence(true);

    try {
      const { data: files, error } = await supabase.storage
        .from("report-images")
        .list(`${user.id}/programs/${program.id}`, {
          sortBy: {
            column: "created_at",
            order: "asc",
          },
        });

      if (error) throw error;

      const imageFiles = (files ?? []).filter(
        (file) => file.name && file.name !== ".emptyFolderPlaceholder",
      );

      if (imageFiles.length === 0) {
        setEvidenceImages([]);
        return;
      }

      const paths = imageFiles.map((file) => `${user.id}/programs/${program.id}/${file.name}`);

      const { data: signedUrls, error: signedError } = await supabase.storage
        .from("report-images")
        .createSignedUrls(paths, 60 * 60);

      if (signedError) throw signedError;

      setEvidenceImages(
        imageFiles
          .map((file, index) => ({
            name: file.name,
            url: signedUrls?.[index]?.signedUrl ?? "",
          }))
          .filter((image) => image.url),
      );
    } catch (error) {
      console.error(error);
      toast.error("تعذّر تحميل الشواهد");
    } finally {
      setIsLoadingEvidence(false);
    }
  }

  async function uploadEvidence(event: React.ChangeEvent<HTMLInputElement>) {
    if (!user) {
      toast.error("يجب تسجيل الدخول");
      return;
    }

    if (!evidenceProgram) return;

    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

    const invalidFile = files.find((file) => !allowedTypes.includes(file.type));

    if (invalidFile) {
      toast.error("يسمح فقط بصور JPG أو PNG أو WEBP");
      event.target.value = "";
      return;
    }

    const tooLarge = files.find((file) => file.size > 10 * 1024 * 1024);

    if (tooLarge) {
      toast.error("حجم الصورة الواحدة يجب ألا يتجاوز 10 ميجابايت");
      event.target.value = "";
      return;
    }

    setIsUploadingEvidence(true);

    try {
      for (const file of files) {
        const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";

        const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

        const path = `${user.id}/programs/${evidenceProgram.id}/${fileName}`;

        const { error } = await supabase.storage.from("report-images").upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

        if (error) throw error;
      }

      toast.success("تم رفع الشواهد بنجاح");

      await loadEvidence(evidenceProgram);
    } catch (error) {
      console.error(error);
      toast.error("تعذّر رفع الشواهد");
    } finally {
      setIsUploadingEvidence(false);
      event.target.value = "";
    }
  }

  async function deleteEvidence(fileName: string) {
    if (!user) {
      toast.error("يجب تسجيل الدخول");
      return;
    }

    if (!evidenceProgram) return;

    const path = `${user.id}/programs/${evidenceProgram.id}/${fileName}`;

    try {
      const { error } = await supabase.storage.from("report-images").remove([path]);

      if (error) throw error;

      toast.success("تم حذف الشاهد");

      await loadEvidence(evidenceProgram);
    } catch (error) {
      console.error("DELETE EVIDENCE ERROR:", error);

      toast.error(error instanceof Error ? error.message : "تعذّر حذف الشاهد");
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = schema.safeParse(fd);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "بيانات غير صحيحة");
      return;
    }
    save.mutate(parsed.data);
  }

  return (
    <>
      <PageHeader
        title="البرامج الإرشادية"
        subtitle="تخطيط وتنفيذ ومتابعة البرامج والحملات"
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
                <Plus className="size-4" /> برنامج جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editing ? "تعديل البرنامج" : "إضافة برنامج"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="program_category">تصنيف البرنامج</Label>

                  <select
                    id="program_category"
                    value={programCategory}
                    onChange={(e) => {
                      const category = e.target.value;
                      setProgramCategory(category);
                      setProgramTitle("");
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {PROGRAM_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">البرنامج</Label>

                  <select
                    id="title"
                    name="title"
                    value={programTitle}
                    onChange={(e) => setProgramTitle(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    required
                  >
                    <option value="">اختاري البرنامج</option>

                    {PROGRAM_LIBRARY[programCategory]?.map((program) => (
                      <option key={program.title} value={program.title}>
                        {program.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="program_type">نوع البرنامج</Label>
                  <select
                    id="program_type"
                    name="program_type"
                    defaultValue={editing?.program_type ?? PROGRAM_TYPES[0]}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {PROGRAM_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="target_group">الفئة المستهدفة</Label>
                  <Input
                    id="target_group"
                    name="target_group"
                    defaultValue={editing?.target_group ?? ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="program_date">التاريخ</Label>
                  <Input
                    id="program_date"
                    name="program_date"
                    type="date"
                    defaultValue={editing?.program_date ?? new Date().toISOString().slice(0, 10)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">المكان</Label>
                  <Input id="location" name="location" defaultValue={editing?.location ?? ""} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="beneficiaries">عدد المستفيدات</Label>
                  <Input
                    id="beneficiaries"
                    name="beneficiaries"
                    type="number"
                    min={0}
                    defaultValue={editing?.beneficiaries ?? 0}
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
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="goals">الأهداف</Label>

                  <Textarea
                    id="goals"
                    name="goals"
                    rows={4}
                    value={
                      PROGRAM_LIBRARY[programCategory]?.find(
                        (program) => program.title === programTitle,
                      )?.goals ?? ""
                    }
                    readOnly
                    className="bg-muted/30"
                  />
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
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-44 w-full rounded-3xl" />
          ))}
        </div>
      ) : (data ?? []).length === 0 ? (
        <EmptyState title="لا توجد برامج بعد" text="أضيفي أول برنامج إرشادي للخطة السنوية." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data!.map((p) => (
            <article key={p.id} className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">{p.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {p.program_type} · {p.program_date}
                  </p>
                </div>
                <Badge variant="secondary">{p.status}</Badge>
              </div>
              {p.goals && <p className="mt-4 text-sm text-muted-foreground">{p.goals}</p>}
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
                {p.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-4" /> {p.location}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Users className="size-4" /> {p.beneficiaries} مستفيدة
                </span>
                {p.target_group && <span>الفئة: {p.target_group}</span>}
              </div>
              <div className="mt-5 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => void loadEvidence(p)}
                >
                  <Camera className="size-3.5" />
                  الشواهد
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                 onClick={() => {
  setEditing(p);

  const category =
    Object.entries(PROGRAM_LIBRARY).find(([, programs]) =>
      programs.some((program) => program.title === p.title),
    )?.[0];

  setProgramCategory(category ?? PROGRAM_CATEGORIES[0] ?? "البرامج الوزارية");
  setProgramTitle(p.title);
  setOpen(true);
}}
                >
                  <Pencil className="size-3.5" /> تعديل
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setToDelete(p)}
                >
                  <Trash2 className="size-3.5" /> حذف
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Dialog
        open={!!evidenceProgram}
        onOpenChange={(open) => {
          if (!open) {
            setEvidenceProgram(null);
            setEvidenceImages([]);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              شواهد البرنامج
              {evidenceProgram ? ` — ${evidenceProgram.title}` : ""}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* رفع الصور */}
            <div className="rounded-2xl border border-dashed p-6 text-center">
              <ImageIcon className="mx-auto mb-3 size-8 text-muted-foreground" />

              <p className="mb-3 text-sm text-muted-foreground">
                أرفقي صور تنفيذ البرنامج أو الفعالية
              </p>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">
                <Camera className="size-4" />

                {isUploadingEvidence ? "جاري الرفع..." : "إرفاق صور"}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={uploadEvidence}
                  disabled={isUploadingEvidence}
                />
              </label>

              <p className="mt-2 text-xs text-muted-foreground">
                يمكنك اختيار أكثر من صورة، بحد أقصى 10 ميجابايت للصورة.
              </p>
            </div>

            {/* الصور */}
            {isLoadingEvidence ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <Skeleton key={item} className="aspect-square w-full rounded-2xl" />
                ))}
              </div>
            ) : evidenceImages.length === 0 ? (
              <div className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">
                لا توجد شواهد مرفقة لهذا البرنامج حتى الآن.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {evidenceImages.map((image) => (
                  <div
                    key={image.name}
                    className="group relative overflow-hidden rounded-2xl border bg-muted"
                  >
                    <img
                      src={image.url}
                      alt="شاهد من البرنامج"
                      className="aspect-square w-full object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => void deleteEvidence(image.name)}
                      className="absolute right-2 top-2 rounded-full bg-background/90 px-3 py-1.5 text-xs font-medium text-destructive shadow"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setEvidenceProgram(null);
                setEvidenceImages([]);
              }}
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف البرنامج «{toDelete?.title}» نهائيًا.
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
