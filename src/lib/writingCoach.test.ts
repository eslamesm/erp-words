import { describe, expect, it } from "vitest";
import { coachReply, coachSystemPrompt, type CoachContext } from "./writingCoach";

function lines(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean);
}

describe("مدرّب التصحيح", () => {
  it("بيرد على غلطة المصطلح بالذات: اللي كتبه + الصح + قاعدة + مثال + سؤال", () => {
    const ctx: CoachContext = {
      kind: "term",
      given: "invoce",
      answer: "Invoice",
      meaningAr: "فاتورة",
      exampleEn: "Send the invoice to the customer.",
    };
    const r = coachReply(ctx);
    expect(r).toContain("invoce");
    expect(r).toContain("Invoice");
    expect(r).toMatch(/القاعدة:/);
    expect(r).toMatch(/مثال:/);
    expect(lines(r).at(-1)).toMatch(/\؟$/);
  });

  it("مش بطاقة كلمة: مفيش تعريفات ولا نوع ولا مستوى ولا وحدة", () => {
    const r = coachReply({ kind: "term", given: "Post", answer: "Posted", meaningAr: "ترحيل" });
    expect(r).not.toMatch(/النوع:|المستوى:|الوحدة:|التعريف:/);
    expect(lines(r).length).toBeLessThanOrEqual(5);
  });

  it("الترجمة: بيقول الكلمة الناقصة بالاسم", () => {
    const r = coachReply({
      kind: "translate",
      given: "Post the journal entry to the ledger.",
      answer: "Post the journal entry to the general ledger.",
      promptAr: "رحّل قيد اليومية إلى دفتر الأستاذ العام.",
      missing: ["general"],
      extra: [],
    });
    expect(r).toContain("general");
    expect(r).toMatch(/ناقص/);
    expect(lines(r).at(-1)).toMatch(/\؟$/);
  });

  it("الترجمة: الترتيب المختلف ليه رد مختلف", () => {
    const r = coachReply({
      kind: "translate",
      given: "the journal entry post to the ledger",
      answer: "Post the journal entry to the ledger.",
      missing: [],
      extra: [],
    });
    expect(r).toContain("الترتيب");
  });

  it("الكتابة الحرة: بياخد أول ملاحظة ويشرح قاعدتها", () => {
    const r = coachReply({
      kind: "free",
      given: "today i posted the invoice to the system",
      answer: "",
      issues: [
        { type: "capital-i", message: "اكتب I بحرف كبير دايمًا، مش i." },
        { type: "punctuation", message: "ناقص نقطة أو علامة استفهام في آخر الكتابة." },
      ],
    });
    expect(r).toContain("I");
    expect(r).toMatch(/القاعدة:/);
    expect(r).not.toContain("ناقص نقطة");
  });

  it("الردود مش قالب واحد: حالات مختلفة = ردود مختلفة", () => {
    const a = coachReply({ kind: "term", given: "invoce", answer: "Invoice" });
    const b = coachReply({ kind: "translate", given: "Post the entry", answer: "Post the journal entry.", missing: ["journal"] });
    const c = coachReply({ kind: "free", given: "short text", answer: "", issues: [{ type: "short", message: "الكتابة قصيرة." }] });
    expect(new Set([a, b, c]).size).toBe(3);
  });

  it("نفس الغلطة بتدي نفس الرد (مش عشوائي كل مرة)", () => {
    const ctx: CoachContext = { kind: "translate", given: "x", answer: "y", missing: ["z"] };
    expect(coachReply(ctx)).toBe(coachReply(ctx));
  });

  it("تعليمات المزوّد الذكي بتمنع بطاقة الكلمة وتطلب سؤال في الآخر", () => {
    const p = coachSystemPrompt({ kind: "term", given: "invoce", answer: "Invoice", meaningAr: "فاتورة" });
    expect(p).toMatch(/Never dump a dictionary card/);
    expect(p).toMatch(/follow-up question/);
    expect(p).toContain("invoce");
    expect(p).toContain("Invoice");
  });
});
