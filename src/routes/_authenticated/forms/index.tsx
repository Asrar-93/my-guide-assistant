import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FileText, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { FORM_TYPES } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/forms/")({
  head: () => ({
    meta: [
      { title: "النماذج الرسمية | سَند" },
      { name: "description", content: "أحد عشر نموذجًا إرشاديًا رسميًا جاهزًا للتعبئة والطباعة بمقاس A4." },
      { property: "og:title", content: "النماذج الرسمية | سَند" },
      { property: "og:description", content: "نماذج التوجيه والإرشاد جاهزة للطباعة." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FormsIndex,
});

function FormsIndex() {
  const { data: counts } = useQuery({
    queryKey: ["form-counts"],
    queryFn: async () => {
      const { data } = await supabase.from("form_records").select("form_type");
      const map: Record<string, number> = {};
      for (const r of data ?? []) map[r.form_type] = (map[r.form_type] ?? 0) + 1;
      return map;
    },
  });

  return (
    <>
      <PageHeader
        title="النماذج الرسمية"
        subtitle="١١ نموذجًا إرشاديًا — تعبئة إلكترونية وحفظ وطباعة بمقاس A4"
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {FORM_TYPES.map((f) => (
          <Link
            key={f.slug}
            to="/forms/$slug"
            params={{ slug: f.slug }}
            className="group rounded-3xl bg-card p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <FileText className="size-5" />
              </span>
              {!!counts?.[f.slug] && <Badge variant="secondary">{counts[f.slug]} سجل</Badge>}
            </div>
            <h2 className="mt-4 text-lg font-bold">{f.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              فتح النموذج <ArrowLeft className="size-4 transition group-hover:-translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
