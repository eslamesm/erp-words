// نصوص صفحتي الخصوصية والشروط (عربي/إنجليزي) — محتوى حقيقي مختصر يطابق سلوك التطبيق.
// تُعرض في صفحتي /privacy و/terms عبر LegalScreen.

export type LegalKind = "privacy" | "terms";

export interface LegalSection {
  h: string;
  p?: string[];
  list?: string[];
}

export interface LegalDoc {
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
}

export const LEGAL_UPDATED = "2027-01-02";

const privacyAr: LegalDoc = {
  title: "سياسة الخصوصية",
  intro:
    "ERP Words تطبيق مجاني لتعلّم مفردات الإنجليزية الخاصة بأنظمة ERP. الصفحة دي بتوضّح إيه البيانات اللي التطبيق بيحتفظ بها، وفين بتتخزن، وإزاي تتحكم فيها.",
  updated: "آخر تحديث: 2 يناير 2027",
  sections: [
    {
      h: "الخلاصة",
      list: [
        "التطبيق مجاني بالكامل: بدون إعلانات، وبدون اشتراك، وبدون شراء داخل التطبيق.",
        "مش لازم حساب عشان تستخدم التطبيق؛ الحساب اختياري للمزامنة بين الأجهزة.",
        "مفيش أدوات تتبّع أو تحليلات، ومفيش بيع بيانات لأي طرف.",
      ],
    },
    {
      h: "البيانات اللي بتتحفظ على جهازك",
      p: ["التطبيق بيحفظ البيانات دي في تخزين المتصفح على جهازك، عشان يشتغل بدون إنترنت:"],
      list: [
        "بياناتك التعريفية: الاسم، العمر، اللغة الأم.",
        "تقدّمك: الكلمات اللي ذاكرتها، نتائج الاختبارات والمراجعة، النقاط والسلسلة اليومية.",
        "إعداداتك، ملاحظاتك، وسجل محادثاتك مع المساعد.",
      ],
    },
    {
      h: "المزامنة السحابية (اختيارية)",
      p: [
        "لو أنشأت حساب بالبريد الإلكتروني وكلمة سر، بيانات التقدّم والإعدادات بتتزامن مع خدمة Supabase (قاعدة بيانات سحابية) وبتتربط بحسابك، عشان تلاقيها لو فتحت التطبيق من جهاز تاني. لو ما عملتش حساب، بياناتك بتفضل على جهازك بس.",
      ],
    },
    {
      h: "المساعد الذكي (اختياري)",
      p: [
        "المساعد بيشتغل افتراضيًا بمحرك محلي داخل التطبيق، ومش بيبعت حاجة لأي جهة. لو فعّلت الذكاء الاصطناعي بمفتاح API خاص بك، نص رسالتك بيتبعت مباشرة لمزوّد الخدمة اللي تختاره (مثل Google أو OpenRouter أو Groq) حسب سياسة الخصوصية بتاعتهم. المفتاح بيتحفظ على جهازك، ومش بيتزامن سحابيًا، ومش بيوصل لسيرفرات التطبيق.",
      ],
    },
    {
      h: "مين بيستخدم التطبيق",
      p: ["التطبيق لأغراض تعليمية للبالغين والمهنيين، ومش موجّه للأطفال تحت 13 سنة."],
    },
    {
      h: "حذف بياناتك",
      p: [
        "تقدر تمسح بيانات التطبيق من إعدادات المتصفح (مسح بيانات الموقع)، أو تمسح سجل المحادثات من داخل المساعد. لو عندك حساب وعايز تحذفه ببياناته، راسلنا على البريد الموجود تحت وهنحذفه.",
      ],
    },
    {
      h: "التغييرات على السياسة",
      p: ["لو اتغيّرت السياسة هنحدّث تاريخ آخر تعديل في أعلى الصفحة."],
    },
    {
      h: "التواصل",
      p: ["لأي سؤال عن الخصوصية أو بياناتك: eslam.202093@gmail.com"],
    },
  ],
};

const privacyEn: LegalDoc = {
  title: "Privacy Policy",
  intro:
    "ERP Words is a free app for learning English vocabulary for ERP systems. This page explains what data the app keeps, where it is stored, and how you control it.",
  updated: "Last updated: 2 January 2027",
  sections: [
    {
      h: "In short",
      list: [
        "The app is completely free: no ads, no subscription, no in-app purchases.",
        "No account is required to use the app; an account is optional for syncing between devices.",
        "No analytics or tracking tools, and no selling of data to anyone.",
      ],
    },
    {
      h: "Data stored on your device",
      p: ["The app keeps the following in your browser storage on your device so it works offline:"],
      list: [
        "Your profile details: name, age, native language.",
        "Your progress: words studied, quiz and review results, points and daily streak.",
        "Your settings, notes, and assistant chat history.",
      ],
    },
    {
      h: "Cloud sync (optional)",
      p: [
        "If you create an account with an email and password, your progress and settings sync to Supabase (a hosted database) and are linked to your account, so they are available when you open the app on another device. Without an account, your data stays on your device only.",
      ],
    },
    {
      h: "AI assistant (optional)",
      p: [
        "The assistant works by default with a local engine inside the app and sends nothing anywhere. If you enable AI with your own API key, the text of your message goes directly to the provider you choose (for example Google, OpenRouter or Groq) under their privacy policy. Your key is stored on your device, is never cloud-synced, and never reaches the app's servers.",
      ],
    },
    {
      h: "Who the app is for",
      p: ["The app is for adult learners and professionals. It is not intended for children under 13."],
    },
    {
      h: "Deleting your data",
      p: [
        "You can clear the app's data from your browser settings (clear site data), or delete chat history from inside the assistant. If you have an account and want it and its data deleted, email us at the address below and we will delete it.",
      ],
    },
    {
      h: "Changes to this policy",
      p: ["If the policy changes, the last-updated date at the top of this page will change too."],
    },
    {
      h: "Contact",
      p: ["For any question about privacy or your data: eslam.202093@gmail.com"],
    },
  ],
};

