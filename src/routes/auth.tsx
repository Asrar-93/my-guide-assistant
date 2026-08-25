import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { HeartHandshake, Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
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

const signUpSchema = z
  .object({
    fullName: z.string().trim().min(3, { message: "اكتبي الاسم الكامل" }).max(100),
    username: z
      .string()
      .trim()
      .min(3, { message: "اسم المستخدم ٣ أحرف على الأقل" })
      .max(50)
      .regex(/^[A-Za-z0-9._-]+$/, { message: "اسم المستخدم بأحرف إنجليزية وأرقام فقط" }),
    email: z.string().trim().email({ message: "البريد الإلكتروني غير صحيح" }).max(255),
    password: z.string().min(6, { message: "كلمة المرور ٦ أحرف على الأقل" }).max(72),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "كلمتا المرور غير متطابقتين",
    path: ["confirmPassword"],
  });

function AuthPage() {
  const search = Route.useSearch();
  const router = useRouter();
  const { authed, loading } = useSession();
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const target = safeRedirect(search.redirect);

  useEffect(() => {
    if (!loading && authed) void router.navigate({ to: target, replace: true });
  }, [loading, authed, router, target]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const identifier = String(fd.get("email") ?? "").trim();
    if (identifier && !identifier.includes("@")) {
      toast.error("يرجى إدخال البريد الإلكتروني المسجّل للدخول");
      return;
    }
    const parsed = signInSchema.safeParse({
      email: identifier,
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
  console.error("Password reset error:", error);
  toast.error(error.message);
  return;
}
    toast.success("أهلًا بكِ 👋");
    void router.navigate({ to: target, replace: true });
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({
      fullName: fd.get("fullName"),
      username: fd.get("username"),
      email: fd.get("email"),
      password: fd.get("password"),
      confirmPassword: fd.get("confirmPassword"),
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
        data: {
          full_name: parsed.data.fullName,
          username: parsed.data.username,
        },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });
    setBusy(false);

    if (error) {
      toast.error(
        error.message.toLowerCase().includes("already registered") ||
          error.message.toLowerCase().includes("already exists")
          ? "هذا البريد الإلكتروني مسجّل من قبل"
          : "تعذّر إنشاء الحساب، حاولي مرة أخرى",
      );
      return;
    }

    if (data.session) {
      // Email confirmation is disabled on the project — user is signed in immediately.
      toast.success("تم إنشاء الحساب بنجاح 🎉");
      void router.navigate({ to: target, replace: true });
      return;
    }

    // Email confirmation is required before the account can sign in.
    setPendingEmail(parsed.data.email);
    toast.success("تم إنشاء الحساب — أرسلنا رابط تفعيل إلى بريدك");
  }

  async function handleResendConfirmation() {
    if (!pendingEmail) return;
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: pendingEmail,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    setBusy(false);
    if (error) {
      toast.error("تعذّر إعادة إرسال رابط التفعيل");
      return;
    }
    toast.success("أعدنا إرسال رابط التفعيل إلى بريدك");
  }
async function handleResetPassword(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  const fd = new FormData(e.currentTarget);
  const email = String(fd.get("resetEmail") ?? "").trim();

  if (!email) {
    toast.error("أدخلي بريدك الإلكتروني");
    return;
  }

  const parsed = z.string().email("البريد الإلكتروني غير صحيح").safeParse(email);

  if (!parsed.success) {
    toast.error(parsed.error.message);
    return;
  }

  setBusy(true);

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${window.location.origin}/auth?mode=reset`,
  });

  setBusy(false);

  if (error) {
  console.error("Password reset error:", error);
  toast.error(error.message);
  return;
}

  setResetSent(true);
  toast.success("تم إرسال رابط استعادة كلمة المرور إلى بريدك");
}
  async function handleGoogle() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) {
      setBusy(false);
      toast.error("تعذّر تسجيل الدخول عبر Google");
    }
    // On success Supabase redirects the browser to Google automatically;
    // no further action needed here.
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

          {resetMode ? (
  <div className="space-y-6">
    <div className="text-center">
      <h2 className="text-2xl font-extrabold">استعادة كلمة المرور</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        أدخلي بريدك الإلكتروني وسنرسل لك رابطًا لإعادة تعيين كلمة المرور.
      </p>
    </div>

    {resetSent ? (
      <div className="space-y-4 text-center">
        <MailCheck className="mx-auto size-10 text-primary" />
        <p className="text-sm">
          إذا كان البريد مسجلًا لدينا، ستصلك رسالة تحتوي على رابط استعادة كلمة المرور.
        </p>

        <button
          type="button"
          onClick={() => {
            setResetMode(false);
            setResetSent(false);
          }}
          className="font-semibold text-primary hover:underline"
        >
          العودة لتسجيل الدخول
        </button>
      </div>
    ) : (
      <form onSubmit={handleResetPassword} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="reset-email">البريد الإلكتروني</Label>
          <Input
            id="reset-email"
            name="resetEmail"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
          />
        </div>

        <Button
          type="submit"
          className="w-full rounded-full"
          size="lg"
          disabled={busy}
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          إرسال رابط الاستعادة
        </Button>

        <button
          type="button"
          onClick={() => setResetMode(false)}
          className="w-full text-sm text-muted-foreground hover:underline"
        >
          العودة لتسجيل الدخول
        </button>
      </form>
    )}
  </div>
) : pendingEmail ? (
            <div className="space-y-6 text-center">
              <MailCheck className="mx-auto size-10 text-primary" />
              <h2 className="mt-3 text-2xl font-extrabold">تحقّقي من بريدك الإلكتروني</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                أرسلنا رابط تفعيل إلى <strong>{pendingEmail}</strong>. اضغطي على الرابط لتفعيل
                حسابك، ثم ستدخلين تلقائيًا.
              </p>

              <div className="flex items-center justify-center gap-4 text-sm">
                <button
                  type="button"
                  onClick={() => void handleResendConfirmation()}
                  disabled={busy}
                  className="font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  إعادة إرسال الرابط
                </button>
                <button
                  type="button"
                  onClick={() => setPendingEmail(null)}
                  className="text-muted-foreground hover:underline"
                >
                  رجوع
                </button>
              </div>
            </div>
          ) : (
            <>
              <Tabs defaultValue={search.mode === "signup" ? "signup" : "signin"}>
                <TabsList className="grid w-full grid-cols-2 rounded-full">
                  <TabsTrigger value="signin" className="rounded-full">
                    تسجيل الدخول
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="rounded-full">
                    إنشاء حساب جديد
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="signin" className="mt-8">
                  <form onSubmit={handleSignIn} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="si-email">البريد الإلكتروني</Label>
                      <Input id="si-email" name="email" autoComplete="username" />
                    </div>
                    <div className="space-y-2">
  <div className="flex items-center justify-between">
    <Label htmlFor="si-pass">كلمة المرور</Label>

    <button
      type="button"
      onClick={() => setResetMode(true)}
      className="text-sm font-semibold text-primary hover:underline"
    >
      نسيتِ كلمة المرور؟
    </button>
  </div>

  <Input
    id="si-pass"
    name="password"
    type="password"
    autoComplete="current-password"
  />
</div>
                    <Button type="submit" className="w-full rounded-full" size="lg" disabled={busy}>
                      {busy && <Loader2 className="size-4 animate-spin" />} تسجيل الدخول
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup" className="mt-8">
                  <form onSubmit={handleSignUp} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="su-name">الاسم الكامل</Label>
                      <Input id="su-name" name="fullName" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-username">اسم المستخدم</Label>
                      <Input id="su-username" name="username" dir="ltr" autoComplete="username" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-email">البريد الإلكتروني</Label>
                      <Input id="su-email" name="email" type="email" dir="ltr" autoComplete="email" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-pass">كلمة المرور</Label>
                      <Input id="su-pass" name="password" type="password" autoComplete="new-password" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-pass2">تأكيد كلمة المرور</Label>
                      <Input id="su-pass2" name="confirmPassword" type="password" autoComplete="new-password" />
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
            </>
          )}
        </div>
      </section>
    </main>
  );
}