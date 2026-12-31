// تدريب الكتابة: المستخدم بيكتب الإنجليزي بنفسه، والتصحيح محلي بالكامل (بدون أي خدمة خارجية).
// التمارين بتتولّد من كلمات درس المستخدم الحالي في المسار، وبتغذّي المراجعة المتباعدة.
import { WORDS } from "@/data/words";
import { applyGrammarFixes, type GrammarFix } from "@/lib/grammarCheck";
import { gamePool, type GamePoolInput } from "@/lib/gamePool";
import type { Word } from "@/types";

export type ExerciseKind = "term-in-context" | "translate" | "free";

export interface WritingExercise {
  id: string;
  kind: ExerciseKind;
  wordId: string;
  /** المعنى العربي المطلوب كتابة مصطلحه. */
  promptAr: string;
  /** الجملة الإنجليزية اللي فيها فراغ (الفراغ بيتعرض للمستخدم كنص). */
  sentence: string;
  /** الجملة الأصلية كاملة — للمقارنة والعرض بعد الإجابة. */
  fullSentence: string;
  /** الإجابة المطلوبة. */
  answer: string;
  hint?: string;
}

export type Verdict = "correct" | "close" | "wrong";

export interface Correction {
  verdict: Verdict;
  /** السبب المختصر بالعربي. */
  reason: string;
  answer: string;
  /** الفرق: ما كتبه المستخدم مقابل الصح. */
  given: string;
}

const BLANK = "______";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** بيدوّر على المصطلح داخل الجملة (بتسامح في حالة الأحرف والجمع البسيط). */
export function blankOut(sentence: string, term: string): string | null {
  const t = term.trim();
  if (!t) return null;
  const pattern = new RegExp(escapeRegExp(t).replace(/\s+/g, "\\s+"), "i");
  if (!pattern.test(sentence)) return null;
  return sentence.replace(pattern, BLANK);
}

/** يبني تمارين "المصطلح في سياقه" من مجموعة كلمات (الدرس الحالي أولًا). */
export function buildExercises(input: GamePoolInput & { count?: number } = {}): WritingExercise[] {
  const count = input.count ?? 5;
  const pool = gamePool({ ...input, limit: Math.max(40, count * 6) }).words;
  const out: WritingExercise[] = [];

  for (const w of pool) {
    if (out.length >= count) break;
    const sentence = w.examples?.[0]?.trim();
    if (!sentence) continue;
    // الكلمات الطويلة أو اللي فيها شرطة مش مناسبة كإجابة كتابة.
    if (w.english.length < 3 || w.english.length > 40) continue;
    const blanked = blankOut(sentence, w.english);
    if (!blanked) continue;
    out.push({
      id: `w-${w.id}`,
      kind: "term-in-context",
      wordId: w.id,
      promptAr: w.arabic,
      sentence: blanked,
      fullSentence: sentence,
      answer: w.english,
      hint: w.definitionAr || w.definitionEn,
    });
  }

  return out;
}

function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[.,;:!?"()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** مسافة تعديل محدودة (Levenshtein) — بتتوقف بدري لو الفرق كبير. */
export function editDistance(a: string, b: string, cap = 3): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > cap) return cap + 1;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > cap) return cap + 1;
    prev = cur;
  }
  return prev[n];
}

/** تصحيح محلي: صح / قريب (غلطة حرف أو مسافة) / غلط، مع سبب مفهوم بالعربي. */
export function correctTerm(given: string, answer: string): Correction {
  const g = normalise(given);
  const a = normalise(answer);
  const base: Correction = { verdict: "wrong", reason: "", answer, given: given.trim() };

  if (!g) return { ...base, reason: "مكتبتش حاجة — جرّب تكتب المصطلح بالإنجليزي." };
  if (g === a) return { ...base, verdict: "correct", reason: "صح، والمصطلح مكتوب زي ما هو في المنهج." };

  const dist = editDistance(g, a, 3);
  const tolerance = a.length <= 6 ? 1 : 2;
  if (dist <= tolerance) {
    const reason =
      g.replace(/\s+/g, "") === a.replace(/\s+/g, "")
        ? "قريب جدًا — الفرق في المسافات بس."
        : "قريب — فيه غلطة حرف أو اتنين في الهجاء.";
    return { ...base, verdict: "close", reason };
  }

  if (a.includes(g) && g.length >= Math.max(3, a.length - 4)) {
    return { ...base, verdict: "close", reason: "كتبت جزء من المصطلح — كمّله." };
  }
  if (g.includes(a)) {
    return { ...base, verdict: "close", reason: "كتبت المصطلح الصح وزوّدت عليه كلمة." };
  }
  return { ...base, verdict: "wrong", reason: "المصطلح مختلف — بص على الإجابة الصح وقارن بالحرف." };
}

