// تدريب الكتابة: المستخدم بيكتب الإنجليزي بنفسه، والتصحيح محلي بالكامل (بدون أي خدمة خارجية).
// التمارين بتتولّد من كلمات درس المستخدم الحالي في المسار، وبتغذّي المراجعة المتباعدة.
import { WORDS } from "@/data/words";
import { gamePool, type GamePoolInput } from "@/lib/gamePool";
import type { Word } from "@/types";

export type ExerciseKind = "term-in-context";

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
