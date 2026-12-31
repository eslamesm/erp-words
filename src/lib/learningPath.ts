// مسار تعلّم متدرّج من A1 إلى C1: مستويات ← وحدات ← مراحل ← checkpoint.
// كل مرحلة 8 كلمات، وفي آخرها اختبار قصير، والمرحلة اللي بعدها مقفولة لحد ما تنجح.

import type { Level, ModuleId, ModuleMeta, Word } from "@/types";

export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];
export const STAGE_SIZE = 8;
export const CHECKPOINT_PASS = 80;

export interface PathStage {
  id: string;
  label: string;
  wordIds: string[];
  indexInUnit: number;
  indexInPath: number;
}

export interface PathUnit {
  id: string;
  moduleId: ModuleId;
  labelAr: string;
  labelEn: string;
  icon: string;
  level: Level;
  stages: PathStage[];
}

export interface PathLevel {
  level: Level;
  units: PathUnit[];
  wordCount: number;
  stageCount: number;
}

export type StageState = "locked" | "open" | "passed";

export interface StageRecord {
  score: number;
  passed: boolean;
  at: number;
}

export type StageRecords = Record<string, StageRecord>;

// يبني المسار: لكل مستوى، وحدات مرتّبة بترتيب الوحدات الرسمي، وداخل كل وحدة مراحل.
export function buildPath(
  words: Word[],
  modules: ModuleMeta[],
  stageSize: number = STAGE_SIZE
): PathLevel[] {
  const order = new Map<string, number>();
  modules.forEach((m, i) => order.set(m.id, i));
  const meta = new Map(modules.map((m) => [m.id, m]));

  const path: PathLevel[] = [];
  let pathIndex = 0;

  for (const level of LEVELS) {
    const levelWords = words.filter((w) => w.level === level);
    const byModule = new Map<string, Word[]>();
    for (const w of levelWords) {
      const list = byModule.get(w.module) ?? [];
      list.push(w);
      byModule.set(w.module, list);
    }

    const moduleIds = Array.from(byModule.keys()).sort(
      (a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999)
    );

    const units: PathUnit[] = [];
    for (const moduleId of moduleIds) {
      const list = byModule.get(moduleId) ?? [];
      const m = meta.get(moduleId as ModuleId);
      const unitId = `${level}-${moduleId}`;
      const stages: PathStage[] = [];
      for (let i = 0; i < list.length; i += stageSize) {
        const chunk = list.slice(i, i + stageSize);
        const indexInUnit = stages.length + 1;
        stages.push({
          id: `${unitId}-s${indexInUnit}`,
          label: `المرحلة ${indexInUnit}`,
          wordIds: chunk.map((w) => w.id),
          indexInUnit,
          indexInPath: pathIndex++,
        });
      }
      if (stages.length === 0) continue;
      units.push({
        id: unitId,
        moduleId: moduleId as ModuleId,
        labelAr: m?.labelAr ?? moduleId,
        labelEn: m?.labelEn ?? moduleId,
        icon: m?.icon ?? "📘",
        level,
        stages,
      });
    }

    path.push({
      level,
      units,
      wordCount: levelWords.length,
      stageCount: units.reduce((acc, u) => acc + u.stages.length, 0),
    });
  }

  return path;
}

// كل المراحل بترتيب المسار (مستوى ← وحدة ← مرحلة).
export function flatten(path: PathLevel[]): PathStage[] {
  const out: PathStage[] = [];
  for (const lvl of path) {
    for (const unit of lvl.units) {
      for (const stage of unit.stages) out.push(stage);
    }
  }
  return out.sort((a, b) => a.indexInPath - b.indexInPath);
}

// حالة كل مرحلة: أول مرحلة مفتوحة، واللي بعدها بيفتح بعد نجاح اللي قبلها.
export function stageStates(path: PathLevel[], done: StageRecords): Record<string, StageState> {
  const stages = flatten(path);
  const states: Record<string, StageState> = {};
  let previousPassed = true;
  for (const stage of stages) {
    const rec = done[stage.id];
    if (rec?.passed) {
      states[stage.id] = "passed";
      previousPassed = true;
      continue;
    }
    states[stage.id] = previousPassed ? "open" : "locked";
    previousPassed = false;
  }
  return states;
}

// المرحلة اللي المفروض يبدأ منها دلوقتي.
export function currentStage(path: PathLevel[], states: Record<string, StageState>): PathStage | null {
  return flatten(path).find((s) => states[s.id] === "open") ?? null;
}

export interface LevelProgress {
  passed: number;
  total: number;
  pct: number;
  unlocked: boolean;
  done: boolean;
}

export function levelProgress(
  path: PathLevel[],
  states: Record<string, StageState>
): Record<Level, LevelProgress> {
  const out = {} as Record<Level, LevelProgress>;
  for (const lvl of path) {
    const stages = lvl.units.flatMap((u) => u.stages);
    const passed = stages.filter((s) => states[s.id] === "passed").length;
    const total = stages.length;
    out[lvl.level] = {
      passed,
      total,
      pct: total === 0 ? 0 : Math.round((passed / total) * 100),
      unlocked: stages.some((s) => states[s.id] !== "locked"),
      done: total > 0 && passed === total,
    };
  }
  return out;
}

export function isPassed(score: number): boolean {
  return score >= CHECKPOINT_PASS;
}
