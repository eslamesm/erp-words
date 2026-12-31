import { describe, expect, it } from "vitest";
import {
  blankOut,
  buildExercises,
  buildFreePrompt,
  buildTranslationExercises,
  correctSentence,
  correctTerm,
  editDistance,
  reviewFreeWriting,
  summariseWriting,
} from "./writingPractice";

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
describe("ترجمة الجمل (دفعة ٢)", () => {
  it("يبني تمارين ترجمة من أمثلة المنهج بعربي وإنجليزي", () => {
    const ex = buildTranslationExercises({ count: 3 });
    expect(ex.length).toBeGreaterThan(0);
    for (const e of ex) {
      expect(e.kind).toBe("translate");
      expect(e.promptAr.length).toBeGreaterThan(3);
      expect(e.answer.split(/\s+/).length).toBeGreaterThanOrEqual(4);
      expect(e.wordId).toBeTruthy();
    }
  });

  it("يقبل الترجمة الصح حتى مع اختلاف الحروف الكبيرة والنقط", () => {
    const r = correctSentence("post the journal entry to the general ledger", "Post the journal entry to the general ledger.");
    expect(r.verdict).toBe("correct");
  });

  it("يقول إن الترتيب مختلف لما الكلمات كلها موجودة", () => {
    const r = correctSentence("the journal entry post to the ledger general", "Post the journal entry to the general ledger.");
    expect(r.verdict).toBe("close");
    expect(r.reason).toContain("الترتيب");
  });

  it("يحدد الكلمات الناقصة", () => {
    const r = correctSentence("Post the journal entry to the ledger.", "Post the journal entry to the general ledger.");
    expect(r.verdict).toBe("close");
    expect(r.missing).toContain("general");
  });

  it("يعد الترجمة البعيدة غلط", () => {
    const r = correctSentence("I like coffee", "Post the journal entry to the general ledger.");
    expect(r.verdict).toBe("wrong");
  });

  it("يعتبر الفراغ غلط مع سبب", () => {
    const r = correctSentence("   ", "Post the journal entry.");
    expect(r.verdict).toBe("wrong");
    expect(r.reason.length).toBeGreaterThan(5);
  });
});

describe("الكتابة الحرة (دفعة ٢)", () => {
  it("يبني تمرين كتابة حرة بكلمات الدرس", () => {
    const p = buildFreePrompt();
    expect(p.kind).toBe("free");
    expect(p.targets.length).toBeGreaterThan(0);
    expect(p.minWords).toBeGreaterThan(0);
  });

  it("يقبل كتابة سليمة تستخدم كلمات الدرس", () => {
    const p = buildFreePrompt();
    const words = p.targets.map((t) => t.english).join(" ");
    const text = `Today I used the ${words} in our new system at work and it went well.`;
    const r = reviewFreeWriting(text, p);
    expect(r.wordsMissing).toEqual([]);
    expect(r.issues.map((i) => i.type)).not.toContain("arabic");
  });

  it("يبلّغ عن الكلمات الناقصة", () => {
    const p = buildFreePrompt();
    const r = reviewFreeWriting("Today I worked on the system and finished early.", p);
    expect(r.wordsMissing.length).toBe(p.targets.length);
    expect(r.ok).toBe(false);
  });

  it("يمسك i صغيرة والحروف العربية والنقطة الناقصة", () => {
    const p = buildFreePrompt();
    const words = p.targets.map((t) => t.english).join(" ");
    const r = reviewFreeWriting(`i wrote ${words} في الشغل`, p);
    const types = r.issues.map((i) => i.type);
    expect(types).toContain("arabic");
    expect(types).toContain("capital-i");
    expect(types).toContain("punctuation");
  });

  it("يمسك الكتابة القصيرة", () => {
    const p = buildFreePrompt();
    const r = reviewFreeWriting("Short.", p);
    expect(r.issues.map((i) => i.type)).toContain("short");
  });

  it("يمسك أخطاء القواعد مش الشكل بس (جملة إسلام)", () => {
    const p = buildFreePrompt();
    const text =
      "I am work in support team and i make invoice for customer yesterday. He dont know the system good.";
    const r = reviewFreeWriting(text, p);
    const types = r.issues.map((i) => i.type);
    expect(types).toContain("be-base-verb");
    expect(types).toContain("third-person-dont");
    expect(types).toContain("missing-be");
    expect(types).toContain("missing-article");
    expect(types).toContain("past-tense");
    expect(r.grammarCount).toBeGreaterThanOrEqual(4);
    expect(r.corrected).toContain("I work");
    expect(r.corrected).toContain("doesn't know");
    expect(r.corrected).toContain("system is good");
    expect(r.ok).toBe(false);
  });

  it("الكتابة السليمة بتفضل سليمة من غير أخطاء قواعد", () => {
    const p = buildFreePrompt();
    const words = p.targets.map((t) => t.english).join(", ");
    const text = `Today I checked the invoice and the report. The system is ready. I wrote ${words}.`;
    const r = reviewFreeWriting(text, p);
    expect(r.grammarCount).toBe(0);
    expect(r.corrected).toBe(text);
  });
});
