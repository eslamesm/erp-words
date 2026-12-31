// إحصائيات تدريب الكتابة: كل محاولة بتتسجل محليًا (localStorage) عشان المستخدم يشوف تقدمه.
import type { Verdict } from "@/lib/writingPractice";

export type WritingKind = "term" | "translate" | "free";

export interface WritingAttempt {
  ts: number;
  kind: WritingKind;
  verdict: Verdict;
  wordId?: string;
  /** عدد الكلمات المكتوبة (للترجمة والكتابة الحرة). */
  words?: number;
}

export interface WritingSummary {
  total: number;
  correct: number;
  close: number;
  wrong: number;
  /** نسبة الصح من إجمالي المحاولات (0-100). */
  accuracy: number;
  /** مجموع الكلمات اللي كتبها بنفسه. */
  words: number;
  /** عدد الأيام اللي كتب فيها. */
  days: number;
  /** أيام متتالية لحد آخر يوم كتب فيه. */
  streak: number;
  byKind: Record<WritingKind, number>;
  /** محاولات آخر ٧ أيام. */
  last7: number;
}

export const EMPTY_WRITING_SUMMARY: WritingSummary = {
  total: 0,
  correct: 0,
  close: 0,
  wrong: 0,
  accuracy: 0,
  words: 0,
  days: 0,
  streak: 0,
  byKind: { term: 0, translate: 0, free: 0 },
  last7: 0,
};

export const WRITING_STATS_KEY = "erp-vocab:writingStats";
const MAX_ATTEMPTS = 500;
const DAY = 24 * 60 * 60 * 1000;

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** ملخص الإحصائيات — دالة نقية عشان تتختبر من غير تخزين. */
export function summariseWriting(attempts: WritingAttempt[], now = Date.now()): WritingSummary {
  const total = attempts.length;
  const correct = attempts.filter((a) => a.verdict === "correct").length;
  const close = attempts.filter((a) => a.verdict === "close").length;
  const wrong = attempts.filter((a) => a.verdict === "wrong").length;

  const byKind: Record<WritingKind, number> = { term: 0, translate: 0, free: 0 };
  let words = 0;
  for (const a of attempts) {
    byKind[a.kind] += 1;
    words += a.words ?? 0;
  }

  const dayKeys = new Set(attempts.map((a) => dayKey(a.ts)));
  const last7 = attempts.filter((a) => now - a.ts <= 7 * DAY).length;

  // الستريك: نعدّ ورا من النهاردة (أو من إمبارح لو ما كتبش النهاردة).
  let streak = 0;
  const cursor = new Date(now);
  if (!dayKeys.has(dayKey(now))) cursor.setTime(now - DAY);
  while (dayKeys.has(dayKey(cursor.getTime()))) {
    streak += 1;
    cursor.setTime(cursor.getTime() - DAY);
  }

  return {
    total,
    correct,
    close,
    wrong,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    words,
    days: dayKeys.size,
    streak,
    byKind,
    last7,
  };
}

export function loadWritingAttempts(): WritingAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WRITING_STATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (a): a is WritingAttempt =>
        !!a && typeof a.ts === "number" && typeof a.kind === "string" && typeof a.verdict === "string"
    );
  } catch {
    return [];
  }
}

/** بيسجل محاولة ويرجّع القائمة المحدثة. */
export function recordWritingAttempt(input: Omit<WritingAttempt, "ts">): WritingAttempt[] {
  const next = [...loadWritingAttempts(), { ...input, ts: Date.now() }].slice(-MAX_ATTEMPTS);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(WRITING_STATS_KEY, JSON.stringify(next));
    } catch {
      // التخزين ممتلئ أو ممنوع — الإحصائيات تفقد بس، مش الجلسة.
    }
  }
  return next;
}

export function clearWritingAttempts(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(WRITING_STATS_KEY);
  } catch {
    // تجاهل
  }
}
