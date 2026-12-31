// قوة الكلمة (ضعيف/متوسط/قوي) وقايمة الأخطاء، مشتقة من سجل التكرار المتباعد الموجود.
// الهدف: نفس اللي بيعمله Busuu في تبويب المراجعة، من غير أي بيانات جديدة.

import type { Level, WordProgress } from "@/types";

export type Strength = "new" | "weak" | "medium" | "strong";

export const STRENGTHS: Strength[] = ["weak", "medium", "strong", "new"];

export function strengthOf(p?: WordProgress): Strength {
  if (!p || p.reps === 0) return "new";
  const wrong = p.wrongCount ?? 0;
  const correct = p.correctCount ?? 0;
  const lapses = p.lapses ?? 0;

  // ضعيف: بيتفلت منه، أو غلط أكتر ما صح، أو سهولة نازلة.
  if (lapses >= 2 || wrong > correct || (p.ease ?? 2.5) < 1.9) return "weak";

  // قوي: اتكرر 3 مرات على الأقل وفاصل المراجعة أسبوع أو أكتر وبيغلط قليل.
  if (p.reps >= 3 && (p.interval ?? 0) >= 7 && lapses <= 1) return "strong";
  if (p.reps >= 4 && (p.interval ?? 0) >= 4 && lapses === 0) return "strong";

  return "medium";
}

export function isMistake(p?: WordProgress): boolean {
  if (!p) return false;
  return (p.wrongCount ?? 0) > 0;
}

export interface StrengthSummary {
  weak: number;
  medium: number;
  strong: number;
  new: number;
  mistakes: number;
}

export function summarise(
  progress: Record<string, WordProgress>,
  totalWords: number
): StrengthSummary {
  const out: StrengthSummary = { weak: 0, medium: 0, strong: 0, new: 0, mistakes: 0 };
  for (const p of Object.values(progress)) {
    const s = strengthOf(p);
    if (s !== "new") out[s] += 1;
    if (isMistake(p)) out.mistakes += 1;
  }
  const seen = Object.values(progress).filter((p) => (p.reps ?? 0) > 0).length;
  out.new = Math.max(0, totalWords - seen);
  return out;
}

function byWeakness(a: WordProgress, b: WordProgress): number {
  const la = a.lapses ?? 0;
  const lb = b.lapses ?? 0;
  if (lb !== la) return lb - la;
  const wa = a.wrongCount ?? 0;
  const wb = b.wrongCount ?? 0;
  if (wb !== wa) return wb - wa;
  return (a.lastReviewed ?? 0) - (b.lastReviewed ?? 0);
}

// الكلمات اللي غلط فيها، الأشد أولًا — جلسة «إصلاح الأخطاء».
export function pickMistakes(
  progress: Record<string, WordProgress>,
  limit = 10
): string[] {
  return Object.values(progress)
    .filter(isMistake)
    .sort(byWeakness)
    .slice(0, limit)
    .map((p) => p.wordId);
}

// كلمات بقوة معينة، الأضعف أولًا.
export function pickByStrength(
  progress: Record<string, WordProgress>,
  strength: Strength,
  limit = 10
): string[] {
  return Object.values(progress)
    .filter((p) => strengthOf(p) === strength)
    .sort(byWeakness)
    .slice(0, limit)
    .map((p) => p.wordId);
}

const LEVEL_ORDER: Level[] = ["A1", "A2", "B1", "B2", "C1"];

export function levelRank(level: Level): number {
  const i = LEVEL_ORDER.indexOf(level);
  return i < 0 ? 0 : i;
}

// كلمات لسه ما اتعلمتش خالص، من مستوى المستخدم الأول وبعدين اللي فوقه بالترتيب.
// الفلتر بالمستوى مقصود: المبتدئ مايبدأش بكلمات B2. ولو خلص كل حاجة اتراجعت
// بيكمّل بأقدم الكلمات مراجعةً عشان الجلسة ما تبقاش فاضية أبدًا.
export function pickNewWords(
  words: { id: string; level: Level }[],
  progress: Record<string, WordProgress>,
  level: Level,
  limit = 10
): string[] {
  const rank = levelRank(level);
  const distance = (w: { level: Level }) => {
    const r = levelRank(w.level);
    // نفس المستوى الأول، ثم الأصعب تدريجيًا، وأقل مستوى في الآخر.
    return r >= rank ? r - rank : 100 + (rank - r);
  };

  const fresh = words
    .filter((w) => (progress[w.id]?.reps ?? 0) === 0)
    .sort((a, b) => distance(a) - distance(b) || a.id.localeCompare(b.id))
    .map((w) => w.id)
    .slice(0, limit);

  if (fresh.length >= limit) return fresh;

  const oldest = Object.values(progress)
    .filter((p) => (p.reps ?? 0) > 0)
    .sort((a, b) => (a.lastReviewed ?? 0) - (b.lastReviewed ?? 0))
    .map((p) => p.wordId)
    .filter((id) => !fresh.includes(id));

  return [...fresh, ...oldest].slice(0, limit);
}
