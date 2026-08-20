import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { HeartHandshake, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useSession, safeRedirect } from "@/lib/auth";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | سَند" },
      { name: "description", content: "سجّلي الدخول إلى منصة سَند لإدارة أعمال التوجيه والإرشاد الطلابي." },
      { property: "og:title", content: "تسجيل الدخول | سَند" },
      { property: "og:description", content: "دخول آمن إلى منصة سَند للمرشدات الطلابيات." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const signInSchema = z.object({
  email: z.string().trim().email({ message: "البريد الإلكتروني غير صحيح" }).max(255),
  password: z.string().min(6, { message: "كلمة المرور ٦ أحرف على الأقل" }).max(72),
});

const signUpSchema = signInSchema.extend({
  fullName: z.string().trim().min(3, { message: "اكتبي الاسم الكامل" }).max(100),
  schoolName: z.string().trim().max(120).optional(),
});

function AuthPage() {
  const search = Route.useSearch();
  const router = useRouter();
  const { session, loading } = useSession();
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const target = safeRedirect(search.redirect);

  useEffect(() => {
    if (!loading && session) void router.navigate({ to: target, replace: true });
  }, [loading, session, router, target]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signInSchema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "بيانات غير صحيحة");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) {
      toast.error("اسم المستخدم أو كلمة المرور غير صحيحة");
      return;
    }
    toast.success("أهلًا بكِ 👋");
    void router.navigate({ to: target, replace: true });
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
      fullName: fd.get("fullName"),
      schoolName: fd.get("schoolName") || undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "بيانات غير صحيحة");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}${target}`,
        data: {
          full_name: parsed.data.fullName,
          school_name: parsed.data.schoolName ?? "",
        },
      },
    });
    setBusy(false);
    if (error) {
      const m = error.message.toLowerCase();
      toast.error(
        m.includes("already registered") || m.includes("already been registered")
          ? "هذا البريد مسجّل مسبقًا"
          : m.includes("weak") || m.includes("pwned")
            ? "كلمة المرور ضعيفة أو مسربة سابقًا — اختاري كلمة مرور أقوى (أحرف وأرقام ورموز)"
            : m.includes("invalid") && m.includes("email")
              ? "البريد الإلكتروني غير مقبول، جرّبي بريدًا آخر"
              : m.includes("rate")
                ? "محاولات كثيرة، انتظري قليلًا ثم أعيدي المحاولة"
                : `تعذّر إنشاء الحساب: ${error.message}`,
      );
      return;
    }
    if (!data.session) {
      setPendingEmail(parsed.data.email);
      toast.success("تم إنشاء الحساب — تحقّقي من بريدك لتأكيد الحساب");
      return;
    }
    toast.success("تم إنشاء الحساب بنجاح");
    void router.navigate({ to: target, replace: true });
  }


  async function handleGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("تعذّر تسجيل الدخول عبر Google");
      return;
    }
    if (result.redirected) return;
    void router.navigate({ to: target, replace: true });
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-gradient-hero p-12 text-primary-foreground lg:flex">
        <Link to="/" className="flex items-center gap-3 text-xl font-bold">
          <HeartHandshake className="size-7" />
          سَند
        </Link>
        <div>
          <h2 className="text-4xl font-extrabold leading-snug">
            ملفكِ الإرشادي
            <br /> منظّم وجاهز دائمًا
          </h2>
          <p className="mt-4 max-w-md text-primary-foreground/80">
            الطالبات، الجلسات، البرامج، والنماذج الرسمية — محفوظة بأمان على الخادم ويمكن الوصول
            إليها من أي جهاز.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/60">
          منصة إدارة ومتابعة التوجيه والإرشاد الطلابي
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-14">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <HeartHandshake className="mx-auto size-10 text-primary" />
            <h1 className="mt-3 text-3xl font-extrabold">سَند</h1>
          </div>

          {pendingEmail && (
            <div className="mb-6 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-sm">
              أرسلنا رسالة تأكيد إلى <strong>{pendingEmail}</strong>. افتحي الرابط في بريدك ثم
              سجّلي الدخول.
            </div>
          )}

          <Tabs defaultValue={search.mode === "signup" ? "signup" : "signin"}>
            <TabsList className="grid w-full grid-cols-2 rounded-full">
              <TabsTrigger value="signin" className="rounded-full">
                تسجيل الدخول
              </TabsTrigger>
              <TabsTrigger value="signup" className="rounded-full">
                حساب جديد
              </TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-8">
              <form onSubmit={handleSignIn} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="si-email">البريد الإلكتروني</Label>
                  <Input id="si-email" name="email" type="email" autoComplete="email" placeholder="name@school.edu.sa" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="si-pass">كلمة المرور</Label>
                  <Input id="si-pass" name="password" type="password" autoComplete="current-password" placeholder="••••••••" />
                </div>
                <Button type="submit" className="w-full rounded-full" size="lg" disabled={busy}>
                  {busy && <Loader2 className="size-4 animate-spin" />} دخول
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-8">
              <form onSubmit={handleSignUp} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="su-name">الاسم الكامل</Label>
                  <Input id="su-name" name="fullName" placeholder="مثال: أسرار جوهني" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-school">اسم المدرسة</Label>
                  <Input id="su-school" name="schoolName" placeholder="مثال: الثانوية الأولى" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-email">البريد الإلكتروني</Label>
                  <Input id="su-email" name="email" type="email" autoComplete="email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-pass">كلمة المرور</Label>
                  <Input id="su-pass" name="password" type="password" autoComplete="new-password" />
                </div>
                <Button type="submit" className="w-full rounded-full" size="lg" disabled={busy}>
                  {busy && <Loader2 className="size-4 animate-spin" />} إنشاء الحساب
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="my-7 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            أو
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button
            variant="outline"
            size="lg"
            className="w-full rounded-full"
            onClick={handleGoogle}
            disabled={busy}
          >
            المتابعة باستخدام Google
          </Button>
        </div>
      </section>
    </main>
  );
}
