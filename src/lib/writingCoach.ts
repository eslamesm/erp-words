// مدرّب تصحيح الكتابة: بيرد على غلطة المستخدم بالذات — إيه الغلط، القاعدة في سطر، مثال قصير، وسؤال متابعة.
// مش قاموس: مفيش تعريفات ولا بطاقات كلمات، والردود متنوعة مش قالب واحد.

export type CoachKind = "term" | "translate" | "free";

export interface CoachContext {
  kind: CoachKind;
  /** اللي المستخدم كتبه. */
  given: string;
  /** الإجابة الصح. */
  answer: string;
  /** الجملة أو المطلوب بالعربي (سياق التمرين). */
  promptAr?: string;
  /** معنى المصطلح بالعربي (لو موجود). */
  meaningAr?: string;
  /** جملة إنجليزية قصيرة فيها الإجابة الصح. */
  exampleEn?: string;
  /** كلمات ناقصة في الترجمة أو الكتابة الحرة. */
  missing?: string[];
  /** كلمات زايدة. */
  extra?: string[];
  /** ملاحظات الكتابة الحرة (نوع + رسالة). */
  issues?: { type: string; message: string }[];
}

/** رقم ثابت من نص — عشان التنويع يبقى مستقر لكل غلطة (نفس الغلطة = نفس الرد). */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return h;
}

function pick<T>(arr: T[], seed: string): T {
  return arr[hash(seed) % arr.length];
}

const FOLLOW_UPS = [
  "تحب نجرّب جملة تانية بنفس الكلمة؟",
  "أجبلك مثال تاني وأسيبلك الفراغ؟",
  "نجرّب نفس القاعدة على كلمة تانية من درسك؟",
  "تحب أشرح الفرق بين الكلمتين بجملة واحدة زيادة؟",
  "عايز تكتب جملة من عندك وأنا أصححها؟",
];

function followUp(seed: string): string {
  return pick(FOLLOW_UPS, seed);
}

/** قاعدة قصيرة حسب نوع الغلطة في الكتابة الحرة. */
const ISSUE_RULES: Record<string, string> = {
  "capital-i": "كلمة I في الإنجليزي دايمًا بحرف كبير، حتى في وسط الجملة.",
  "capital-start": "كل جملة إنجليزية بتبدأ بحرف كبير.",
  punctuation: "الجملة بتنتهي بنقطة (.) أو علامة استفهام.",
  short: "الجملة الكاملة محتاجة ١٢ كلمة على الأقل عشان المعنى يبان.",
  arabic: "التمرين إنجليزي بالكامل — مفيش حروف عربية جوّه الكتابة.",
  article: "بنكتب a قبل الحرف الساكن، وan قبل الحرف المتحرك (a, e, i, o, u).",
  repeat: "الكلمة بتتكرر مرة واحدة بس — لو اتكررت ورا بعضها احذف واحدة.",
  spacing: "بين كل كلمتين مسافة واحدة.",
  empty: "اكتب جملة واحدة على الأقل.",
  // أخطاء القواعد (grammarCheck.ts)
  "be-base-verb": "الفعل في المضارع البسيط بييجي من غير am/is/are — «I work» مش «I am work».",
  "third-person-dont": "مع he/she/it بنقول doesn't، مش don't.",
  "third-person-s": "مع he/she/it الفعل في المضارع بياخد s (knows, works, goes).",
  "missing-be": "الجملة اللي فيها صفة محتاجة فعل be: «the system is good».",
  "missing-article": "الاسم المفرد المعدود محتاج أداة: a/an، أو the لو المقصود معروف.",
  "plural-after-number": "بعد الأرقام وكلمات الكمية الاسم بيبقى جمع (invoices, reports).",
  "past-tense": "لو الحدث حصل في وقت ماضي (yesterday, last week, ago) الفعل يبقى ماضي.",
};

const ISSUE_EXAMPLES: Record<string, string> = {
  "capital-i": "I posted the invoice yesterday.",
  "capital-start": "The invoice is ready.",
  punctuation: "We closed the month.",
  short: "I posted the invoice to the ledger today.",
  arabic: "I posted the invoice to the ledger.",
  article: "an invoice / a payment",
  repeat: "The report is ready.",
  spacing: "Post the entry now.",
  empty: "The report is ready.",
  "be-base-verb": "I work in the support team.",
  "third-person-dont": "He doesn't know the system.",
  "third-person-s": "She checks the report every day.",
  "missing-be": "The system is ready.",
  "missing-article": "I made an invoice for the customer.",
  "plural-after-number": "I sent three invoices yesterday.",
  "past-tense": "I posted the invoice yesterday.",
};

function termRule(ctx: CoachContext): string {
  if (ctx.meaningAr) return `القاعدة: «${ctx.answer}» معناها ${ctx.meaningAr}، ودي الكلمة اللي الجملة محتاجاها.`;
  return `القاعدة: الكلمة المطلوبة هنا هي «${ctx.answer}» بالظبط.`;
}

/** بيرد على غلطة «المصطلح في سياقه». */
function termReply(ctx: CoachContext, seed: string): string {
  const given = ctx.given.trim();
  const answer = ctx.answer.trim();
  const dist = Math.abs(given.length - answer.length);
  const g = given.toLowerCase();
  const a = answer.toLowerCase();
  const looksLikeSpelling = g.length > 2 && (a.startsWith(g.slice(0, 3)) || g.startsWith(a.slice(0, 3)));

  const head = looksLikeSpelling
    ? `كتبت «${given}» والصح «${answer}» — الفرق بسيط في الهجاء (${dist === 0 ? "حرف أو اتنين" : `${dist} حرف`}).`
    : `انت كتبت «${given}» والجملة محتاجة «${answer}».`;

  const rule = looksLikeSpelling
    ? `القاعدة: راجع هجاء الكلمة حرف بحرف — «${answer}» بتتكتب كده بالظبط.`
    : termRule(ctx);

  const example = ctx.exampleEn ? `مثال: ${ctx.exampleEn}` : `مثال: ${answer}.`;

  return [head, rule, example, followUp(seed)].join("\n");
}

