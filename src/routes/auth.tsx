import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { HeartHandshake, Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useSession, safeRedirect } from "@/lib/auth";
import { createUser, sendOtp, verifyOtp, setApiSession } from "@/lib/api-auth";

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
  const [otpStage, setOtpStage] = useState<null | { email: string; username: string; fullName: string }>(null);
  const [code, setCode] = useState("");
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
    const created = await createUser({
      username: parsed.data.username,
      email: parsed.data.email,
      password: parsed.data.password,
      fullName: parsed.data.fullName,
    });
    if (!created.ok) {
      setBusy(false);
      toast.error(created.message ?? "تعذّر إنشاء الحساب");
      return;
    }

    const sent = await sendOtp(parsed.data.email);
    setBusy(false);
    if (!sent.ok) {
      toast.error(sent.message ?? "تم إنشاء الحساب لكن تعذّر إرسال رمز التحقق");
      return;
    }

    setCode("");
    setOtpStage({
      email: parsed.data.email,
      username: parsed.data.username,
      fullName: parsed.data.fullName,
    });
    toast.success("تم إنشاء الحساب — أرسلنا رمز التحقق إلى بريدك");
  }

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!otpStage) return;
    if (!/^\d{6}$/.test(code)) {
      toast.error("أدخلي رمز التحقق المكوّن من ٦ أرقام");
      return;
    }
    setBusy(true);
    const result = await verifyOtp(otpStage.email, code);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message ?? "رمز التحقق غير صحيح أو منتهي الصلاحية");
      return;
    }
    setApiSession({
      email: otpStage.email,
      username: otpStage.username,
      fullName: otpStage.fullName,
    });
    toast.success("تم تأكيد بريدك بنجاح 🎉");
    void router.navigate({ to: "/dashboard", replace: true });
  }

  async function handleResend() {
    if (!otpStage) return;
    setBusy(true);
    const sent = await sendOtp(otpStage.email);
    setBusy(false);
    if (!sent.ok) {
      toast.error(sent.message ?? "تعذّر إعادة إرسال الرمز");
      return;
    }
    toast.success("أعدنا إرسال رمز التحقق إلى بريدك");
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

          {otpStage ? (
            <div className="space-y-6">
              <div className="text-center">
                <MailCheck className="mx-auto size-10 text-primary" />
                <h2 className="mt-3 text-2xl font-extrabold">تحقّقي من بريدك الإلكتروني</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  أرسلنا رمز تحقق من ٦ أرقام إلى <strong>{otpStage.email}</strong>
                </p>
              </div>

              <form onSubmit={handleVerify} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="otp">رمز التحقق</Label>
                  <Input
                    id="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="text-center text-2xl font-bold tracking-[0.5em]"
                  />
                </div>
                <Button type="submit" className="w-full rounded-full" size="lg" disabled={busy}>
                  {busy && <Loader2 className="size-4 animate-spin" />} تحقّق
                </Button>
              </form>

              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => void handleResend()}
                  disabled={busy}
                  className="font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  إعادة إرسال الرمز
                </button>
                <button
                  type="button"
                  onClick={() => setOtpStage(null)}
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
                      <Label htmlFor="si-email">البريد الإلكتروني أو اسم المستخدم</Label>
                      <Input id="si-email" name="email" autoComplete="username" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="si-pass">كلمة المرور</Label>
                      <Input id="si-pass" name="password" type="password" autoComplete="current-password" />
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
