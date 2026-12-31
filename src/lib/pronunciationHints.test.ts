import { describe, expect, it } from "vitest";
import { diagnoseItem, diagnoseWord } from "./pronunciationHints";
import { scorePronunciation } from "./pronunciation";

describe("diagnoseWord", () => {
  it("returns nothing for a good word", () => {
    expect(diagnoseWord("invoice", "invoice", "good")).toBeNull();
  });

  it("flags a word that was never heard", () => {
    const h = diagnoseWord("ledger", null, "bad");
    expect(h?.code).toBe("missing");
    expect(h?.ar).toContain("ledger");
  });

  it("explains the th sound", () => {
    const h = diagnoseWord("three", "tree", "bad");
    expect(h?.code).toBe("th");
    expect(h?.ar).toContain("th");
  });

  it("explains v versus b", () => {
    const h = diagnoseWord("invoice", "inboice", "close");
    expect(h?.code).toBe("v");
  });

  it("explains p versus b", () => {
    const h = diagnoseWord("payslip", "bayslib", "close");
    expect(h?.code).toBe("p");
  });

  it("explains silent letters", () => {
    const h = diagnoseWord("know", "now", "close");
    expect(h?.code).toBe("silent");
    expect(h?.ar).toContain("صامتة");
  });

  it("flags a dropped ending", () => {
    const h = diagnoseWord("ledger", "ledg", "bad");
    expect(h?.code).toBe("ending");
  });

  it("flags a truncated word", () => {
    const h = diagnoseWord("depreciation", "depresh", "bad");
    expect(["ending", "short"]).toContain(h?.code);
  });

  it("tells the learner a near miss is close", () => {
    const h = diagnoseWord("cat", "kat", "close");
    expect(h?.code).toBe("close");
  });

  it("always gives Arabic and English text", () => {
    for (const [exp, heard] of [
      ["invoice", null],
      ["three", "tree"],
      ["ledger", "lejer"],
    ] as [string, string | null][]) {
      const h = diagnoseWord(exp, heard, "bad");
      expect(h?.ar.length).toBeGreaterThan(5);
      expect(h?.en.length).toBeGreaterThan(5);
    }
  });
});

describe("diagnoseItem", () => {
  it("summarises the words to work on", () => {
    const res = scorePronunciation("issue an invoice for the client", "issue an inboice for the client");
    const d = diagnoseItem(res.words);
    expect(d.summary).not.toBeNull();
    expect(d.worst).toContain("invoice");
    expect(d.hints.length).toBeGreaterThan(0);
  });

  it("returns no summary when everything is good", () => {
    const res = scorePronunciation("ledger", "ledger");
    const d = diagnoseItem(res.words);
    expect(d.hints).toHaveLength(0);
    expect(d.summary).toBeNull();
  });
});

describe("hard sound penalty", () => {
  it("keeps a single v/b slip from scoring excellent", () => {
    const res = scorePronunciation("invoice", "inboice");
    expect(res.score).toBeLessThan(80);
    expect(res.passed).toBe(false);
  });

  it("fails a sentence that drops a v, even when the rest is perfect", () => {
    const res = scorePronunciation("Issue an invoice for the client.", "Issue an inboice for the client.");
    expect(res.passed).toBe(false);
    expect(res.hardMismatches).toBe(1);
  });

  it("does not penalise a clean sentence", () => {
    const res = scorePronunciation("Issue an invoice for the client.", "Issue an invoice for the client.");
    expect(res.score).toBe(100);
    expect(res.passed).toBe(true);
    expect(res.hardMismatches).toBe(0);
  });
});
