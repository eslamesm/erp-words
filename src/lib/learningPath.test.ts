import { describe, expect, it } from "vitest";
import type { ModuleMeta, Word } from "@/types";
import {
  buildPath,
  currentStage,
  flatten,
  isPassed,
  levelProgress,
  stageStates,
} from "./learningPath";

function word(id: string, level: Word["level"], module: Word["module"]): Word {
  return {
    id,
    english: id,
    arabic: id,
    module,
    level,
    examples: [],
    examplesAr: [],
    synonyms: [],
    tags: [],
  } as unknown as Word;
}

const MODULES = [
  { id: "finance", labelAr: "المالية", labelEn: "Finance", icon: "💹", color: "", kind: "erp", descAr: "", descEn: "" },
  { id: "sales", labelAr: "المبيعات", labelEn: "Sales", icon: "🛒", color: "", kind: "erp", descAr: "", descEn: "" },
] as unknown as ModuleMeta[];

const WORDS = [
  ...Array.from({ length: 10 }, (_, i) => word(`f${i}`, "A1", "finance")),
  ...Array.from({ length: 3 }, (_, i) => word(`s${i}`, "A1", "sales")),
  ...Array.from({ length: 4 }, (_, i) => word(`b${i}`, "B1", "sales")),
];

describe("buildPath", () => {
  it("groups by level then module, in module order", () => {
    const path = buildPath(WORDS, MODULES, 4);
    expect(path.map((p) => p.level)).toEqual(["A1", "A2", "B1", "B2", "C1"]);
    expect(path[0].units.map((u) => u.moduleId)).toEqual(["finance", "sales"]);
    expect(path[2].units.map((u) => u.moduleId)).toEqual(["sales"]);
  });

  it("splits a unit into stages of the given size", () => {
    const path = buildPath(WORDS, MODULES, 4);
    const finance = path[0].units[0];
    expect(finance.stages).toHaveLength(3);
    expect(finance.stages[0].wordIds).toHaveLength(4);
    expect(finance.stages[2].wordIds).toEqual(["f8", "f9"]);
  });

  it("counts words and stages per level", () => {
    const path = buildPath(WORDS, MODULES, 4);
    expect(path[0].wordCount).toBe(13);
    expect(path[0].stageCount).toBe(4);
    expect(path[2].wordCount).toBe(4);
  });

  it("numbers stages along the whole path", () => {
    const path = buildPath(WORDS, MODULES, 4);
    expect(flatten(path).map((s) => s.indexInPath)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("stageStates", () => {
  it("opens only the first stage at the start", () => {
    const path = buildPath(WORDS, MODULES, 4);
    const states = stageStates(path, {});
    const stages = flatten(path);
    expect(states[stages[0].id]).toBe("open");
    expect(states[stages[1].id]).toBe("locked");
  });

  it("unlocks the next stage after a pass", () => {
    const path = buildPath(WORDS, MODULES, 4);
    const stages = flatten(path);
    const states = stageStates(path, {
      [stages[0].id]: { score: 90, passed: true, at: 1 },
    });
    expect(states[stages[0].id]).toBe("passed");
    expect(states[stages[1].id]).toBe("open");
    expect(states[stages[2].id]).toBe("locked");
  });

  it("keeps the stage open after a fail", () => {
    const path = buildPath(WORDS, MODULES, 4);
    const stages = flatten(path);
    const states = stageStates(path, {
      [stages[0].id]: { score: 40, passed: false, at: 1 },
    });
    expect(states[stages[0].id]).toBe("open");
    expect(states[stages[1].id]).toBe("locked");
  });
});

describe("currentStage and levelProgress", () => {
  it("points at the first open stage", () => {
    const path = buildPath(WORDS, MODULES, 4);
    const stages = flatten(path);
    const states = stageStates(path, {
      [stages[0].id]: { score: 100, passed: true, at: 1 },
      [stages[1].id]: { score: 100, passed: true, at: 2 },
    });
    expect(currentStage(path, states)?.id).toBe(stages[2].id);
  });

  it("reports percent per level and unlocks levels that have an open stage", () => {
    const path = buildPath(WORDS, MODULES, 4);
    const stages = flatten(path);
    const states = stageStates(path, {
      [stages[0].id]: { score: 100, passed: true, at: 1 },
    });
    const prog = levelProgress(path, states);
    expect(prog.A1.passed).toBe(1);
    expect(prog.A1.total).toBe(4);
    expect(prog.A1.pct).toBe(25);
    expect(prog.A1.unlocked).toBe(true);
    expect(prog.B1.unlocked).toBe(false);
  });

  it("marks a level done when every stage passed", () => {
    const path = buildPath(WORDS, MODULES, 4);
    const stages = flatten(path).filter((s) => s.indexInPath < 4);
    const done = Object.fromEntries(stages.map((s) => [s.id, { score: 90, passed: true, at: 1 }]));
    const prog = levelProgress(path, stageStates(path, done));
    expect(prog.A1.done).toBe(true);
    expect(prog.B1.unlocked).toBe(true);
  });
});

describe("isPassed", () => {
  it("needs 80 percent", () => {
    expect(isPassed(79)).toBe(false);
    expect(isPassed(80)).toBe(true);
  });
});
