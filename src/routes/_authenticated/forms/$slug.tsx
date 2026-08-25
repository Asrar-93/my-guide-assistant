import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { z } from "zod";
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
import { useSession, useProfile } from "@/lib/auth";
export const Route = createFileRoute("/_authenticated/forms/$slug")({
  validateSearch: z.object({
    recordId: z.string().optional(),
  }),

  loader: ({ params }) => {
    const meta = FORM_TYPES.find((f) => f.slug === params.slug);

    if (!meta) throw notFound();

    return {
      title: meta.title,
      desc: meta.desc,
    };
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
  return <EmptyState title="النموذج غير موجود" text="تأكدي من الرابط أو ارجعي لقائمة النماذج." />;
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
  const { recordId } = Route.useSearch();

  const { user } = useSession();
  const profile = useProfile(user);
  const fields = FORM_FIELDS[slug] ?? [];
  const { data: students } = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name")
        .order("full_name", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
  });
  const qc = useQueryClient();
  const [preview, setPreview] = useState<Record_ | null>(null);
  const { data: records, isLoading } = useQuery({
    queryKey: ["form_records", slug, recordId],
    queryFn: async () => {
      let query = supabase
        .from("form_records")
        .select("id, title, record_date, form_type, data")
        .eq("form_type", slug)
        .order("record_date", { ascending: false });

      if (recordId) {
        query = query.eq("id", recordId);
      }

      const { data, error } = await query;

      if (error) throw error;

      return (data ?? []) as unknown as Record_[];
    },
  });

  const save = useMutation({
    mutationFn: async (payload: {
      record_date: string;
      title: string;
      data: Record<string, string>;
      student_id: string;
    }) => {
      if (recordId) {
        const { error } = await supabase
          .from("form_records")
          .update({
            record_date: payload.record_date,
            title: payload.title,
            data: payload.data,
            student_id: payload.student_id || null,
          })
          .eq("id", recordId);

        if (error) throw error;
        return;
      }

      const { error } = await supabase.from("form_records").insert({
        record_date: payload.record_date,
        title: payload.title,
        data: payload.data,
        form_type: slug,
        student_id: payload.student_id || null,
      });

      if (error) throw error;
    },

    onSuccess: () => {
      toast.success(recordId ? "تم تحديث النموذج" : "تم حفظ النموذج");

      void qc.invalidateQueries({
        queryKey: ["form_records", slug],
      });

      void qc.invalidateQueries({
        queryKey: ["form_records", slug, recordId],
      });

      void qc.invalidateQueries({
        queryKey: ["form-counts"],
      });
    },

    onError: () => {
      toast.error("تعذّر الحفظ، حاولي مرة أخرى");
    },
  });

  const remove = useMutation({
  mutationFn: async (id: string) => {
    const { error } = await supabase
      .from("form_records")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  onSuccess: () => {
    toast.success("تم حذف السجل");

    void qc.invalidateQueries({
      queryKey: ["form_records", slug],
    });

    void qc.invalidateQueries({
      queryKey: ["form_records", slug, recordId],
    });

    void qc.invalidateQueries({
      queryKey: ["form-counts"],
    });

    setPreview(null);
  },

  onError: () => {
    toast.error("تعذّر حذف السجل");
  },
});

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const fd = new FormData(form);

    const values: Record<string, string> = {};

    for (const f of fields) {
      values[f.name] = String(fd.get(f.name) ?? "")
        .trim()
        .slice(0, 3000);
    }

    const recordDate = String(fd.get("record_date") || new Date().toISOString().slice(0, 10));

    const label = values["student_name"] || values["topic"] || title;

    if (!label) {
      toast.error("عبّئي الحقول الأساسية أولًا");
      return;
    }

    const hasStudentField = fields.some(
  (field) => field.name === "student_name",
);

const selectedStudent = hasStudentField
  ? students?.find(
      (student) => student.full_name === values["student_name"],
    )
  : undefined;

if (hasStudentField && !selectedStudent) {
  toast.error("اختاري الطالبة من قائمة الطالبات المحفوظة");
  return;
}

save.mutate({
  record_date: recordDate,
  title: label.slice(0, 150),
  data: values,
  student_id: selectedStudent?.id ?? "",
});

    if (!recordId) {
      form.reset();
    }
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
        <form
          key={recordId ? `${recordId}-${records?.[0]?.id ?? "loading"}` : "new"}
          onSubmit={onSubmit}
          className="rounded-3xl bg-card p-6 shadow-soft print:hidden"
        >
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="record_date">تاريخ النموذج</Label>

                <Input
                  id="record_date"
                  name="record_date"
                  type="date"
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className="rounded-xl"
                />
              </div>
            </div>

            {Object.entries(
              fields.reduce<Record<string, FieldDef[]>>((groups, field) => {
                const section = field.section || "البيانات";
                if (!groups[section]) groups[section] = [];
                groups[section].push(field);
                return groups;
              }, {}),
            ).map(([section, sectionFields]) => (
              <section
                key={section}
                className="rounded-3xl border border-border/60 bg-background/50 p-5"
              >
                <div className="mb-5 border-b border-border/60 pb-3">
                  <h2 className="text-base font-extrabold text-primary">{section}</h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {sectionFields.map((field) => (
                    <FieldInput
                      key={field.name}
                      field={field}
                      students={students ?? []}
                      initialValue={recordId ? (records?.[0]?.data?.[field.name] ?? "") : ""}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-6 flex gap-2">
            <Button type="submit" className="rounded-full" disabled={save.isPending}>
              <Save className="size-4" /> حفظ السجل
            </Button>
          </div>
        </form>

        <section className="rounded-3xl bg-card p-6 shadow-soft">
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
                <li
                  key={r.id}
                  className="rounded-2xl border border-[#0b6b70]/15 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 text-right">
                      <p className="truncate text-base font-extrabold text-[#075f64]">
                        {r.title || "بدون اسم"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">{r.record_date}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setPreview(r)}
                        title="معاينة"
                        aria-label="معاينة"
                        className="rounded-full text-[#075f64] hover:bg-[#075f64]/10"
                      >
                        <Eye className="size-4" />
                      </Button>

                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setPreview(r);
                          setTimeout(() => window.print(), 150);
                        }}
                        title="طباعة / PDF"
                        aria-label="طباعة / PDF"
                        className="rounded-full text-[#075f64] hover:bg-[#075f64]/10"
                      >
                        <Printer className="size-4" />
                      </Button>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => remove.mutate(r.id)}
                        title="حذف"
                        aria-label="حذف"
                        className="rounded-full text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {preview && (
            <div className="mt-6 border-t border-border/60 pt-6">
              <div className="mb-3 flex justify-end gap-2 print:hidden">
                <Button className="rounded-full" onClick={() => window.print()}>
                  <Printer className="size-4" /> طباعة
                </Button>

                <Button variant="outline" className="rounded-full" onClick={() => setPreview(null)}>
                  إغلاق المعاينة
                </Button>
              </div>

              <PrintSheet
                title={title}
                record={preview}
                fields={fields}
                regionName={profile?.region_name}
                schoolName={profile?.school_name}
                counselorName={profile?.full_name}
                principalName={profile?.principal_name}
              />
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function FieldInput({
  field,
  students,
  initialValue = "",
}: {
  field: FieldDef;
  students: { id: string; full_name: string }[];
  initialValue?: string;
}) {
  const cls = field.full ? "space-y-2 sm:col-span-2" : "space-y-2";

  return (
    <div className={cls}>
      <Label htmlFor={field.name}>{field.label}</Label>

      {field.name === "student_name" ? (
        <select
          id={field.name}
          name={field.name}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          defaultValue={initialValue}
        >
          <option value="">— اختيار الطالبة —</option>
          {(students ?? []).map((student) => (
            <option key={student.id} value={student.full_name}>
              {student.full_name}
            </option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <Textarea
          id={field.name}
          name={field.name}
          rows={3}
          maxLength={3000}
          defaultValue={initialValue}
        />
      ) : field.type === "select" ? (
        <select
          id={field.name}
          name={field.name}
          defaultValue={initialValue}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">— اختيار —</option>
          {(field.options ?? []).map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <Input
          id={field.name}
          name={field.name}
          type={field.type}
          defaultValue={initialValue}
          maxLength={200}
        />
      )}
    </div>
  );
}

function PrintSheet({
  title,
  record,
  fields,
  regionName,
  schoolName,
  counselorName,
  principalName,
}: {
  title: string;
  record: Record_;
  fields: FieldDef[];
  regionName?: string | null | undefined;
  schoolName?: string | null | undefined;
  counselorName?: string | null | undefined;
  principalName?: string | null | undefined;
}) {
  const sections = fields.reduce<Record<string, FieldDef[]>>((groups, field) => {
    const section = field.section || "البيانات";

    if (!groups[section]) {
      groups[section] = [];
    }

    groups[section].push(field);
    return groups;
  }, {});

  return (
    <div
      dir="rtl"
      className="print-sheet mx-auto w-full max-w-[794px] min-h-[1123px] bg-white p-8 text-black shadow-soft"
    >
      {/* الديباجة */}
      <header className="overflow-hidden rounded-t-[28px] border-2 border-[#0b6b70]/40 bg-white">
        {/* الهيدر العلوي */}
        <div className="relative min-h-[190px] bg-[#075f64] px-10 py-7 text-white">
          {/* النص */}
          <div dir="rtl" className="absolute left-10 top-1/2 w-[48%] -translate-y-1/2 text-center">
            <p className="text-xl font-extrabold">المملكة العربية السعودية</p>

            <p className="mt-2 text-xl font-extrabold">وزارة التعليم</p>

            {regionName && <p className="mt-3 text-lg font-bold">إدارة التعليم بـ {regionName}</p>}
          </div>

          {/* الخط الفاصل */}
          <div className="absolute right-[42%] top-1/2 h-28 w-px -translate-y-1/2 bg-white/80" />

          {/* الشعار */}
          <div className="absolute right-8 top-1/2 flex h-36 w-52 -translate-y-1/2 items-center justify-center">
            <img
              src="/images/ministry-logo.png"
              alt="شعار وزارة التعليم"
              className="h-32 w-auto object-contain"
            />
          </div>
        </div>

        {/* اسم المدرسة */}
        <div className="relative flex justify-center bg-white">
          <div className="-mt-1 min-w-[58%] rounded-2xl border-2 border-[#5bc9ca] bg-[#075f64] px-10 py-4 text-center text-white">
            <p className="text-xl font-extrabold">{schoolName || "اسم المدرسة"}</p>
          </div>
        </div>
      </header>

      {/* عنوان النموذج والتاريخ */}
      <div className="mt-1 text-center">
        <h1 className="text-2xl font-extrabold text-[#075f64]">{title}</h1>

        <div className="mx-auto mt-1 h-1 w-20 rounded-full bg-[#5bc9ca]" />

        <p className="mt-1 text-sm font-semibold text-gray-600">التاريخ: {record.record_date}</p>
      </div>

      {/* محتوى التقرير */}
      <div className="mt-4 space-y-6">
        {Object.entries(sections).map(([sectionName, sectionFields]) => (
          <section
            key={sectionName}
            className="print-section overflow-hidden rounded-2xl border-2 border-[#0b6b70]/30"
          >
            {/* عنوان القسم */}
            <div className="section-title bg-[#0b6b70] px-5 py-3 text-center">
              <h2 className="text-base font-extrabold text-white">{sectionName}</h2>
            </div>

            {/* الحقول */}
            <div className="grid grid-cols-2">
              {sectionFields.map((field, index) => (
                <div
                  key={field.name}
                  className={`
                    print-field
                    border-b border-[#0b6b70]/20 p-4
                    ${field.full ? "col-span-2" : ""}
                    ${index % 2 === 0 ? "border-l" : ""}
                  `}
                >
                  <div className="mb-2 text-sm font-bold text-[#0b6b70]">{field.label}</div>

                  <div className="min-h-[28px] whitespace-pre-wrap text-sm leading-7 text-gray-800">
                    {record.data?.[field.name] || "—"}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* التوقيعات */}
      <div className="mt-12 grid grid-cols-2 gap-8 text-center text-sm font-bold">
        <div>
          <p>قائدة المدرسة</p>
          <p className="mt-2">{principalName || "—"}</p>
          <div className="mx-auto mt-6 w-40 border-b border-black" />
        </div>

        <div>
          <p>الموجهة الطلابية</p>
          <p className="mt-2">{counselorName || "—"}</p>
          <div className="mx-auto mt-6 w-40 border-b border-black" />
        </div>
      </div>

      {/* إعدادات الطباعة */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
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

.print-sheet,
.print-sheet * {
  visibility: visible !important;
}

          .print-sheet,
          .print-sheet * {
            visibility: visible !important;
          }

          .print-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;

            display: block !important;

            width: 210mm !important;
            min-height: 297mm !important;
            max-width: none !important;

            margin: 0 !important;
            padding: 6mm !important;

            box-sizing: border-box !important;

            background: white !important;
            color: black !important;

            box-shadow: none !important;
            overflow: visible !important;

            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .print-sheet header {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .print-field {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .section-title {
            break-after: avoid !important;
            page-break-after: avoid !important;
          }

          .print-section {
  break-inside: avoid !important;
  page-break-inside: avoid !important;
}

          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
