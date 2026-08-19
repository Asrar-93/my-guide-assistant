import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import {
  HeartHandshake,
  ShieldCheck,
  FileText,
  Users,
  CalendarCheck,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "سَند | منصة إدارة التوجيه والإرشاد الطلابي" },
      {
        name: "description",
        content:
          "منصة سَند تساعد المرشدة الطلابية على إدارة سجل الطالبات والجلسات والبرامج والنماذج الرسمية بشكل آمن ومنظّم.",
      },
      { property: "og:title", content: "سَند | منصة إدارة التوجيه والإرشاد الطلابي" },
      {
        property: "og:description",
        content: "سجل الطالبات، الجلسات الإرشادية، البرامج، والنماذج الرسمية الجاهزة للطباعة.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Users, title: "سجل الطالبات", text: "بيانات كاملة لكل طالبة مع تاريخها الإرشادي في مكان واحد." },
  { icon: CalendarCheck, title: "الجلسات الإرشادية", text: "توثيق الجلسات الفردية والجماعية والإجراءات والتوصيات." },
  { icon: FileText, title: "١١ نموذجًا رسميًا", text: "نماذج جاهزة للتعبئة والطباعة بمقاس A4 معتمد." },
  { icon: BarChart3, title: "تقارير فورية", text: "إحصاءات لحظية عن الجلسات والبرامج والحالات." },
  { icon: ShieldCheck, title: "حماية البيانات", text: "تسجيل دخول آمن وصلاحيات، والبيانات محفوظة على الخادم لا على الجهاز." },
  { icon: HeartHandshake, title: "متابعة الحالات", text: "أيتام، حالات صحية، انفصال، حالات مادية وطارئة." },
];

function Landing() {
  const { session, loading } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && session) void router.navigate({ to: "/dashboard", replace: true });
  }, [loading, session, router]);

  return (
    <main className="min-h-screen bg-background">
      <section className="relative overflow-hidden bg-gradient-hero px-6 py-24 text-primary-foreground">
        <div className="mx-auto max-w-5xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-4 py-1.5 text-sm backdrop-blur">
            <HeartHandshake className="size-4" />
            منصة التوجيه والإرشاد الطلابي
          </span>
          <h1 className="mt-6 text-5xl font-extrabold leading-tight sm:text-6xl">سَند</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-primary-foreground/80">
            مساعد المرشدة الطلابية — نظام متكامل لإدارة الطالبات والجلسات والبرامج والنماذج
            الرسمية، بواجهة عربية بسيطة وبيانات محفوظة بأمان.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="secondary" className="rounded-full px-8 text-base">
              <Link to="/auth">تسجيل الدخول</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-primary-foreground/30 bg-transparent px-8 text-base text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Link to="/auth" search={{ mode: "signup" }}>
                إنشاء حساب جديد
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold">كل أعمال الإرشاد في مكان واحد</h2>
        <p className="mt-3 text-center text-muted-foreground">
          صُمّمت سَند لتختصر على المرشدة وقت التوثيق وتضمن جاهزية الملف الإرشادي طوال العام.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <article
              key={f.title}
              className="rounded-3xl border bg-card p-7 shadow-soft transition-shadow hover:shadow-card"
            >
              <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <f.icon className="size-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        سَند — منصة إدارة ومتابعة التوجيه والإرشاد الطلابي
      </footer>
    </main>
  );
}
