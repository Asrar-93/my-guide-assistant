import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Building2,
  UserRound,
  Mail,
  MapPin,
  Save,
  CheckCircle2,
  Printer,
  Bell,
  ShieldCheck,
  LogOut,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession, useProfile, useSignOut } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user, loading } = useSession();
  const profile = useProfile(user);
  const signOut = useSignOut();

  const [saving, setSaving] = useState(false);

  const [schoolName, setSchoolName] = useState("");
  const [principalName, setPrincipalName] = useState("");
  const [regionName, setRegionName] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");

  const [showSchoolName, setShowSchoolName] = useState(true);
  const [showRegionName, setShowRegionName] = useState(true);
  const [notifications, setNotifications] = useState(true);

  useEffect(() => {
    if (!profile) return;

    setSchoolName(profile.school_name ?? "");
    setPrincipalName(profile.principal_name ?? "");
    setRegionName(profile.region_name ?? "");
    setFullName(profile.full_name ?? "");
    setUsername(profile.username ?? "");
  }, [profile]);

  useEffect(() => {
    setShowSchoolName(
      localStorage.getItem("sand_show_school_name") !== "false",
    );

    setShowRegionName(
      localStorage.getItem("sand_show_region_name") !== "false",
    );

    setNotifications(
      localStorage.getItem("sand_notifications") !== "false",
    );
  }, []);

  async function saveProfile() {
    if (!user) {
      toast.error("لم يتم العثور على المستخدم الحالي");
      return;
    }

    if (!fullName.trim()) {
      toast.error("اكتبي اسم المرشدة");
      return;
    }

    if (!schoolName.trim()) {
      toast.error("اكتبي اسم المدرسة");
      return;
    }

    setSaving(true);

    try {
        
     const updates = {
  full_name: fullName.trim(),
  username: username.trim() || null,
  region_name: regionName.trim() || null,
  school_name: schoolName.trim(),
  principal_name: principalName.trim() || null,
};

const { error } = await supabase
  .from("profiles")
  .update(updates as never)
  .eq("id", user.id);

if (error) {
  throw error;
}

toast.success("تم حفظ الإعدادات بنجاح");
      // إعادة تحميل بسيطة للصفحة حتى تظهر البيانات الجديدة
      // في القائمة الجانبية وباقي أجزاء النظام.
      window.location.reload();
    } catch (error) {
      console.error(error);
      toast.error("تعذر حفظ الإعدادات");
    } finally {
      setSaving(false);
    }
  }

  function updateSchoolNameVisibility(value: boolean) {
    setShowSchoolName(value);
    localStorage.setItem(
      "sand_show_school_name",
      String(value),
    );

    toast.success(
      value
        ? "سيظهر اسم المدرسة في التقارير"
        : "تم إخفاء اسم المدرسة من التقارير",
    );
  }

  function updateRegionVisibility(value: boolean) {
    setShowRegionName(value);
    localStorage.setItem(
      "sand_show_region_name",
      String(value),
    );

    toast.success(
      value
        ? "سيظهر اسم إدارة التعليم في التقارير"
        : "تم إخفاء إدارة التعليم من التقارير",
    );
  }

  function updateNotifications(value: boolean) {
    setNotifications(value);
    localStorage.setItem(
      "sand_notifications",
      String(value),
    );

    toast.success(
      value
        ? "تم تفعيل الإشعارات"
        : "تم إيقاف الإشعارات",
    );
  }

  function resetPreferences() {
    const confirmed = window.confirm(
      "هل تريدين إعادة إعدادات العرض والإشعارات للوضع الافتراضي؟",
    );

    if (!confirmed) return;

    setShowSchoolName(true);
    setShowRegionName(true);
    setNotifications(true);

    localStorage.setItem("sand_show_school_name", "true");
    localStorage.setItem("sand_show_region_name", "true");
    localStorage.setItem("sand_notifications", "true");

    toast.success("تمت إعادة الإعدادات الافتراضية");
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto w-full max-w-6xl space-y-6">

      {/* =========================
          رأس الصفحة
      ========================== */}
      <div className="rounded-3xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <p className="mb-1 text-sm font-medium text-primary">
              تخصيص سَند
            </p>

            <h1 className="text-2xl font-extrabold tracking-tight">
              الإعدادات
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              إدارة بيانات المدرسة والمرشدة وتفضيلات النظام.
            </p>
          </div>

          <Button
            onClick={saveProfile}
            disabled={saving}
            className="rounded-full"
          >
            {saving ? (
              <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Save className="size-4" />
            )}

            {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
          </Button>

        </div>
      </div>

      {/* =========================
          المحتوى
      ========================== */}
      <div className="grid gap-6 lg:grid-cols-2">

        {/* =========================
            بيانات المدرسة
        ========================== */}
        <section className="rounded-3xl border bg-card p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Building2 className="size-5" />
            </div>

            <div>
              <h2 className="font-extrabold">
                بيانات المدرسة
              </h2>

              <p className="text-xs text-muted-foreground">
                البيانات التي تظهر في النظام والتقارير.
              </p>
            </div>

          </div>

          <div className="space-y-5">

            <div className="space-y-2">
              <Label htmlFor="school-name">
                اسم المدرسة
              </Label>

              <Input
                id="school-name"
                value={schoolName}
                onChange={(e) =>
                  setSchoolName(e.target.value)
                }
                className="rounded-xl"
              />
            </div>
<div className="space-y-2">
  <Label htmlFor="principal-name">
    اسم مديرة المدرسة
  </Label>

  <Input
    id="principal-name"
    value={principalName}
    onChange={(e) => setPrincipalName(e.target.value)}
    className="rounded-xl"
  />
</div>
            <div className="space-y-2">
              <Label htmlFor="region-name">
                إدارة التعليم / المنطقة
              </Label>

              <div className="relative">
                <MapPin className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  id="region-name"
                  value={regionName}
                  onChange={(e) =>
                    setRegionName(e.target.value)
                  }
                  className="rounded-xl pr-10"
                />
              </div>
            </div>

          </div>
        </section>

        {/* =========================
            بيانات المرشدة
        ========================== */}
        <section className="rounded-3xl border bg-card p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UserRound className="size-5" />
            </div>

            <div>
              <h2 className="font-extrabold">
                بيانات المرشدة
              </h2>

              <p className="text-xs text-muted-foreground">
                بيانات الحساب والمرشدة الطلابية.
              </p>
            </div>

          </div>

          <div className="space-y-5">

            <div className="space-y-2">
              <Label htmlFor="full-name">
                اسم المرشدة الطلابية
              </Label>

              <Input
                id="full-name"
                value={fullName}
                onChange={(e) =>
                  setFullName(e.target.value)
                }
                placeholder="الاسم الكامل"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">
                اسم المستخدم
              </Label>

              <Input
                id="username"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value)
                }
                placeholder="اسم المستخدم"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">
                البريد الإلكتروني
              </Label>

              <div className="relative">
                <Mail className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  id="email"
                  value={user?.email ?? ""}
                  readOnly
                  className="rounded-xl bg-muted/40 pr-10"
                />
              </div>

              <p className="text-[11px] text-muted-foreground">
                البريد مرتبط بحساب الدخول ولا يتم تغييره من هذه الصفحة.
              </p>
            </div>

          </div>
        </section>

        {/* =========================
            التقارير والطباعة
        ========================== */}
        <section className="rounded-3xl border bg-card p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Printer className="size-5" />
            </div>

            <div>
              <h2 className="font-extrabold">
                التقارير والطباعة
              </h2>

              <p className="text-xs text-muted-foreground">
                التحكم في المعلومات الظاهرة في التقارير.
              </p>
            </div>

          </div>

          <div className="space-y-3">

            <SettingSwitch
              title="إظهار اسم المدرسة"
              description="إظهار اسم المدرسة في رأس التقارير الرسمية."
              checked={showSchoolName}
              onChange={updateSchoolNameVisibility}
            />

            <SettingSwitch
              title="إظهار إدارة التعليم"
              description="إظهار إدارة التعليم في الديباجة."
              checked={showRegionName}
              onChange={updateRegionVisibility}
            />

          </div>

          <div className="mt-5 flex items-start gap-3 rounded-2xl bg-muted/40 p-4">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />

            <p className="text-xs leading-6 text-muted-foreground">
              التقارير الرسمية في سَند مصممة للطباعة بمقاس A4
              مع الحفاظ على الهوية والتنسيق المعتمد.
            </p>
          </div>

        </section>

        {/* =========================
            الإشعارات
        ========================== */}
        <section className="rounded-3xl border bg-card p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Bell className="size-5" />
            </div>

            <div>
              <h2 className="font-extrabold">
                الإشعارات
              </h2>

              <p className="text-xs text-muted-foreground">
                التحكم في التنبيهات داخل النظام.
              </p>
            </div>

          </div>

          <SettingSwitch
            title="الإشعارات داخل النظام"
            description="إظهار رسائل النجاح والتنبيه بعد تنفيذ العمليات."
            checked={notifications}
            onChange={updateNotifications}
          />

          <div className="mt-5 flex items-start gap-3 rounded-2xl bg-muted/40 p-4">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />

            <p className="text-xs leading-6 text-muted-foreground">
              إيقاف الإشعارات لا يؤثر على حفظ البيانات أو
              عمل النظام.
            </p>
          </div>

        </section>

        {/* =========================
            الحساب
        ========================== */}
        <section className="rounded-3xl border bg-card p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ShieldCheck className="size-5" />
            </div>

            <div>
              <h2 className="font-extrabold">
                الحساب
              </h2>

              <p className="text-xs text-muted-foreground">
                معلومات الجلسة الحالية والحساب.
              </p>
            </div>

          </div>

          <div className="rounded-2xl border bg-muted/20 p-4">

            <div className="flex items-center gap-3">

              <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <UserRound className="size-5" />
              </div>

              <div className="min-w-0">
                <p className="truncate font-bold">
                  {profile?.full_name || "المرشدة الطلابية"}
                </p>

                <p className="truncate text-xs text-muted-foreground">
                  {user?.email || "لا يوجد بريد إلكتروني"}
                </p>
              </div>

            </div>

          </div>

          <Button
            variant="outline"
            className="mt-4 w-full rounded-full"
            onClick={() => void signOut()}
          >
            <LogOut className="size-4" />
            تسجيل الخروج
          </Button>

        </section>

        {/* =========================
            إعادة الإعدادات
        ========================== */}
        <section className="rounded-3xl border bg-card p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <RotateCcw className="size-5" />
            </div>

            <div>
              <h2 className="font-extrabold">
                تفضيلات النظام
              </h2>

              <p className="text-xs text-muted-foreground">
                إعادة إعدادات العرض والإشعارات للوضع الافتراضي.
              </p>
            </div>

          </div>

          <Button
            variant="outline"
            className="w-full rounded-full"
            onClick={resetPreferences}
          >
            <RotateCcw className="size-4" />
            استعادة الإعدادات الافتراضية
          </Button>

        </section>

      </div>
    </div>
  );
}

function SettingSwitch({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border p-4">

      <div className="min-w-0">
        <p className="font-bold">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={[
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked
            ? "bg-primary"
            : "bg-muted-foreground/30",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-1 size-4 rounded-full bg-white shadow-sm transition-transform",
            checked ? "right-1" : "right-6",
          ].join(" ")}
        />
      </button>

    </div>
  );
}