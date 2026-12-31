import { describe, expect, it } from "vitest";
import { blankOut, buildExercises, correctTerm, editDistance, summariseWriting } from "./writingPractice";

describe("تدريب الكتابة", () => {
  it("بيفرغ المصطلح من الجملة", () => {
    expect(blankOut("Post the journal entry.", "journal entry")).toBe("Post the ______.");
    expect(blankOut("Invoice is ready.", "invoice")).toBe("______ is ready.");
    expect(blankOut("No match here.", "invoice")).toBeNull();
  });

  it("بيبني تمارين من كلمات المنهج فيها جملة وفراغ وإجابة", () => {
    const ex = buildExercises({ count: 5 });
    expect(ex.length).toBe(5);
    for (const e of ex) {
      expect(e.sentence).toContain("______");
      expect(e.answer.length).toBeGreaterThan(2);
      expect(e.fullSentence.toLowerCase()).toContain(e.answer.toLowerCase());
      expect(e.promptAr.length).toBeGreaterThan(0);
    }
    expect(new Set(ex.map((e) => e.wordId)).size).toBe(5);
  });

  it("مسافة التعديل بتشتغل", () => {
    expect(editDistance("invoice", "invoice")).toBe(0);
    expect(editDistance("invoce", "invoice")).toBe(1);
    expect(editDistance("xyz", "invoice")).toBeGreaterThan(3);
  });

  it("بيسامح في الحروف الكبيرة والمسافات الزيادة", () => {
    expect(correctTerm("  INVOICE ", "Invoice").verdict).toBe("correct");
    expect(correctTerm("general   ledger", "General Ledger").verdict).toBe("correct");
  });

  it("بيسامح في غلطة حرف أو اتنين ويعتبرها قريبة", () => {
    const r = correctTerm("invoce", "Invoice");
    expect(r.verdict).toBe("close");
    expect(r.reason).toContain("قريب");
  });

  it("بيعتبر الإجابة الفاضية غلط مع سبب", () => {
    const r = correctTerm("", "Invoice");
    expect(r.verdict).toBe("wrong");
    expect(r.reason).toContain("مكتبتش");
  });

  it("كلمة مختلفة تمامًا تبقى غلط", () => {
    expect(correctTerm("payment", "Invoice").verdict).toBe("wrong");
  });

  it("ملخص الجلسة بيجمع ويكشف اللي محتاج مراجعة", () => {
    const s = summariseWriting([
      { verdict: "correct", wordId: "a" },
      { verdict: "close", wordId: "b" },
      { verdict: "wrong", wordId: "c" },
    ]);
    expect(s).toMatchObject({ correct: 1, close: 1, wrong: 1, total: 3 });
    expect(s.needsReview).toEqual(["b", "c"]);
  });
});
