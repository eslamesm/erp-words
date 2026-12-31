import { describe, expect, it } from "vitest";
import type { WordProgress } from "@/types";
import { isMistake, pickByStrength, pickMistakes, strengthOf, summarise } from "./reviewStrength";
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
