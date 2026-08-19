import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Printer, Save, Trash2, ArrowRight, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, EmptyState } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { FORM_FIELDS, FORM_TYPES, type FieldDef } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/forms/$slug")({
  loader: ({ params }) => {
    const meta = FORM_TYPES.find((f) => f.slug === params.slug);
    if (!meta) throw notFound();
    return { title: meta.title, desc: meta.desc };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} | سَند` : "نموذج غير متوفر | سَند";
    const desc = loaderData?.desc ?? "النموذج المطلوب غير موجود.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  notFoundComponent: FormNotFound,
  component: FormPage,
});

function FormNotFound() {
  return (
    <EmptyState title="النموذج غير موجود" text="تأكدي من الرابط أو ارجعي لقائمة النماذج." />
  );
}

type Record_ = {
  id: string;
  title: string;
  record_date: string;
  form_type: string;
  data: Record<string, string>;
};

function FormPage() {
  const { slug } = Route.useParams();
  const { title } = Route.useLoaderData();
  const fields = FORM_FIELDS[slug] ?? [];
  const qc = useQueryClient();
  const [preview, setPreview] = useState<Record_ | null>(null);

  const { data: records, isLoading } = useQuery({
    queryKey: ["form_records", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("form_records")
        .select("id, title, record_date, form_type, data")
        .eq("form_type", slug)
        .order("record_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Record_[];
    },
  });

  const save = useMutation({
    mutationFn: async (payload: { record_date: string; title: string; data: Record<string, string> }) => {
      const { error } = await supabase.from("form_records").insert({ ...payload, form_type: slug });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حفظ النموذج");
      void qc.invalidateQueries({ queryKey: ["form_records", slug] });
      void qc.invalidateQueries({ queryKey: ["form-counts"] });
    },
    onError: () => toast.error("تعذّر الحفظ، حاولي مرة أخرى"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("form_records").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حذف السجل");
      void qc.invalidateQueries({ queryKey: ["form_records", slug] });
    },
    onError: () => toast.error("تعذّر الحذف — قد لا تملكين صلاحية حذف هذا السجل"),
  });

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const values: Record<string, string> = {};
    for (const f of fields) values[f.name] = String(fd.get(f.name) ?? "").trim().slice(0, 3000);
    const recordDate = String(fd.get("record_date") || new Date().toISOString().slice(0, 10));
    const label = values["student_name"] || values["topic"] || title;
    if (!label) {
      toast.error("عبّئي الحقول الأساسية أولًا");
      return;
    }
    save.mutate({ record_date: recordDate, title: label.slice(0, 150), data: values });
    form.reset();
  }

  return (
    <>
      <PageHeader
        title={title}
        subtitle="عبّئي الحقول ثم احفظي السجل أو اطبعيه بمقاس A4"
        action={
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/forms">
              <ArrowRight className="size-4" /> كل النماذج
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <form onSubmit={onSubmit} className="rounded-3xl bg-card p-6 shadow-soft print:hidden">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="record_date">تاريخ النموذج</Label>
              <Input
                id="record_date"
                name="record_date"
                type="date"
                defaultValue={new Date().toISOString().slice(0, 10)}
              />
            </div>
            {fields.map((f) => (
              <FieldInput key={f.name} field={f} />
            ))}
          </div>
          <div className="mt-6 flex gap-2">
            <Button type="submit" className="rounded-full" disabled={save.isPending}>
              <Save className="size-4" /> حفظ السجل
            </Button>
          </div>
        </form>

        <section className="rounded-3xl bg-card p-6 shadow-soft print:hidden">
          <h2 className="mb-4 text-lg font-bold">السجلات المحفوظة</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16 w-full rounded-2xl" />
              ))}
            </div>
          ) : (records ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">لا توجد سجلات محفوظة لهذا النموذج بعد.</p>
          ) : (
            <ul className="space-y-3">
              {records!.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{r.title}</p>
                    <p className="text-xs text-muted-foreground">{r.record_date}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button size="icon" variant="ghost" onClick={() => setPreview(r)} aria-label="معاينة">
                      <Eye className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => remove.mutate(r.id)}
                      aria-label="حذف"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {preview && (
        <div className="mt-8">
          <div className="mb-3 flex justify-end gap-2 print:hidden">
            <Button className="rounded-full" onClick={() => window.print()}>
              <Printer className="size-4" /> طباعة
            </Button>
            <Button variant="outline" className="rounded-full" onClick={() => setPreview(null)}>
              إغلاق المعاينة
            </Button>
          </div>
          <PrintSheet title={title} record={preview} fields={fields} />
        </div>
      )}
    </>
  );
}

function FieldInput({ field }: { field: FieldDef }) {
  const cls = field.full ? "space-y-2 sm:col-span-2" : "space-y-2";
  return (
    <div className={cls}>
      <Label htmlFor={field.name}>{field.label}</Label>
      {field.type === "textarea" ? (
        <Textarea id={field.name} name={field.name} rows={3} maxLength={3000} />
      ) : field.type === "select" ? (
        <select
          id={field.name}
          name={field.name}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">— اختيار —</option>
          {(field.options ?? []).map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <Input id={field.name} name={field.name} type={field.type} maxLength={200} />
      )}
    </div>
  );
}

function PrintSheet({
  title,
  record,
  fields,
}: {
  title: string;
  record: Record_;
  fields: FieldDef[];
}) {
  return (
    <div className="print-sheet mx-auto w-full max-w-[794px] bg-white p-10 text-black shadow-soft">
      <header className="border-b-2 border-black/70 pb-4 text-center">
        <p className="text-sm">المملكة العربية السعودية — وزارة التعليم</p>
        <h2 className="mt-2 text-2xl font-extrabold">{title}</h2>
        <p className="mt-1 text-sm">التاريخ: {record.record_date}</p>
      </header>
      <table className="mt-6 w-full border-collapse text-sm">
        <tbody>
          {fields.map((f) => (
            <tr key={f.name} className="align-top">
              <th className="w-44 border border-black/40 bg-black/5 p-2 text-right font-bold">{f.label}</th>
              <td className="whitespace-pre-wrap border border-black/40 p-2">{record.data?.[f.name] || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-10 flex justify-between text-sm font-bold">
        <span>الموجهة الطلابية: ........................</span>
        <span>قائدة المدرسة: ........................</span>
      </div>
    </div>
  );
}
