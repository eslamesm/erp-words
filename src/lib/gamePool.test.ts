import { describe, expect, it } from "vitest";
import { gamePool } from "./gamePool";

describe("مجموعة كلمات الألعاب", () => {
  it("بترجّع كلمات صالحة للعب وبحد أقصى", () => {
    const { words } = gamePool({ limit: 20 });
    expect(words.length).toBe(20);
    expect(words.every((w) => w.arabic.trim() && w.english.trim())).toBe(true);
    expect(new Set(words.map((w) => w.id)).size).toBe(20);
  });

  it("بتبدأ من درس المستخدم الحالي في المسار", () => {
    const { words, unitLabel } = gamePool({ limit: 10 });
    expect(unitLabel).toBeTruthy();
    const a1Finance = words.filter((w) => w.level === "A1").length;
    expect(a1Finance).toBeGreaterThan(0);
  });

  it("بتحترم حد أقل من عدد كلمات الدرس", () => {
    expect(gamePool({ limit: 3 }).words).toHaveLength(3);
  });

  it("بيفضل في مستوى المستخدم", () => {
    const { words } = gamePool({ limit: 30 });
    const levels = new Set(words.map((w) => w.level));
    expect(levels.has("A1")).toBe(true);
    expect(levels.size).toBeLessThanOrEqual(2);
  });

  it("الكلمات الضعيفة بتيجي قبل العشوائي", () => {
    const weakWord = "invoice";
    const { words } = gamePool({
      limit: 5,
      progress: {
        [weakWord]: { wordId: weakWord, ease: 1, interval: 0, due: 0, reps: 3, lapses: 4, correctCount: 1, wrongCount: 4 },
      },
    });
    const ids = words.map((w) => w.id);
    expect(ids).toContain(weakWord);
    expect(ids.indexOf(weakWord)).toBeLessThan(ids.length - 1);
  });
});