/** نتيجة الجلسة: عدد الصح، والكلمات اللي محتاجة مراجعة. */
export function summariseWriting(results: { verdict: Verdict; wordId: string }[]): {
  correct: number;
  close: number;
  wrong: number;
  total: number;
  needsReview: string[];
} {
  const correct = results.filter((r) => r.verdict === "correct").length;
  const close = results.filter((r) => r.verdict === "close").length;
  const wrong = results.filter((r) => r.verdict === "wrong").length;
  return {
    correct,
    close,
    wrong,
    total: results.length,
    needsReview: results.filter((r) => r.verdict !== "correct").map((r) => r.wordId),
  };
}

// ───────────────────────── الدفعة ٢: ترجمة الجمل + الكتابة الحرة ─────────────────────────

export interface TranslationExercise {
  id: string;
  kind: "translate";
  wordId: string;
  /** الجملة العربية المطلوب ترجمتها (من أمثلة المنهج نفسها). */
  promptAr: string;
  /** الترجمة الإنجليزية المعتمدة. */
  answer: string;
  /** بدائل مقبولة (فروق بسيطة في الصياغة). */
  accepted: string[];
}

export interface SentenceCorrection {
  verdict: Verdict;
  reason: string;
  answer: string;
  given: string;
  /** كلمات موجودة في الإجابة الصح وناقصة في كتابته. */
  missing: string[];
  /** كلمات زودها ومش في الإجابة. */
  extra: string[];
}

function tokens(s: string): string[] {
  return normalise(s).split(" ").filter(Boolean);
}

/** يبني تمارين ترجمة الجمل من أمثلة المنهج (عربي ← إنجليزي). */
export function buildTranslationExercises(
  input: GamePoolInput & { count?: number } = {}
): TranslationExercise[] {
  const count = input.count ?? 4;
  const pool = gamePool({ ...input, limit: Math.max(40, count * 8) }).words;
  const out: TranslationExercise[] = [];
  for (const w of pool) {
    if (out.length >= count) break;
    const en = w.examples?.[0]?.trim();
    const ar = w.examplesAr?.[0]?.trim();
    if (!en || !ar) continue;
    const words = en.split(/\s+/);
    if (words.length < 4 || words.length > 16) continue;
    out.push({
      id: `t-${w.id}`,
      kind: "translate",
      wordId: w.id,
      promptAr: ar,
      answer: en,
      accepted: [],
    });
  }
  return out;
}

/** تصحيح ترجمة جملة: مقارنة كلمة بكلمة مع سبب مفهوم. */
export function correctSentence(
  given: string,
  answer: string,
  accepted: string[] = []
): SentenceCorrection {
  const g = given.trim();
  const base: SentenceCorrection = {
    verdict: "wrong",
    reason: "",
    answer,
    given: g,
    missing: [],
    extra: [],
  };
  if (!g) return { ...base, reason: "مكتبتش حاجة — حاول تكتب الجملة بالإنجليزي ولو ناقصة." };

  const gNorm = normalise(g);
  const ok = [answer, ...accepted].some((a) => normalise(a) === gNorm);
  if (ok) return { ...base, verdict: "correct", reason: "صح — الترجمة مطابقة للمعنى المطلوب." };

  const want = tokens(answer);
  const got = tokens(g);
  const pool = [...got];
  const missing: string[] = [];
  for (const t of want) {
    const i = pool.indexOf(t);
    if (i >= 0) pool.splice(i, 1);
    else missing.push(t);
  }
  const extra = pool;
  const sameWords = missing.length === 0 && extra.length === 0;

  if (sameWords) {
    return {
      ...base,
      verdict: "close",
      reason: "كل الكلمات موجودة لكن الترتيب مختلف — رتّبها زي الجملة الإنجليزية.",
      missing,
      extra,
    };
  }
  if (missing.length + extra.length <= 2) {
    return {
      ...base,
      verdict: "close",
      reason: "قريب — ناقص أو زايد كلمة أو اتنين.",
      missing,
      extra,
    };
  }
  const kept = want.length - missing.length;
  const ratio = want.length ? kept / want.length : 0;
  return {
    ...base,
    verdict: ratio >= 0.7 ? "close" : "wrong",
    reason:
      ratio >= 0.7
        ? "المعنى قريب بس فيه كلمات ناقصة أو مختلفة."
        : "الترجمة بعيدة عن المطلوب — بص على الجملة الصح وقارن.",
    missing,
    extra,
  };
}

export interface FreeWritingPrompt {
  id: string;
  kind: "free";
  /** المطلوب كتابته بالعربي. */
  topicAr: string;
  /** كلمات الدرس اللي لازم تستخدمها. */
  targets: { wordId: string; english: string; arabic: string }[];
  minWords: number;
}

