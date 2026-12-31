import { describe, expect, it } from "vitest";
import type { WordProgress } from "@/types";
import { isMistake, pickByStrength, pickMistakes, pickNewWords, strengthOf, summarise } from "./reviewStrength";
import { newProgress } from "./srs";

function p(over: Partial<WordProgress>): WordProgress {
  return { ...newProgress("w"), ...over };
}

describe("strengthOf", () => {
  it("is new with no record", () => {
    expect(strengthOf(undefined)).toBe("new");
    expect(strengthOf(p({ reps: 0 }))).toBe("new");
  });

  it("is weak after repeated lapses", () => {
    expect(strengthOf(p({ reps: 2, interval: 1, lapses: 2 }))).toBe("weak");
  });

  it("is weak when wrong more than right", () => {
    expect(strengthOf(p({ reps: 2, interval: 4, wrongCount: 3, correctCount: 1 }))).toBe("weak");
  });

  it("is weak when ease drops", () => {
    expect(strengthOf(p({ reps: 2, interval: 4, ease: 1.5 }))).toBe("weak");
  });

  it("is medium in the middle", () => {
    expect(strengthOf(p({ reps: 2, interval: 4, lapses: 0, ease: 2.5 }))).toBe("medium");
  });

  it("is strong after long interval and few lapses", () => {
    expect(strengthOf(p({ reps: 4, interval: 12, lapses: 0, ease: 2.7 }))).toBe("strong");
  });
});

describe("mistakes", () => {
  it("counts a word as a mistake once it was wrong", () => {
    expect(isMistake(p({ wrongCount: 1 }))).toBe(true);
    expect(isMistake(p({ wrongCount: 0 }))).toBe(false);
  });

  it("orders mistakes by lapses then wrong count", () => {
    const progress = {
      a: p({ wordId: "a", wrongCount: 1, lapses: 0 }),
      b: p({ wordId: "b", wrongCount: 1, lapses: 3 }),
      c: p({ wordId: "c", wrongCount: 5, lapses: 1 }),
      d: p({ wordId: "d", wrongCount: 0, lapses: 0 }),
    };
    expect(pickMistakes(progress, 10)).toEqual(["b", "c", "a"]);
  });

  it("picks weak words only", () => {
    const progress = {
      a: p({ wordId: "a", reps: 2, interval: 1, lapses: 2 }),
      b: p({ wordId: "b", reps: 4, interval: 12, lapses: 0 }),
    };
    expect(pickByStrength(progress, "weak")).toEqual(["a"]);
    expect(pickByStrength(progress, "strong")).toEqual(["b"]);
  });
});

describe("summarise", () => {
  it("counts each bucket and fills the rest as new", () => {
    const progress = {
      a: p({ wordId: "a", reps: 2, interval: 1, lapses: 2, wrongCount: 2 }),
      b: p({ wordId: "b", reps: 2, interval: 4, lapses: 0 }),
      c: p({ wordId: "c", reps: 4, interval: 12, lapses: 0 }),
    };
    const s = summarise(progress, 433);
    expect(s.weak).toBe(1);
    expect(s.medium).toBe(1);
    expect(s.strong).toBe(1);
    expect(s.new).toBe(430);
    expect(s.mistakes).toBe(1);
  });
});

describe("pickNewWords", () => {
  const words = [
    { id: "a1-1", level: "A1" as const },
    { id: "a1-2", level: "A1" as const },
    { id: "a1-3", level: "A1" as const },
    { id: "a2-1", level: "A2" as const },
    { id: "a2-2", level: "A2" as const },
    { id: "b1-1", level: "B1" as const },
    { id: "c1-1", level: "C1" as const },
  ];

  it("gives a beginner a real session from their own level", () => {
    const picked = pickNewWords(words, {}, "A1", 10);
    expect(picked).toHaveLength(7);
    expect(picked.slice(0, 3).sort()).toEqual(["a1-1", "a1-2", "a1-3"]);
    // الأصعب بعد كده، والأصعب خالص في الآخر
    expect(picked[3]).toBe("a2-1");
    expect(picked[picked.length - 1]).toBe("c1-1");
  });

  it("respects the limit and never repeats an id", () => {
    const picked = pickNewWords(words, {}, "A1", 3);
    expect(picked).toHaveLength(3);
    expect(new Set(picked).size).toBe(3);
    expect(picked.every((id) => id.startsWith("a1-"))).toBe(true);
  });

  it("fills from the next level up when the learner's level is exhausted", () => {
    const progress = {
      "a1-1": p({ wordId: "a1-1", reps: 1 }),
      "a1-2": p({ wordId: "a1-2", reps: 2 }),
      "a1-3": p({ wordId: "a1-3", reps: 1 }),
    };
    const picked = pickNewWords(words, progress, "A1", 4);
    expect(picked).not.toContain("a1-1");
    expect(picked.sort()).toEqual(["a2-1", "a2-2", "b1-1", "c1-1"]);
  });

  it("never returns a studied word while unstudied ones remain", () => {
    const progress = {
      "b1-1": p({ wordId: "b1-1", reps: 3, interval: 9 }),
      "c1-1": p({ wordId: "c1-1", reps: 1 }),
    };
    const picked = pickNewWords(words, progress, "B1", 4);
    expect(picked).not.toContain("b1-1");
    expect(picked).not.toContain("c1-1");
    expect(picked).toHaveLength(4);
  });

  it("falls back to the oldest reviewed words instead of an empty session", () => {
    const progress: Record<string, WordProgress> = {};
    words.forEach((w, i) => {
      progress[w.id] = p({ wordId: w.id, reps: 1, lastReviewed: 1000 + i });
    });
    const picked = pickNewWords(words, progress, "A1", 3);
    expect(picked).toEqual(["a1-1", "a1-2", "a1-3"]);
  });

  it("starts from the learner's level, not from A1", () => {
    const picked = pickNewWords(words, {}, "B1", 2);
    expect(picked[0]).toBe("b1-1");
    expect(picked[1]).toBe("c1-1");
  });
});
