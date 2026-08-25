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
{ slug: "emergency", title: "سجل الحالات اليومية الطارئة", icon: "siren", desc: "توثيق سجل الحالات اليومية الطارئة" },
] as const;

export type FormSlug = (typeof FORM_TYPES)[number]["slug"];

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "date" | "textarea" | "select" | "number";
  options?: string[];
  full?: boolean;
  section?: string;
};

const commonHeader: FieldDef[] = [
  { name: "student_name", label: "اسم الطالبة", type: "text" },
  { name: "grade", label: "الصف", type: "text" },
  { name: "classroom", label: "الفصل", type: "text" },
];

export const FORM_FIELDS: Record<string, FieldDef[]> = {
  individual: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "session_no",
    label: "رقم الجلسة",
    type: "number",
    section: "بيانات الجلسة",
  },
  {
    name: "referred_by",
    label: "جهة الإحالة",
    type: "select",
    options: [
      "المرشدة",
      "المعلمة",
      "قائدة المدرسة",
      "ولي الأمر",
      "الطالبة نفسها",
    ],
    section: "بيانات الجلسة",
  },
  {
    name: "case_type",
    label: "نوع الحالة",
    type: "select",
    options: [
      "سلوكية",
      "دراسية",
      "نفسية",
      "اجتماعية",
      "صحية",
      "أسرية",
    ],
    section: "بيانات الجلسة",
  },
  {
    name: "problem",
    label: "وصف المشكلة",
    type: "textarea",
    full: true,
    section: "تفاصيل الجلسة",
  },
  {
    name: "goals",
    label: "أهداف الجلسة",
    type: "textarea",
    full: true,
    section: "تفاصيل الجلسة",
  },
  {
    name: "procedures",
    label: "الإجراءات المتخذة",
    type: "textarea",
    full: true,
    section: "تفاصيل الجلسة",
  },
  {
    name: "recommendations",
    label: "التوصيات",
    type: "textarea",
    full: true,
    section: "تفاصيل الجلسة",
  },
  {
    name: "follow_up",
    label: "خطة المتابعة",
    type: "textarea",
    full: true,
    section: "المتابعة",
  },
],
  group: [
  {
    name: "topic",
    label: "موضوع الجلسة",
    type: "text",
    section: "بيانات الجلسة",
  },
  {
    name: "target_group",
    label: "الفئة المستهدفة",
    type: "text",
    section: "بيانات الجلسة",
  },
  {
    name: "attendees",
    label: "عدد الحاضرات",
    type: "number",
    section: "بيانات الجلسة",
  },
  {
    name: "place",
    label: "مكان الجلسة",
    type: "text",
    section: "بيانات الجلسة",
  },
  {
    name: "duration",
    label: "مدة الجلسة",
    type: "text",
    section: "بيانات الجلسة",
  },
  {
    name: "goals",
    label: "أهداف الجلسة",
    type: "textarea",
    full: true,
    section: "تفاصيل الجلسة",
  },
  {
    name: "content",
    label: "محتوى الجلسة",
    type: "textarea",
    full: true,
    section: "تفاصيل الجلسة",
  },
  {
    name: "methods",
    label: "الأساليب والوسائل",
    type: "textarea",
    full: true,
    section: "تفاصيل الجلسة",
  },
  {
    name: "evaluation",
    label: "التقويم والنتائج",
    type: "textarea",
    full: true,
    section: "التقييم والمتابعة",
  },
],
  "case-study": [
  // 1) المعلومات العامة
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "national_id",
    label: "رقم الهوية",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "guardian_name",
    label: "اسم ولي الأمر",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "relation",
    label: "صلة القرابة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "phone_1",
    label: "جوال 1",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "phone_2",
    label: "جوال 2",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "address",
    label: "العنوان",
    type: "text",
    section: "المعلومات العامة",
  },

  // 2) المعلومات الاجتماعية والتعليمية
  {
    name: "parents_status",
    label: "حالة الوالدين",
    type: "text",
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
    name: "lives_with",
    label: "السكن مع",
    type: "text",
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
    name: "father_alive",
    label: "الأب على قيد الحياة",
    type: "select",
    options: ["نعم", "لا"],
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
    name: "father_prisoner",
    label: "الأب سجين",
    type: "select",
    options: ["نعم", "لا"],
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
    name: "father_education",
    label: "المستوى التعليمي للأب",
    type: "text",
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
    name: "mother_alive",
    label: "الأم على قيد الحياة",
    type: "select",
    options: ["نعم", "لا"],
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
    name: "mother_education",
    label: "المستوى التعليمي للأم",
    type: "text",
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
  name: "father_age",
  label: "عمر الأب",
  type: "number",
  section: "المعلومات الاجتماعية والتعليمية",
},
{
  name: "mother_age",
  label: "عمر الأم",
  type: "number",
  section: "المعلومات الاجتماعية والتعليمية",
},
{
  name: "family_relationship",
  label: "العلاقة بين أفراد الأسرة",
  type: "textarea",
  full: true,
  section: "المعلومات الاجتماعية والتعليمية",
},
  {
  name: "family_members",
  label: "عدد أفراد الأسرة",
  type: "number",
  section: "المعلومات الاجتماعية والتعليمية",
},
{
  name: "male_members",
  label: "عدد الذكور",
  type: "number",
  section: "المعلومات الاجتماعية والتعليمية",
},
{
  name: "female_members",
  label: "عدد الإناث",
  type: "number",
  section: "المعلومات الاجتماعية والتعليمية",
},
{
  name: "birth_order",
  label: "ترتيب الطالبة بين إخوتها",
  type: "number",
  section: "المعلومات الاجتماعية والتعليمية",
},
  {
    name: "failed_years",
    label: "سنوات الرسوب",
    type: "text",
    section: "المعلومات الاجتماعية والتعليمية",
  },
  {
    name: "custody_document",
    label: "صك الحضانة",
    type: "text",
    section: "المعلومات الاجتماعية والتعليمية",
  },

  // 3) المعلومات الصحية
  {
    name: "health_status",
    label: "الحالة الصحية",
    type: "textarea",
    full: true,
    section: "المعلومات الصحية",
  },

  // 4) المعلومات الاقتصادية
  {
    name: "father_job",
    label: "وظيفة الأب",
    type: "text",
    section: "المعلومات الاقتصادية",
  },
  {
    name: "mother_job",
    label: "وظيفة الأم",
    type: "text",
    section: "المعلومات الاقتصادية",
  },
  {
    name: "family_income",
    label: "دخل الأسرة",
    type: "select",
    options: [
      "أقل من 3000",
      "3000-5000",
      "أكثر من 5000",
    ],
    section: "المعلومات الاقتصادية",
  },
  {
    name: "social_security",
    label: "مستفيدة من الضمان",
    type: "select",
    options: ["نعم", "لا"],
    section: "المعلومات الاقتصادية",
  },
  {
    name: "housing_ownership",
    label: "ملكية السكن",
    type: "text",
    section: "المعلومات الاقتصادية",
  },
  {
    name: "housing_type",
    label: "نوع السكن",
    type: "text",
    section: "المعلومات الاقتصادية",
  },

  // 5) التفويض والإقرار
  {
    name: "school_authorization",
    label: "تفويض للمدرسة",
    type: "text",
    section: "التفويض والإقرار",
  },
  {
    name: "data_source",
    label: "مصدر البيانات",
    type: "select",
    options: [
      "الطالبة",
      "ولي الأمر",
      "المدرسة",
      "مصدر آخر",
    ],
    section: "التفويض والإقرار",
  },

  // 6) المشكلة والتشخيص
  {
    name: "problem_summary",
    label: "ملخص ما ورد عن المشكلة",
    type: "textarea",
    full: true,
    section: "المشكلة والتشخيص",
  },
  {
    name: "problem_description",
    label: "وصف المشكلة",
    type: "textarea",
    full: true,
    section: "المشكلة والتشخيص",
  },
  {
    name: "initial_diagnosis",
    label: "الأفكار التشخيصية الأولية",
    type: "textarea",
    full: true,
    section: "المشكلة والتشخيص",
  },

  // 7) العبارة التشخيصية
  {
    name: "diagnostic_intro",
    label: "مقدمة العبارة التشخيصية",
    type: "textarea",
    full: true,
    section: "العبارة التشخيصية",
  },
  {
    name: "diagnostic_core",
    label: "جوهر العبارة التشخيصية",
    type: "textarea",
    full: true,
    section: "العبارة التشخيصية",
  },
  {
    name: "diagnostic_conclusion",
    label: "خاتمة العبارة التشخيصية",
    type: "textarea",
    full: true,
    section: "العبارة التشخيصية",
  },

  // 8) الهدف والخطة العلاجية
  {
    name: "treatment_goal",
    label: "الهدف العلاجي",
    type: "textarea",
    full: true,
    section: "الهدف والخطة العلاجية",
  },
  {
    name: "treatment_plan",
    label: "الخطة العلاجية",
    type: "textarea",
    full: true,
    section: "الهدف والخطة العلاجية",
  },
  {
    name: "case_notes",
    label: "ملاحظات حول الحالة",
    type: "textarea",
    full: true,
    section: "الهدف والخطة العلاجية",
  },

  // 9) المتابعة
  {
    name: "follow_up",
    label: "متابعة الحالة",
    type: "textarea",
    full: true,
    section: "المتابعة",
  },
],
  parents: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "guardian_name",
    label: "اسم ولي الأمر",
    type: "text",
    section: "بيانات ولي الأمر",
  },
  {
    name: "relation",
    label: "صلة القرابة",
    type: "text",
    section: "بيانات ولي الأمر",
  },
  {
    name: "phone",
    label: "رقم الجوال",
    type: "text",
    section: "بيانات ولي الأمر",
  },
  {
    name: "channel",
    label: "وسيلة التواصل",
    type: "select",
    options: [
      "اتصال هاتفي",
      "زيارة للمدرسة",
      "رسالة واتساب",
      "استدعاء رسمي",
    ],
    section: "بيانات التواصل",
  },
  {
    name: "reason",
    label: "سبب التواصل",
    type: "textarea",
    full: true,
    section: "تفاصيل التواصل",
  },
  {
    name: "discussion",
    label: "ملخص ما تم مناقشته",
    type: "textarea",
    full: true,
    section: "تفاصيل التواصل",
  },
  {
    name: "guardian_response",
    label: "استجابة ولي الأمر",
    type: "textarea",
    full: true,
    section: "تفاصيل التواصل",
  },
  {
    name: "agreements",
    label: "ما تم الاتفاق عليه",
    type: "textarea",
    full: true,
    section: "المتابعة والإجراءات",
  },
],
  absence: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "absence_days",
    label: "عدد أيام الغياب",
    type: "number",
    section: "بيانات الغياب",
  },
  {
    name: "from_date",
    label: "من تاريخ",
    type: "date",
    section: "بيانات الغياب",
  },
  {
    name: "to_date",
    label: "إلى تاريخ",
    type: "date",
    section: "بيانات الغياب",
  },
  {
    name: "excuse",
    label: "العذر المقدّم",
    type: "select",
    options: [
      "بعذر مقبول",
      "بعذر غير مقبول",
      "بدون عذر",
    ],
    section: "بيانات الغياب",
  },
  {
    name: "reason",
    label: "سبب الغياب",
    type: "textarea",
    full: true,
    section: "تفاصيل الغياب",
  },
  {
    name: "procedures",
    label: "الإجراءات المتخذة",
    type: "textarea",
    full: true,
    section: "الإجراءات والمتابعة",
  },
],
  "repeat-absence": [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "total_days",
    label: "إجمالي أيام الغياب",
    type: "number",
    section: "بيانات الغياب",
  },
  {
    name: "warning_level",
    label: "مستوى الإنذار",
    type: "select",
    options: [
      "إشعار أول",
      "إشعار ثاني",
      "إشعار ثالث",
      "إحالة لإدارة التعليم",
    ],
    section: "بيانات الغياب",
  },
  {
    name: "guardian_notified",
    label: "إبلاغ ولي الأمر",
    type: "select",
    options: ["نعم", "لا"],
    section: "بيانات الغياب",
  },
  {
    name: "causes",
    label: "أسباب الغياب المتكرر",
    type: "textarea",
    full: true,
    section: "أسباب الغياب",
  },
  {
    name: "procedures",
    label: "الإجراءات والخطة العلاجية",
    type: "textarea",
    full: true,
    section: "الإجراءات والخطة العلاجية",
  },
  {
    name: "follow_up",
    label: "نتيجة المتابعة",
    type: "textarea",
    full: true,
    section: "المتابعة",
  },
],
  health: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "condition",
    label: "الحالة الصحية",
    type: "text",
    section: "بيانات الحالة الصحية",
  },
  {
    name: "chronic",
    label: "مرض مزمن",
    type: "select",
    options: ["نعم", "لا"],
    section: "بيانات الحالة الصحية",
  },
  {
    name: "medication",
    label: "الأدوية المستخدمة",
    type: "text",
    section: "بيانات الحالة الصحية",
  },
  {
    name: "emergency_contact",
    label: "جهة اتصال للطوارئ",
    type: "text",
    section: "بيانات الحالة الصحية",
  },
  {
    name: "details",
    label: "تفاصيل الحالة",
    type: "textarea",
    full: true,
    section: "تفاصيل الحالة",
  },
  {
    name: "precautions",
    label: "الاحتياطات المطلوبة داخل المدرسة",
    type: "textarea",
    full: true,
    section: "الإجراءات والاحتياطات",
  },
  {
    name: "procedures",
    label: "الإجراءات المتخذة",
    type: "textarea",
    full: true,
    section: "الإجراءات والاحتياطات",
  },
],
  orphans: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "guardian_name",
    label: "اسم الكافل/ولي الأمر",
    type: "text",
    section: "بيانات ولي الأمر",
  },
  {
    name: "relation",
    label: "صلة القرابة",
    type: "text",
    section: "بيانات ولي الأمر",
  },
  {
    name: "phone",
    label: "رقم الجوال",
    type: "text",
    section: "بيانات ولي الأمر",
  },
  {
    name: "orphan_type",
    label: "نوع الحالة",
    type: "select",
    options: ["يتيمة الأب", "يتيمة الأم", "يتيمة الأبوين"],
    section: "بيانات الحالة",
  },
  {
    name: "support",
    label: "جهات الدعم",
    type: "text",
    section: "بيانات الحالة",
  },
  {
    name: "needs",
    label: "الاحتياجات",
    type: "textarea",
    full: true,
    section: "الاحتياجات والدعم",
  },
  {
    name: "procedures",
    label: "ما قُدّم للطالبة",
    type: "textarea",
    full: true,
    section: "الاحتياجات والدعم",
  },
],
  separation: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "lives_with",
    label: "تعيش مع",
    type: "select",
    options: ["الأم", "الأب", "الجد/الجدة", "أقارب آخرين"],
    section: "بيانات الأسرة",
  },
  {
    name: "contact_person",
    label: "المسؤول عن التواصل",
    type: "text",
    section: "بيانات الأسرة",
  },
  {
    name: "phone",
    label: "رقم الجوال",
    type: "text",
    section: "بيانات الأسرة",
  },
  {
    name: "impact",
    label: "أثر الانفصال على الطالبة",
    type: "textarea",
    full: true,
    section: "أثر الحالة",
  },
  {
    name: "procedures",
    label: "الإجراءات الإرشادية",
    type: "textarea",
    full: true,
    section: "الإجراءات والمتابعة",
  },
  {
    name: "follow_up",
    label: "المتابعة",
    type: "textarea",
    full: true,
    section: "الإجراءات والمتابعة",
  },
],
  financial: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "income_level",
    label: "مستوى الدخل",
    type: "select",
    options: ["ضعيف جدًا", "ضعيف", "متوسط"],
    section: "الوضع الاقتصادي",
  },
  {
    name: "guardian_job",
    label: "مهنة ولي الأمر",
    type: "text",
    section: "الوضع الاقتصادي",
  },
  {
    name: "family_members",
    label: "عدد أفراد الأسرة",
    type: "number",
    section: "الوضع الاقتصادي",
  },
  {
    name: "support_source",
    label: "جهة الدعم",
    type: "text",
    section: "الدعم والاحتياجات",
  },
  {
    name: "needs",
    label: "الاحتياجات",
    type: "textarea",
    full: true,
    section: "الدعم والاحتياجات",
  },
  {
    name: "procedures",
    label: "ما تم تقديمه",
    type: "textarea",
    full: true,
    section: "الدعم والاحتياجات",
  },
],
  emergency: [
  {
    name: "student_name",
    label: "اسم الطالبة",
    type: "select",
    section: "المعلومات العامة",
  },
  {
    name: "grade",
    label: "الصف",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "classroom",
    label: "الفصل",
    type: "text",
    section: "المعلومات العامة",
  },
  {
    name: "case_date",
    label: "تاريخ الحادثة",
    type: "date",
    section: "المعلومات العامة",
  },
  {
    name: "case_day",
    label: "اليوم",
    type: "text",
    section: "المعلومات العامة",
  },

  {
    name: "case_time",
    label: "وقت الحادثة",
    type: "text",
    section: "بيانات الحادثة",
  },
  {
    name: "case_type",
    label: "نوع الحالة",
    type: "select",
    options: [
      "حالة صحية",
      "إصابة",
      "إغماء",
      "سقوط",
      "أزمة نفسية",
      "مشكلة سلوكية",
      "حالة طارئة أخرى",
    ],
    section: "بيانات الحادثة",
  },
  {
    name: "location",
    label: "مكان الحادثة",
    type: "text",
    section: "بيانات الحادثة",
  },
  {
    name: "severity",
    label: "درجة الخطورة",
    type: "select",
    options: ["بسيطة", "متوسطة", "خطيرة"],
    section: "بيانات الحادثة",
  },
  {
    name: "referred_by",
    label: "التحويل / الإبلاغ من قبل",
    type: "select",
    options: [
      "المعلمة",
      "الإدارة",
      "الطالبة",
      "ولي الأمر",
      "أخرى",
    ],
    section: "بيانات الحادثة",
  },

  {
    name: "description",
    label: "وصف الحالة",
    type: "textarea",
    full: true,
    section: "تفاصيل الحالة",
  },
  {
    name: "symptoms",
    label: "الأعراض أو المشكلة الظاهرة",
    type: "textarea",
    full: true,
    section: "تفاصيل الحالة",
  },

  {
    name: "first_aid",
    label: "الإسعافات الأولية المقدمة",
    type: "textarea",
    full: true,
    section: "الإجراءات المتخذة",
  },
  {
    name: "action_taken",
    label: "الإجراءات المتخذة",
    type: "textarea",
    full: true,
    section: "الإجراءات المتخذة",
  },
  {
    name: "notified_parties",
    label: "الجهات التي تم إبلاغها",
    type: "textarea",
    full: true,
    section: "الإجراءات المتخذة",
  },

  {
    name: "outcome",
    label: "ما آلت إليه الحالة",
    type: "textarea",
    full: true,
    section: "المتابعة والنتائج",
  },
  {
    name: "follow_up",
    label: "الإجراء اللاحق / التوصيات",
    type: "textarea",
    full: true,
    section: "المتابعة والنتائج",
  },
  {
    name: "follow_up_status",
    label: "حالة المتابعة",
    type: "select",
    options: [
      "لا تحتاج متابعة",
      "تحتاج متابعة",
      "تمت المتابعة",
      "تم التحويل لجهة مختصة",
    ],
    section: "المتابعة والنتائج",
  },
],
};

