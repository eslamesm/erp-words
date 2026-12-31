import { describe, expect, it } from "vitest";
import { applyGrammarFixes, checkGrammar } from "./grammarCheck";

// الجملة اللي إسلام كتبها في المراجعة (شيت «المحتاج تحسين»، بند تصحيح الكتابة).
const HIS =
  "I am work in support team and i make invoice for customer yesterday. He dont know the system good.";

describe("checkGrammar", () => {
  it("catches the real grammar errors in a beginner sentence", () => {
    const types = checkGrammar(HIS).map((f) => f.type);
    expect(types).toContain("be-base-verb");
    expect(types).toContain("third-person-dont");
    expect(types).toContain("missing-be");
    expect(types).toContain("missing-article");
    expect(types).toContain("past-tense");
  });

  it("reports each error with the wrong fragment, the fix and a rule", () => {
    const fixes = checkGrammar(HIS);
    for (const f of fixes) {
      expect(f.snippet.length).toBeGreaterThan(0);
      expect(f.corrected.length).toBeGreaterThan(0);
      expect(f.snippet).not.toBe(f.corrected);
      expect(f.message).toContain(f.corrected);
      expect(f.rule.length).toBeGreaterThan(10);
      expect(f.example.length).toBeGreaterThan(5);
    }
  });

  it("returns a corrected sentence without those errors", () => {
    const { corrected } = applyGrammarFixes(HIS);
    expect(corrected).not.toMatch(/\bam work\b/i);
    expect(corrected).toMatch(/doesn't know/i);
    expect(corrected).toMatch(/system is good/i);
    expect(corrected).toMatch(/an invoice/i);
    expect(corrected).toMatch(/made an invoice/i);
  });

  it("catches third-person s and plural after a number", () => {
    expect(applyGrammarFixes("He know the system.").corrected).toMatch(/He knows/);
    expect(applyGrammarFixes("I sent two invoice yesterday.").corrected).toMatch(/two invoices/);
  });

  it("leaves correct sentences alone", () => {
    const good = [
      "I work in the support team and I posted the invoice yesterday.",
      "The report is ready.",
      "She checks the report every day.",
      "He doesn't know the system well.",
    ];
    for (const g of good) {
      expect(checkGrammar(g), g).toEqual([]);
    }
  });

  it("does not move the past tense into another sentence", () => {
    const text = "I work in support. I make invoices yesterday.";
    const { corrected } = applyGrammarFixes(text);
    expect(corrected).toMatch(/I work in support/);
    expect(corrected).toMatch(/made invoices/);
  });

  it("keeps the rest of the text untouched", () => {
    const { corrected } = applyGrammarFixes(HIS);
    expect(corrected).toContain("in support team");
    expect(corrected.startsWith("I work")).toBe(true);
  });
});