export interface FreeWritingIssue {
  type: string;
  message: string;
}

export interface FreeWritingReview {
  ok: boolean;
  wordCount: number;
  sentenceCount: number;
  wordsUsed: string[];
  wordsMissing: string[];
  issues: FreeWritingIssue[];
  /** أخطاء القواعد والتركيب اللي اتلقطت، كل واحد بتصحيحه وسببه. */
  grammarFixes: GrammarFix[];
  /** عدد أخطاء القواعد — بيفرق بين «تعديل بسيط» و«فيها أخطاء». */
  grammarCount: number;
  /** الكتابة بعد تصحيح أخطاء القواعد. */
  corrected: string;
}

/** يبني تمرين كتابة حرة موجّهة من كلمات درس المستخدم. */
export function buildFreePrompt(input: GamePoolInput & { count?: number } = {}): FreeWritingPrompt {
  const pool = gamePool({ ...input, limit: 40 }).words;
  const picked = pool.slice(0, 3);
  return {
    id: "free-1",
    kind: "free",
    topicAr: "اكتب ٣ جمل إنجليزي عن شغلك، واستخدم الكلمات دي:",
    targets: picked.map((w) => ({ wordId: w.id, english: w.english, arabic: w.arabic })),
    minWords: 12,
  };
}

const ARABIC_CHARS = /[\u0600-\u06FF]/;

/** تصحيح محلي للكتابة الحرة: كلمات الدرس + قواعد كتابة شائعة. */
export function reviewFreeWriting(text: string, prompt: FreeWritingPrompt): FreeWritingReview {
  const raw = text.trim();
  const lower = raw.toLowerCase();
  const words = raw.split(/\s+/).filter(Boolean);
  const sentences = raw
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const wordsUsed: string[] = [];
  const wordsMissing: string[] = [];
  for (const t of prompt.targets) {
    const base = t.english.toLowerCase().replace(/[^a-z ]/g, "");
    if (base && lower.includes(base)) wordsUsed.push(t.wordId);
    else wordsMissing.push(t.wordId);
  }

  // أخطاء القواعد الأول — هي اللي بتوقّف المعنى، والتصحيح الشكلي بعدها.
  const { corrected, fixes: grammarFixes } = applyGrammarFixes(raw);

  const issues: FreeWritingIssue[] = [];
  for (const f of grammarFixes) issues.push({ type: f.type, message: f.message });
  if (!raw) {
    issues.push({ type: "empty", message: "مفيش كتابة — اكتب جملة واحدة على الأقل." });
  } else {
    if (ARABIC_CHARS.test(raw))
      issues.push({ type: "arabic", message: "فيه حروف عربية جوّه الكتابة — التمرين إنجليزي بالكامل." });
    if (words.length < prompt.minWords)
      issues.push({
        type: "short",
        message: `الكتابة قصيرة (${words.length} كلمة). الحد الأدنى ${prompt.minWords} كلمة.`,
      });
    if (/\b(i)\b/.test(raw))
      issues.push({ type: "capital-i", message: "اكتب I بحرف كبير دايمًا، مش i." });
    for (const s of sentences) {
      const first = s.replace(/^["'(\s]+/, "").charAt(0);
      if (first && first === first.toLowerCase() && /[a-z]/.test(first)) {
        issues.push({ type: "capital-start", message: `الجملة «${s.slice(0, 30)}…» بتبدأ بحرف صغير.` });
        break;
      }
    }
    if (raw && !/[.!?]$/.test(raw))
      issues.push({ type: "punctuation", message: "ناقص نقطة أو علامة استفهام في آخر الكتابة." });
    if (/\s{2,}/.test(raw))
      issues.push({ type: "spacing", message: "فيه مسافات زيادة بين الكلمات." });
    const dup = raw.match(/\b([a-zA-Z]{2,})\s+\1\b/i);
    if (dup) issues.push({ type: "repeat", message: `الكلمة «${dup[1]}» مكررة ورا بعضها.` });
    if (/\ba\s+[aeiou]/i.test(raw))
      issues.push({ type: "article", message: "قبل حرف متحرك استخدم an بدل a." });
    if (/\ban\s+[bcdfgjklmnpqrstvwxyz]/i.test(raw))
      issues.push({ type: "article", message: "قبل حرف ساكن استخدم a بدل an." });
  }

  const ok = issues.length === 0 && wordsMissing.length === 0;
  return {
    ok,
    wordCount: words.length,
    sentenceCount: sentences.length,
    wordsUsed,
    wordsMissing,
    issues,
    grammarFixes,
    grammarCount: grammarFixes.length,
    corrected,
  };
}