export const GRADES = [
  "الأول الابتدائي", "الثاني الابتدائي", "الثالث الابتدائي", "الرابع الابتدائي",
  "الخامس الابتدائي", "السادس الابتدائي", "الأول المتوسط", "الثاني المتوسط",
  "الثالث المتوسط", "الأول الثانوي", "الثاني الثانوي", "الثالث الثانوي",
];

export const SESSION_TYPES = ["إرشاد فردي", "إرشاد جماعي", "متابعة سلوكية", "متابعة دراسية", "تواصل مع ولي أمر"];
export const PROGRAM_TYPES = ["برنامج وقائي", "برنامج إنمائي", "برنامج علاجي", "حملة توعوية", "ورشة عمل"];
export const PROGRAM_CATEGORIES = [
  "البرامج الوزارية",
  "برامج حسب الحاجة",
  "برامج الموجهة الطلابية",
];

export const PROGRAM_LIBRARY: Record<
  string,
  { title: string; goals: string }[]
> = {
  "البرامج الوزارية": [
    {
      title: "برنامج التهيئة الإرشادية",
      goals: "تهيئة الطالبات نفسيًا واجتماعيًا للمرحلة الدراسية وتعريفهن بالأنظمة والخدمات الإرشادية.",
    },
    {
      title: "برنامج التوجيه المهني",
      goals: "تنمية وعي الطالبات بالمسارات التعليمية والمهنية ومساعدتهن على اتخاذ قرارات مهنية مناسبة.",
    },
    {
      title: "برنامج رفق ومناهضة التنمر",
      goals: "تعزيز الاحترام والتسامح والحد من السلوكيات المرتبطة بالتنمر داخل البيئة المدرسية.",
    },
    {
      title: "برنامج توثيق علاقة الأسرة مع المدرسة",
      goals: "تعزيز الشراكة والتواصل الإيجابي بين الأسرة والمدرسة بما يدعم نجاح الطالبة.",
    },
    {
      title: "تعزيز السلوك الإيجابي",
      goals: "تعزيز السلوكيات الإيجابية لدى الطالبات ودعم الممارسات التي تسهم في بيئة مدرسية آمنة ومحفزة.",
    },
    {
      title: "رعاية ودعم الفئات الخاصة",
      goals: "تقديم الدعم والرعاية المناسبة للطالبات اللاتي يحتجن إلى خدمات إرشادية ومساندة خاصة.",
    },
    {
      title: "المجلس الطلابي",
      goals: "تنمية مشاركة الطالبات في الحياة المدرسية وتعزيز مهارات الحوار وتحمل المسؤولية والقيادة.",
    },
    {
      title: "الاحتفاء بالطلبة الخريجين",
      goals: "دعم الطالبات الخريجات والاحتفاء بإنجازاتهن وتعزيز الاستعداد للمرحلة التعليمية أو المهنية القادمة.",
    },
    {
      title: "متكرري الغياب والتأخر الدراسي",
      goals: "الحد من الغياب والتأخر المتكرر ومعالجة أسبابه ودعم انتظام الطالبات دراسيًا.",
    },
  ],

  "برامج حسب الحاجة": [
    {
      title: "الاستخدام الآمن للإنترنت",
      goals: "رفع وعي الطالبات بممارسات الاستخدام الآمن والمسؤول للإنترنت وحماية الخصوصية والبيانات.",
    },
    {
      title: "تنمية الدافعية لرفع المستوى الدراسي",
      goals: "تنمية الدافعية نحو التعلم ومساعدة الطالبات على تطوير عادات دراسية تسهم في تحسين التحصيل.",
    },
    {
      title: "الإرشاد وقت الأزمات",
      goals: "دعم الطالبات نفسيًا وإرشاديًا أثناء الأزمات وتعزيز قدرتهن على التعامل معها بصورة آمنة.",
    },
  ],

  "برامج الموجهة الطلابية": [
    {
      title: "جلسات إرشادية",
      goals: "تقديم الدعم والإرشاد المناسب للطالبات وفق احتياجاتهن الفردية والجماعية.",
    },
    {
      title: "ورش عمل",
      goals: "تنمية معارف ومهارات الطالبات من خلال أنشطة تدريبية وتطبيقية تفاعلية.",
    },
    {
      title: "فعاليات",
      goals: "تنفيذ فعاليات إرشادية وتوعوية تعزز النمو الشخصي والاجتماعي والتعليمي للطالبات.",
    },
    {
      title: "ندوات",
      goals: "رفع وعي الطالبات حول الموضوعات الإرشادية والتربوية ذات الصلة باحتياجاتهن.",
    },
    {
      title: "مسابقات",
      goals: "تعزيز التعلم والمشاركة الإيجابية وتنمية مهارات الطالبات من خلال أنشطة ومسابقات هادفة.",
    },
  ],
};