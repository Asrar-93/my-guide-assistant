import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useSession, useProfile } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FORM_TYPES } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { title: "التقارير الإحصائية | سَند" },
      {
        name: "description",
        content: "تقارير إحصائية عن الطالبات والجلسات والبرامج والنماذج، قابلة للطباعة.",
      },
      { property: "og:title", content: "التقارير الإحصائية | سَند" },
      {
        property: "og:description",
        content: "ملخص إحصائي شامل لأعمال التوجيه والإرشاد.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReportsPage,
});

function ReportsPage() {
  const { user } = useSession();

  const profile = useProfile(user);

  const [reportDate, setReportDate] = useState(new Date().toLocaleDateString("ar-SA"));

  const [reportNotes, setReportNotes] = useState("");

  const [reportMode, setReportMode] = useState<"stats" | "program">("program");
  const [selectedProgramId, setSelectedProgramId] = useState("");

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

  const { data: programs = [], isLoading: programsLoading } = useQuery({
    queryKey: ["report-programs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programs")
        .select(
          "id, title, program_type, target_group, program_date, location, beneficiaries, goals, status",
        )
        .order("program_date", { ascending: false });

      if (error) throw error;

      return data ?? [];
    },
  });

  const selectedProgram = programs.find((program) => program.id === selectedProgramId);

  const { data: programEvidence = [], isLoading: evidenceLoading } = useQuery({
    queryKey: ["program-report-evidence", selectedProgramId, user?.id],
    enabled: Boolean(selectedProgramId && user?.id),
    queryFn: async () => {
      if (!user || !selectedProgramId) return [];

      const folder = `${user.id}/programs/${selectedProgramId}`;

      const { data: files, error } = await supabase.storage.from("report-images").list(folder, {
        sortBy: {
          column: "created_at",
          order: "asc",
        },
      });

      if (error) throw error;

      const imageFiles = (files ?? []).filter(
        (file) => file.name && file.name !== ".emptyFolderPlaceholder",
      );

      if (imageFiles.length === 0) return [];

      const paths = imageFiles.map((file) => `${folder}/${file.name}`);

      const { data: signedUrls, error: signedError } = await supabase.storage
        .from("report-images")
        .createSignedUrls(paths, 60 * 60);

      if (signedError) throw signedError;

      return imageFiles
        .map((file, index) => ({
          name: file.name,
          url: signedUrls?.[index]?.signedUrl ?? "",
        }))
        .filter((image) => image.url);
    },
  });

  if (isLoading || !data) {
    return (
      <>
        <PageHeader title="التقارير" subtitle="ملخص شامل لأعمال التوجيه والإرشاد" />

        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-3xl" />
          ))}
        </div>
      </>
    );
  }
  function ProgramPrintReport({
    program,
    schoolName,
    counselorName,
    principalName,
    evidence,
    evidenceLoading,
  }: {
    program:
      | {
          id: string;
          title: string;
          program_type: string;
          target_group: string;
          program_date: string;
          location: string | null;
          beneficiaries: number;
          goals: string | null;
          status: string;
        }
      | undefined;
    schoolName?: string | null | undefined;
    counselorName?: string | null | undefined;
    principalName?: string | null | undefined;
    evidence: { name: string; url: string }[];
    evidenceLoading: boolean;
  }) {
    if (!program) {
      return (
        <div dir="rtl" className="report-print-root flex min-h-[297mm] items-center justify-center">
          <p className="text-sm text-muted-foreground">اختاري برنامجًا لإنشاء التقرير.</p>
        </div>
      );
    }

    const goals = (program.goals || "")
      .split(/\r?\n|•/)
      .map((item) => item.trim())
      .filter(Boolean);

    return (
      <div
        dir="rtl"
        className="report-print-root w-full bg-white px-6 py-8 text-slate-900 print:w-[210mm] print:px-[10mm] print:py-[8mm]"
      >
        <OfficialReportHeader
          title="تقرير تنفيذ برنامج إرشادي"
          subtitle="تقرير توثيق تنفيذ ومتابعة البرنامج الإرشادي"
          schoolName={schoolName}
          reportDate={program.program_date}
        />

        <section className="mt-6">
          <PrintSectionTitle title="بيانات البرنامج" />

          <div className="grid grid-cols-1 border border-[#075f64]/20">
            <PrintInfoBox label="اسم البرنامج" value={program.title} />

            <PrintInfoBox label="نوع البرنامج" value={program.program_type || "—"} />

            <PrintInfoBox label="الفئة المستهدفة" value={program.target_group || "—"} />

            <PrintInfoBox label="تاريخ التنفيذ" value={program.program_date || "—"} />

            <PrintInfoBox label="المكان" value={program.location || "—"} />

            <PrintInfoBox label="عدد المستفيدات" value={String(program.beneficiaries ?? 0)} />

            <PrintInfoBox label="الحالة" value={program.status || "—"} />
          </div>
        </section>

        <section className="mt-6 break-inside-avoid">
          <PrintSectionTitle title="أهداف البرنامج" />

          <div className="border border-[#075f64]/20 bg-white p-5">
            {goals.length > 0 ? (
              <ul className="list-disc space-y-2 pr-5 text-sm leading-7">
                {goals.map((goal, index) => (
                  <li key={`${goal}-${index}`}>{goal}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">لا توجد أهداف مسجلة.</p>
            )}
          </div>
        </section>

        <section className="mt-6 break-before-page print:break-before-page">
          <PrintSectionTitle title="شواهد تنفيذ البرنامج" />

          {evidenceLoading ? (
            <div className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">
              جاري تجهيز الشواهد...
            </div>
          ) : evidence.length === 0 ? (
            <div className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">
              لا توجد شواهد مرفقة لهذا البرنامج.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4 print:grid-cols-3">
              {evidence.map((image, index) => (
                <figure
                  key={image.name}
                  className="break-inside-avoid overflow-hidden border border-[#075f64]/20 bg-white"
                >
                  <div className="flex h-[42mm] items-center justify-center bg-white p-2">
                    <img
                      src={image.url}
                      alt={`شاهد تنفيذ ${index + 1}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>

                  <figcaption className="border-t border-[#075f64]/15 px-2 py-1.5 text-center text-[9px] font-bold text-[#075f64]">
                    شاهد تنفيذ رقم ({index + 1})
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>

        <section className="mt-5 break-inside-avoid">
          <div className="grid grid-cols-2 gap-5">
            <SignatureBox title="الموجهة الطلابية" name={counselorName || "—"} />

            <SignatureBox title="مديرة المدرسة" name={principalName || "—"} />
          </div>
        </section>

        <footer className="mt-6 border-t border-slate-300 pt-3 text-center">
          <p className="text-[10px] text-slate-500">تقرير رسمي للاستخدام الداخلي</p>
        </footer>
      </div>
    );
  }
  const formLabel = (slug: string) => FORM_TYPES.find((f) => f.slug === slug)?.title ?? slug;
  useEffect(() => {
    const style = document.createElement("style");

    style.innerHTML = `
  @page {
    size: A4;
    margin: 0;
  }

  @media print {
    html,
    body {
      background: white !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    body * {
      visibility: hidden !important;
    }

    .report-print-root,
    .report-print-root * {
      visibility: visible !important;
    }

    .report-print-root {
      position: absolute !important;
      top: 0 !important;
      right: 0 !important;
      width: 210mm !important;
      min-height: 297mm !important;
      margin: 0 !important;
      padding: 8mm 10mm !important;
      background: white !important;
      color: #111 !important;
      box-sizing: border-box !important;
    }

    .break-before-page {
      break-before: page !important;
      page-break-before: always !important;
    }

    .break-inside-avoid {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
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
      {/* =========================
          نسخة الشاشة — لا تتغير
         ========================= */}
<div className="reports-screen">
  {/* عنوان الصفحة */}
  <div className="mb-6 rounded-3xl bg-card px-6 py-6 shadow-soft">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold text-foreground">
          التقارير
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          إعداد وطباعة تقارير أعمال التوجيه والإرشاد
        </p>
      </div>

      
    </div>
  </div>

  {/* تقرير تنفيذ البرنامج */}
  <div className="rounded-3xl bg-card p-6 shadow-soft">
    <div className="mb-6">
      <div className="mb-2 flex items-center gap-2">
        <div className="h-6 w-1 rounded-full bg-[#075f64]" />

        <h2 className="text-lg font-black text-foreground">
          تقرير تنفيذ برنامج إرشادي
        </h2>
      </div>

      <p className="text-sm text-muted-foreground">
        اختاري البرنامج لعرض بيانات التقرير الرسمي وطباعته.
      </p>
    </div>

    {/* اختيار البرنامج */}
    <div>
      <label
        htmlFor="report-program"
        className="mb-2 block text-sm font-bold text-foreground"
      >
        البرنامج
      </label>

      <select
        id="report-program"
        value={selectedProgramId}
        onChange={(e) => setSelectedProgramId(e.target.value)}
        className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm outline-none transition focus:border-[#075f64]"
      >
        <option value="">
          {programsLoading
            ? "جاري تحميل البرامج..."
            : "اختاري البرنامج"}
        </option>

        {programs.map((program) => (
          <option key={program.id} value={program.id}>
            {program.title} — {program.program_date}
          </option>
        ))}
      </select>
    </div>

    {/* معلومات البرنامج بعد الاختيار */}
    {selectedProgram && (
      <div className="mt-6 rounded-2xl border border-[#075f64]/10 bg-[#075f64]/[0.03] p-5">
        <div className="mb-4">
          <p className="text-xs text-muted-foreground">
            البرنامج المختار
          </p>

          <p className="mt-1 text-base font-black text-[#075f64]">
            {selectedProgram.title}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-white p-4">
            <p className="text-xs text-muted-foreground">
              نوع البرنامج
            </p>
            <p className="mt-1 text-sm font-bold">
              {selectedProgram.program_type || "—"}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4">
            <p className="text-xs text-muted-foreground">
              الفئة المستهدفة
            </p>
            <p className="mt-1 text-sm font-bold">
              {selectedProgram.target_group || "—"}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4">
            <p className="text-xs text-muted-foreground">
              عدد المستفيدات
            </p>
            <p className="mt-1 text-sm font-bold">
              {selectedProgram.beneficiaries ?? 0}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4">
            <p className="text-xs text-muted-foreground">
              الحالة
            </p>
            <p className="mt-1 text-sm font-bold">
              {selectedProgram.status || "—"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <Button
            type="button"
            className="rounded-xl px-6"
            onClick={() => window.print()}
          >
            <Printer className="size-4" />
            طباعة التقرير الرسمي
          </Button>
        </div>
      </div>
    )}
  </div>
</div>
          

      {reportMode === "stats" && (
        <>
          {/* =========================
          نسخة الطباعة الرسمية
         ========================= */}
          <div
            dir="rtl"
            className="report-print-root w-full bg-white px-6 py-8 text-slate-900 print:w-[210mm] print:px-[10mm] print:py-[8mm]"
          >
            {/* رأس التقرير */}
            <OfficialReportHeader
              title="التقرير الإحصائي لأعمال التوجيه والإرشاد"
              subtitle="ملخص إحصائي لأعمال التوجيه والإرشاد الطلابي"
              schoolName={profile?.school_name}
              reportDate={reportDate}
            />

            {/* ملخص الأداء */}
            <section className="mt-6">
              <div className="mb-3 flex items-center gap-2">
                <div className="h-5 w-1 bg-[#075f64]" />
                <h2 className="text-base font-black text-[#075f64]">ملخص الأداء</h2>
              </div>

              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[#075f64] text-white">
                    <th className="border border-[#075f64] px-4 py-2 text-right">البيان</th>
                    <th className="border border-[#075f64] px-4 py-2 text-center">العدد</th>
                  </tr>
                </thead>

                <tbody>
                  <tr>
                    <td className="border border-slate-200 px-4 py-2">إجمالي الطالبات</td>
                    <td className="border border-slate-200 px-4 py-2 text-center font-bold text-[#075f64]">
                      {data.studentsTotal}
                    </td>
                  </tr>

                  <tr className="bg-slate-50">
                    <td className="border border-slate-200 px-4 py-2">الجلسات الإرشادية</td>
                    <td className="border border-slate-200 px-4 py-2 text-center font-bold text-[#075f64]">
                      {data.sessionsTotal}
                    </td>
                  </tr>

                  <tr>
                    <td className="border border-slate-200 px-4 py-2">البرامج المنفذة</td>
                    <td className="border border-slate-200 px-4 py-2 text-center font-bold text-[#075f64]">
                      {data.programsTotal}
                    </td>
                  </tr>

                  <tr className="bg-slate-50">
                    <td className="border border-slate-200 px-4 py-2">النماذج المحفوظة</td>
                    <td className="border border-slate-200 px-4 py-2 text-center font-bold text-[#075f64]">
                      {data.formsTotal}
                    </td>
                  </tr>

                  <tr>
                    <td className="border border-slate-200 px-4 py-2 font-bold">
                      إجمالي المستفيدات
                    </td>
                    <td className="border border-slate-200 px-4 py-2 text-center font-black text-[#075f64]">
                      {data.beneficiaries}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* التفاصيل */}
            <div className="mt-6 grid grid-cols-2 gap-5">
              <PrintBreakdown
                title="الطالبات حسب الحالة"
                map={data.byStudentStatus}
                showPercentage
              />

              <PrintBreakdown title="الجلسات الإرشادية حسب النوع" map={data.bySessionType} />

              <PrintBreakdown title="البرامج المنفذة حسب النوع" map={data.byProgramType} />

              <PrintBreakdown title="النماذج المحفوظة" map={data.byFormType} labeler={formLabel} />
            </div>

            {/* الملاحظات */}
            <section className="mt-6 rounded-2xl border border-[#075f64]/20 p-4">
              <h2 className="text-sm font-black text-[#075f64]">ملاحظات عامة</h2>

              <textarea
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
                placeholder="اكتبي الملاحظات العامة هنا..."
                rows={4}
                className="mt-4 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-primary"
              />
            </section>

            {/* التوقيعات */}
            <div className="mt-6 grid grid-cols-2 gap-5">
              <SignatureBox title="الموجهة الطلابية" name={profile?.full_name || "—"} />
              <SignatureBox title="مديرة المدرسة" name={profile?.principal_name || "—"} />
            </div>

            {/* التذييل */}
            <footer className="mt-6 border-t border-slate-300 pt-3 text-center">
              <p className="text-[10px] text-slate-500">تقرير رسمي للاستخدام الداخلي</p>
            </footer>
          </div>
        </>
      )}
      {reportMode === "program" && selectedProgram && (
        <ProgramPrintReport
          program={selectedProgram}
          schoolName={profile?.school_name}
          counselorName={profile?.full_name}
          principalName={profile?.principal_name}
          evidence={programEvidence}
          evidenceLoading={evidenceLoading}
        />
      )}
    </>
  );
}

function PrintInfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[34%_66%] border-b border-[#075f64]/20 last:border-b-0">
      <div className="bg-[#075f64] px-3 py-2.5 text-center text-xs font-bold text-white">
        {label}
      </div>

      <div className="flex min-h-[40px] items-center justify-center bg-white px-3 py-2.5 text-center text-xs font-bold text-[#075f64]">
        {value}
      </div>
    </div>
  );
}

function PrintSectionTitle({ title }: { title: string }) {
  return (
    <div className="mb-3 overflow-hidden border border-[#075f64]/20">
      <div className="bg-[#075f64] px-4 py-2 text-center">
        <h2 className="text-sm font-black text-white">{title}</h2>
      </div>
    </div>
  );
}

function PrintSummaryRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: number;
  last?: boolean;
}) {
  return (
    <tr className={last ? "bg-[#075f64]/[0.06] font-black" : ""}>
      <td className="border border-slate-200 px-4 py-2.5">{label}</td>

      <td className="border border-slate-200 px-4 py-2.5 text-center font-bold text-[#075f64]">
        {value}
      </td>
    </tr>
  );
}

function PrintBreakdown({
  title,
  map,
  labeler,
  showPercentage = false,
}: {
  title: string;
  map: Record<string, number>;
  labeler?: (k: string) => string;
  showPercentage?: boolean;
}) {
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, [, value]) => sum + value, 0);

  return (
    <section className="break-inside-avoid overflow-hidden border border-[#075f64]/20 bg-white">
      <div className="bg-[#075f64] px-4 py-2.5 text-center text-sm font-black text-white">
        {title}
      </div>

      {entries.length === 0 ? (
        <p className="p-4 text-center text-xs text-gray-500">لا توجد بيانات بعد.</p>
      ) : (
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[#075f64]/[0.06]">
              <th className="border-b border-[#075f64]/20 px-3 py-2 text-right">البيان</th>

              <th className="border-b border-[#075f64]/20 px-3 py-2 text-center">العدد</th>

              {showPercentage && (
                <th className="border-b border-[#075f64]/20 px-3 py-2 text-center">النسبة</th>
              )}
            </tr>
          </thead>

          <tbody>
            {entries.map(([key, value], index) => {
              const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : "0.0";

              return (
                <tr key={key} className={index % 2 === 1 ? "bg-slate-50" : "bg-white"}>
                  <td className="border-b border-slate-100 px-3 py-2">
                    {labeler ? labeler(key) : key}
                  </td>

                  <td className="border-b border-slate-100 px-3 py-2 text-center font-bold text-[#075f64]">
                    {value}
                  </td>

                  {showPercentage && (
                    <td className="border-b border-slate-100 px-3 py-2 text-center">
                      {percentage}%
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
function OfficialReportHeader({
  title,
  subtitle,
  schoolName,
  reportDate,
}: {
  title: string;
  subtitle?: string;
  schoolName?: string | null | undefined;
  reportDate: string;
}) {
  const formattedDate = reportDate || "—";

  return (
    <header dir="rtl" className="overflow-hidden border border-[#075f64]/30 bg-white">
      {/* رأس وزارة التعليم */}
      <div className="relative min-h-[145px] bg-[#075f64] px-8 py-5 text-white">
        <div className="grid h-full grid-cols-[1fr_auto_1fr] items-center gap-6">
          {/* الشعار — يمين الديباجة */}
          <div className="flex justify-center">
            <img
              src="/images/ministry-logo.png"
              alt="شعار وزارة التعليم"
              className="h-24 w-auto object-contain"
            />
          </div>

          {/* الفاصل */}
          <div className="h-20 w-px bg-white/80" />

          {/* معلومات الجهة — يسار الديباجة */}
          <div className="text-center leading-7">
            <p className="text-base font-extrabold">المملكة العربية السعودية</p>

            <p className="text-base font-extrabold">وزارة التعليم</p>

            <p className="text-sm font-bold">إدارة التعليم بمنطقة المدينة المنورة</p>
          </div>
        </div>
      </div>

      {/* اسم المدرسة */}
      <div className="relative flex justify-center bg-white">
        <div className="-mt-1 min-w-[58%] border-2 border-[#5bc9ca] bg-[#075f64] px-8 py-2.5 text-center text-white">
          <p className="text-base font-extrabold">{schoolName || "الثانوية الأولى بالعيص"}</p>
        </div>
      </div>

      {/* عنوان التقرير */}
      <div className="px-6 pb-5 pt-4 text-center">
        <h1 className="text-2xl font-black text-[#075f64]">{title}</h1>

        {subtitle && <p className="mt-1 text-xs font-semibold text-gray-500">{subtitle}</p>}

        <p className="mt-2 text-xs font-bold text-gray-600">التاريخ: {formattedDate}</p>

        <p className="mt-1 text-xs font-bold text-gray-600">العام الدراسي: 1447–1448هـ</p>
      </div>
    </header>
  );
}

function SignatureBox({ title, name }: { title: string; name?: string }) {
  return (
    <div className="break-inside-avoid border border-[#075f64]/25 bg-white">
      <div className="bg-[#075f64] px-3 py-2 text-center">
        <h3 className="text-sm font-black text-white">{title}</h3>
      </div>

      <div className="space-y-4 px-4 py-5 text-xs">
        <div className="flex items-end gap-2">
          <span>الاسم:</span>
          <span className="font-bold">{name || "—"}</span>
          <div className="h-5 flex-1 border-b border-slate-300" />
        </div>

        <div className="flex items-end gap-2">
          <span>التوقيع:</span>
          <div className="h-5 flex-1 border-b border-slate-300" />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-3xl bg-card p-6 shadow-soft">
      <p className="text-sm text-muted-foreground">{label}</p>

      <p className="mt-2 text-3xl font-extrabold text-[#075f64]">{value}</p>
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
                <div
                  className="h-full rounded-full bg-[#075f64]"
                  style={{
                    width: `${(v / max) * 100}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