const termsAr: LegalDoc = {
  title: "شروط الاستخدام",
  intro:
    "باستخدامك تطبيق ERP Words، أنت موافق على الشروط دي. التطبيق مجاني بالكامل، وبيقدّم محتوى تعليمي لمفردات الإنجليزية في مجال أنظمة ERP.",
  updated: "آخر تحديث: 2 يناير 2027",
  sections: [
    {
      h: "الاستخدام",
      p: ["التطبيق للاستخدام التعليمي الشخصي. تقدر تستخدمه على أجهزتك بحرية، بدون رسوم."],
    },
    {
      h: "الحساب",
      p: [
        "لو أنشأت حساب، أنت مسؤول عن الحفاظ على سرية كلمة السر وعن أي نشاط بيتم من خلال حسابك.",
      ],
    },
    {
      h: "المحتوى",
      p: [
        "المحتوى التعليمي مكتوب بعناية وبيتراجع باستمرار، لكنه بيتقدّم «كما هو» من غير ضمان إنه خالي من الأخطاء أو مناسب لكل حالة. المحتوى مش بديل عن نصيحة مهنية أو قانونية أو محاسبية متخصصة.",
      ],
    },
    {
      h: "المساعد الذكي",
      p: [
        "ردود المساعد الذكي (سواء المحرك المحلي أو مزوّد الذكاء الاصطناعي اللي بتختاره) مولّدة آليًا وممكن تغلط. راجعها قبل ما تعتمد عليها في شغل حقيقي.",
      ],
    },
    {
      h: "العلامات التجارية",
      p: [
        "Odoo وأسماء أنظمة ERP التانية علامات تجارية لأصحابها. التطبيق مستقل وغير تابع أو معتمد من أي من الشركات دي، والأسماء بتُستخدم للتعريف التعليمي فقط.",
      ],
    },
    {
      h: "الاستخدام المقبول",
      p: [
        "ممنوع محاولة تعطيل التطبيق أو الإضرار به، أو إساءة استخدامه، أو نسخ محتواه وإعادة نشره تجاريًا.",
      ],
    },
    {
      h: "حدود المسؤولية",
      p: [
        "التطبيق بيتقدّم «كما هو» و«حسب المتاح» من غير ضمانات صريحة أو ضمنية، وفي حدود ما يسمح به القانون.",
      ],
    },
    {
      h: "التغييرات والتواصل",
      p: [
        "ممكن نحدّث الشروط من وقت للتاني، وهنغيّر تاريخ آخر تعديل. لأي سؤال: eslam.202093@gmail.com",
      ],
    },
  ],
};

const termsEn: LegalDoc = {
  title: "Terms of Use",
  intro:
    "By using ERP Words you agree to these terms. The app is completely free and provides educational English vocabulary content for ERP systems.",
  updated: "Last updated: 2 January 2027",
  sections: [
    {
      h: "Use",
      p: ["The app is for personal educational use. You can use it on your devices freely, at no cost."],
    },
    {
      h: "Account",
      p: [
        "If you create an account, you are responsible for keeping your password confidential and for activity carried out through your account.",
      ],
    },
    {
      h: "Content",
      p: [
        "The educational content is written carefully and reviewed regularly, but it is provided as is, without a guarantee that it is error-free or suitable for every situation. It is not a substitute for professional, legal or accounting advice.",
      ],
    },
    {
      h: "AI assistant",
      p: [
        "Replies from the AI assistant (the local engine or the AI provider you choose) are generated automatically and can be wrong. Review them before relying on them for real work.",
      ],
    },
    {
      h: "Trademarks",
      p: [
        "Odoo and other ERP system names are trademarks of their owners. The app is independent and not affiliated with or endorsed by those companies; the names are used for educational reference only.",
      ],
    },
    {
      h: "Acceptable use",
      p: [
        "You may not attempt to disrupt or damage the app, misuse it, or copy its content and republish it commercially.",
      ],
    },
    {
      h: "Limitation of liability",
      p: [
        "The app is provided as is and as available, without express or implied warranties, to the extent permitted by law.",
      ],
    },
    {
      h: "Changes and contact",
      p: [
        "We may update these terms from time to time and will change the last-updated date. Questions: eslam.202093@gmail.com",
      ],
    },
  ],
};

export const LEGAL: Record<LegalKind, { ar: LegalDoc; en: LegalDoc }> = {
  privacy: { ar: privacyAr, en: privacyEn },
  terms: { ar: termsAr, en: termsEn },
};
