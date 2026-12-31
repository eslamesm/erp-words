// حساب المستوى من نتيجة اختبار تحديد المستوى — منطق واحد يستخدمه أول تشغيل وإعادة الاختبار.
import type { Level } from "@/types";

export const PLACEMENT_LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];

export const LEVEL_WEIGHT: Record<Level, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

/** نسبة الإجابات الصح (٠–١) → مستوى. */
export function levelFromScore(pct: number): Level {
  if (pct >= 0.5) {
    const groups: [number, Level][] = [
      [0.85, "C1"],
      [0.7, "B2"],
      [0.5, "B1"],
    ];
    for (const [threshold, level] of groups) if (pct >= threshold) return level;
  }
  if (pct >= 0.3) return "A2";
  return "A1";
}