/** بيرد على غلطة «ترجمة جملة». */
function translateReply(ctx: CoachContext, seed: string): string {
  const missing = (ctx.missing ?? []).filter(Boolean);
  const extra = (ctx.extra ?? []).filter(Boolean);
  const given = ctx.given.trim();

  let head: string;
  let rule: string;

  if (missing.length === 0 && extra.length === 0) {
    head = `كل الكلمات موجودة، بس الترتيب مش ترتيب إنجليزي.`;
    rule = "القاعدة: الإنجليزي بيبدأ بالفاعل أو الفعل، والجار والمجرور (to the…) بييجي في الآخر.";
  } else if (missing.length > 0 && extra.length === 0) {
    head = `ناقصك ${missing.length === 1 ? "كلمة" : `${missing.length} كلمات`}: ${missing.join("، ")}.`;
    rule = "القاعدة: كل كلمة في الجملة العربية لازم يبقى لها مقابل إنجليزي — متسيبش كلمة من غير ترجمة.";
  } else if (missing.length > 0 && extra.length > 0) {
    head = `ناقصك ${missing.join("، ")}، وزايد «${extra.join("، ")}».`;
    rule = "القاعدة: ترجم المعنى مش الكلمات — وبعد ما تخلص راجع إن مفيش كلمة ناقصة أو مكررة.";
  } else {
    head = `فيه كلمات زيادة: ${extra.join("، ")}.`;
    rule = "القاعدة: الجملة الإنجليزية المختصرة أوضح — شيل أي كلمة مش موجودة في العربي.";
  }

  const example = ctx.answer ? `الصح: ${ctx.answer}` : "";
  const lines = [head, rule];
  if (example) lines.push(example);
  lines.push(followUp(seed));
  return lines.join("\n");
}

/** بيرد على ملاحظات «الكتابة الحرة». */
function freeReply(ctx: CoachContext, seed: string): string {
  const issues = ctx.issues ?? [];
  const missing = (ctx.missing ?? []).filter(Boolean);
  const first = issues[0];

  if (first) {
    const rule = ISSUE_RULES[first.type] ?? "راجع الملاحظة دي وصحّح الجملة.";
    const example = ISSUE_EXAMPLES[first.type];
    const head =
      first.type === "short"
        ? `كتابتك قصيرة (${ctx.given.split(/\s+/).filter(Boolean).length} كلمة).`
        : `أول حاجة محتاجة تعديل: ${first.message}`;
    const lines = [head, `القاعدة: ${rule}`];
    if (example) lines.push(`مثال: ${example}`);
    if (missing.length > 0) lines.push(`وكمان لسه ما استخدمتش: ${missing.join("، ")}.`);
    lines.push(followUp(seed));
    return lines.join("\n");
  }

  if (missing.length > 0) {
    return [
      `كتابتك سليمة، بس لسه ما استخدمتش: ${missing.join("، ")}.`,
      `القاعدة: التمرين بيقيس استخدام كلمات درسك — جملة واحدة لكل كلمة ناقصة.`,
      followUp(seed),
    ].join("\n");
  }

  return [
    "كتابتك سليمة: الطول كويس والجمل مظبوطة.",
    "القاعدة: كمّل بنفس الشكل — جمل قصيرة وواضحة، كل واحدة بفكرة واحدة.",
    followUp(seed),
  ].join("\n");
}

/** الرد المحلي على غلطة — قصير، على الغلطة نفسها، وبينتهي بسؤال. */
export function coachReply(ctx: CoachContext): string {
  const seed = `${ctx.kind}|${ctx.given}|${ctx.answer}`;
  if (ctx.kind === "term") return termReply(ctx, seed);
  if (ctx.kind === "translate") return translateReply(ctx, seed);
  return freeReply(ctx, seed);
}

/** تعليمات المزوّد الذكي: نفس شكل الرد المحلي (مصحح مدرس، مش قاموس). */
export function coachSystemPrompt(ctx: CoachContext): string {
  return [
    "CORRECTION MODE. The user just made a mistake in a writing exercise inside an ERP-English app.",
    "Answer ONLY about their mistake. Never dump a dictionary card, definitions, part of speech, level, module, or word examples list.",
    "Reply in simple Modern Standard Arabic with short sentences (max 4 lines):",
    "1) What exactly is wrong (quote what they wrote and the correct answer).",
    "2) One short rule that explains why, in one line.",
    "3) One short English example.",
    "4) End with exactly one useful follow-up question.",
    "No filler, no greetings, no long explanations.",
    `Exercise type: ${ctx.kind}.`,
    `What the user wrote: ${ctx.given}`,
    `Correct answer: ${ctx.answer}`,
    ctx.promptAr ? `Exercise prompt (Arabic): ${ctx.promptAr}` : "",
    ctx.meaningAr ? `Meaning of the target term: ${ctx.meaningAr}` : "",
    ctx.missing?.length ? `Missing words: ${ctx.missing.join(", ")}` : "",
    ctx.extra?.length ? `Extra words: ${ctx.extra.join(", ")}` : "",
    ctx.issues?.length ? `Local check issues: ${ctx.issues.map((i) => i.message).join(" | ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
