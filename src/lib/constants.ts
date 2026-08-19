export const FORM_TYPES = [
  { slug: "individual", title: "الإرشاد الفردي", icon: "user-round", desc: "نموذج جلسة إرشاد فردي للطالبة" },
  { slug: "group", title: "الإرشاد الجماعي", icon: "users", desc: "جلسة إرشاد جماعي لمجموعة طالبات" },
  { slug: "case-study", title: "دراسة الحالة", icon: "clipboard-list", desc: "دراسة حالة مفصّلة ومتابعة" },
  { slug: "parents", title: "التواصل مع ولي الأمر", icon: "phone", desc: "توثيق التواصل مع أولياء الأمور" },
  { slug: "absence", title: "الغياب", icon: "calendar-x", desc: "متابعة غياب الطالبة" },
  { slug: "repeat-absence", title: "الغياب المتكرر", icon: "calendar-off", desc: "إجراءات الغياب المتكرر" },
  { slug: "health", title: "الحالة الصحية", icon: "heart-pulse", desc: "متابعة الحالات الصحية" },
  { slug: "orphans", title: "الأيتام", icon: "hand-heart", desc: "سجل الطالبات الأيتام" },
  { slug: "separation", title: "انفصال الوالدين", icon: "users-round", desc: "متابعة حالات الانفصال" },
  { slug: "financial", title: "الحالة المادية", icon: "wallet", desc: "متابعة الحالات المادية" },
  { slug: "emergency", title: "الحالات الطارئة", icon: "siren", desc: "توثيق الحالات الطارئة" },
] as const;

export type FormSlug = (typeof FORM_TYPES)[number]["slug"];

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "date" | "textarea" | "select" | "number";
  options?: string[];
  full?: boolean;
};

const commonHeader: FieldDef[] = [
  { name: "student_name", label: "اسم الطالبة", type: "text" },
  { name: "grade", label: "الصف", type: "text" },
  { name: "classroom", label: "الفصل", type: "text" },
];

