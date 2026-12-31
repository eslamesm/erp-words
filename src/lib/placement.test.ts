import { describe, expect, it } from "vitest";
import { LEVEL_WEIGHT, PLACEMENT_LEVELS, levelFromScore } from "./placement";

describe("levelFromScore", () => {
  it("maps the score to a level", () => {
    expect(levelFromScore(0)).toBe("A1");
    expect(levelFromScore(0.2)).toBe("A1");
    expect(levelFromScore(0.3)).toBe("A2");
    expect(levelFromScore(0.45)).toBe("A2");
    expect(levelFromScore(0.5)).toBe("B1");
    expect(levelFromScore(0.7)).toBe("B2");
    expect(levelFromScore(0.85)).toBe("C1");
    expect(levelFromScore(1)).toBe("C1");
  });

  it("covers every level and never returns something else", () => {
    for (let pct = 0; pct <= 1; pct += 0.05) {
      expect(PLACEMENT_LEVELS).toContain(levelFromScore(pct));
    }
  });

  it("weights the levels in order", () => {
    const weights = PLACEMENT_LEVELS.map((l) => LEVEL_WEIGHT[l]);
    expect(weights).toEqual([...weights].sort((a, b) => a - b));
  });
});