export const FORM_FIELDS: Record<string, FieldDef[]> = {
  individual: [
    ...commonHeader,
    { name: "session_no", label: "رقم الجلسة", type: "number" },
    { name: "referred_by", label: "جهة الإحالة", type: "select", options: ["المرشدة", "المعلمة", "قائدة المدرسة", "ولي الأمر", "الطالبة نفسها"] },
    { name: "case_type", label: "نوع الحالة", type: "select", options: ["سلوكية", "دراسية", "نفسية", "اجتماعية", "صحية", "أسرية"] },
    { name: "problem", label: "وصف المشكلة", type: "textarea", full: true },
    { name: "goals", label: "أهداف الجلسة", type: "textarea", full: true },
    { name: "procedures", label: "الإجراءات المتخذة", type: "textarea", full: true },
    { name: "recommendations", label: "التوصيات", type: "textarea", full: true },
    { name: "follow_up", label: "خطة المتابعة", type: "textarea", full: true },
  ],
  group: [
    { name: "topic", label: "موضوع الجلسة", type: "text" },
    { name: "target_group", label: "الفئة المستهدفة", type: "text" },
    { name: "attendees", label: "عدد الحاضرات", type: "number" },
    { name: "place", label: "مكان الجلسة", type: "text" },
    { name: "duration", label: "مدة الجلسة", type: "text" },
    { name: "goals", label: "أهداف الجلسة", type: "textarea", full: true },
    { name: "content", label: "محتوى الجلسة", type: "textarea", full: true },
    { name: "methods", label: "الأساليب والوسائل", type: "textarea", full: true },
    { name: "evaluation", label: "التقويم والنتائج", type: "textarea", full: true },
  ],
  "case-study": [
    ...commonHeader,
    { name: "age", label: "العمر", type: "number" },
    { name: "guardian_name", label: "ولي الأمر", type: "text" },
    { name: "guardian_job", label: "مهنة ولي الأمر", type: "text" },
    { name: "siblings", label: "عدد الإخوة", type: "number" },
    { name: "problem", label: "تحديد المشكلة", type: "textarea", full: true },
    { name: "info_sources", label: "مصادر جمع المعلومات", type: "textarea", full: true },
    { name: "family_status", label: "الوضع الأسري", type: "textarea", full: true },
    { name: "academic_status", label: "الوضع الدراسي", type: "textarea", full: true },
    { name: "health_status", label: "الوضع الصحي", type: "textarea", full: true },
    { name: "diagnosis", label: "التشخيص", type: "textarea", full: true },
    { name: "treatment_plan", label: "الخطة العلاجية", type: "textarea", full: true },
    { name: "results", label: "النتائج والمتابعة", type: "textarea", full: true },
  ],
  parents: [
    ...commonHeader,
    { name: "guardian_name", label: "اسم ولي الأمر", type: "text" },
    { name: "relation", label: "صلة القرابة", type: "text" },
    { name: "phone", label: "رقم الجوال", type: "text" },
    { name: "channel", label: "وسيلة التواصل", type: "select", options: ["اتصال هاتفي", "زيارة للمدرسة", "رسالة واتساب", "استدعاء رسمي"] },
    { name: "reason", label: "سبب التواصل", type: "textarea", full: true },
    { name: "discussion", label: "ملخص ما تم مناقشته", type: "textarea", full: true },
    { name: "guardian_response", label: "استجابة ولي الأمر", type: "textarea", full: true },
    { name: "agreements", label: "ما تم الاتفاق عليه", type: "textarea", full: true },
  ],
  absence: [
    ...commonHeader,
    { name: "absence_days", label: "عدد أيام الغياب", type: "number" },
    { name: "from_date", label: "من تاريخ", type: "date" },
    { name: "to_date", label: "إلى تاريخ", type: "date" },
    { name: "excuse", label: "العذر المقدّم", type: "select", options: ["بعذر مقبول", "بعذر غير مقبول", "بدون عذر"] },
    { name: "reason", label: "سبب الغياب", type: "textarea", full: true },
    { name: "procedures", label: "الإجراءات المتخذة", type: "textarea", full: true },
  ],
  "repeat-absence": [
    ...commonHeader,
    { name: "total_days", label: "إجمالي أيام الغياب", type: "number" },
    { name: "warning_level", label: "مستوى الإنذار", type: "select", options: ["إشعار أول", "إشعار ثاني", "إشعار ثالث", "إحالة لإدارة التعليم"] },
    { name: "guardian_notified", label: "إبلاغ ولي الأمر", type: "select", options: ["نعم", "لا"] },
    { name: "causes", label: "أسباب الغياب المتكرر", type: "textarea", full: true },
    { name: "procedures", label: "الإجراءات والخطة العلاجية", type: "textarea", full: true },
    { name: "follow_up", label: "نتيجة المتابعة", type: "textarea", full: true },
  ],
  health: [
    ...commonHeader,
    { name: "condition", label: "الحالة الصحية", type: "text" },
    { name: "chronic", label: "مرض مزمن", type: "select", options: ["نعم", "لا"] },
    { name: "medication", label: "الأدوية المستخدمة", type: "text" },
    { name: "emergency_contact", label: "جهة اتصال للطوارئ", type: "text" },
    { name: "details", label: "تفاصيل الحالة", type: "textarea", full: true },
    { name: "precautions", label: "الاحتياطات المطلوبة داخل المدرسة", type: "textarea", full: true },
    { name: "procedures", label: "الإجراءات المتخذة", type: "textarea", full: true },
  ],
  orphans: [
    ...commonHeader,
    { name: "guardian_name", label: "اسم الكافل/ولي الأمر", type: "text" },
    { name: "relation", label: "صلة القرابة", type: "text" },
    { name: "phone", label: "رقم الجوال", type: "text" },
    { name: "orphan_type", label: "نوع الحالة", type: "select", options: ["يتيمة الأب", "يتيمة الأم", "يتيمة الأبوين"] },
    { name: "support", label: "جهات الدعم", type: "text" },
    { name: "needs", label: "الاحتياجات", type: "textarea", full: true },
    { name: "procedures", label: "ما قُدّم للطالبة", type: "textarea", full: true },
  ],
  separation: [
    ...commonHeader,
    { name: "lives_with", label: "تعيش مع", type: "select", options: ["الأم", "الأب", "الجد/الجدة", "أقارب آخرين"] },
    { name: "contact_person", label: "المسؤول عن التواصل", type: "text" },
    { name: "phone", label: "رقم الجوال", type: "text" },
    { name: "impact", label: "أثر الانفصال على الطالبة", type: "textarea", full: true },
    { name: "procedures", label: "الإجراءات الإرشادية", type: "textarea", full: true },
    { name: "follow_up", label: "المتابعة", type: "textarea", full: true },
  ],
  financial: [
    ...commonHeader,
    { name: "income_level", label: "مستوى الدخل", type: "select", options: ["ضعيف جدًا", "ضعيف", "متوسط"] },
    { name: "guardian_job", label: "مهنة ولي الأمر", type: "text" },
    { name: "family_members", label: "عدد أفراد الأسرة", type: "number" },
    { name: "support_source", label: "جهة الدعم", type: "text" },
    { name: "needs", label: "الاحتياجات", type: "textarea", full: true },
    { name: "procedures", label: "ما تم تقديمه", type: "textarea", full: true },
  ],
  emergency: [
    ...commonHeader,
    { name: "incident_time", label: "وقت الحادثة", type: "text" },
    { name: "place", label: "مكان الحادثة", type: "text" },
    { name: "severity", label: "درجة الخطورة", type: "select", options: ["بسيطة", "متوسطة", "خطيرة"] },
    { name: "description", label: "وصف الحالة", type: "textarea", full: true },
    { name: "first_aid", label: "الإسعافات الأولية المقدمة", type: "textarea", full: true },
    { name: "notified", label: "الجهات التي تم إبلاغها", type: "textarea", full: true },
    { name: "outcome", label: "ما آلت إليه الحالة", type: "textarea", full: true },
  ],
};

export const GRADES = [
  "الأول الابتدائي", "الثاني الابتدائي", "الثالث الابتدائي", "الرابع الابتدائي",
  "الخامس الابتدائي", "السادس الابتدائي", "الأول المتوسط", "الثاني المتوسط",
  "الثالث المتوسط", "الأول الثانوي", "الثاني الثانوي", "الثالث الثانوي",
];

export const SESSION_TYPES = ["إرشاد فردي", "إرشاد جماعي", "متابعة سلوكية", "متابعة دراسية", "تواصل مع ولي أمر"];
export const PROGRAM_TYPES = ["برنامج وقائي", "برنامج إنمائي", "برنامج علاجي", "حملة توعوية", "ورشة عمل"];
