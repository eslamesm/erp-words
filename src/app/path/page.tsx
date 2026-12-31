"use client";

import { useMemo, useState } from "react";
import type { Word } from "@/types";
import { MODULES } from "@/data/modules";
import { WORDS } from "@/data/words";
import { Quiz } from "@/components/Quiz";
import { useProgress } from "@/hooks/useProgress";
import {
  CHECKPOINT_PASS,
  buildPath,
  currentStage,
  isPassed,
  levelProgress,
  stageStates,
  type PathStage,
} from "@/lib/learningPath";

const LEVEL_LABEL: Record<string, string> = {
  A1: "مبتدئ تمامًا",
  A2: "مبتدئ",
  B1: "متوسط",
  B2: "متوسط متقدم",
  C1: "متقدم",
};

export default function PathPage() {
  const { settings, updateSettings, recordQuiz } = useProgress();
  const done = settings.pathDone ?? {};

  const path = useMemo(() => buildPath(WORDS, MODULES), []);
  const states = useMemo(() => stageStates(path, done), [path, done]);
  const progress = useMemo(() => levelProgress(path, states), [path, states]);
  const current = useMemo(() => currentStage(path, states), [path, states]);

  const [stage, setStage] = useState<PathStage | null>(null);
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);

  const stageWords: Word[] = useMemo(() => {
    if (!stage) return [];
    return stage.wordIds
      .map((id) => WORDS.find((w) => w.id === id))
      .filter((w): w is Word => Boolean(w));
  }, [stage]);

  function start(s: PathStage) {
    setStage(s);
    setResult(null);
  }

  function finish(r: { correct: number; total: number }) {
    if (!stage) return;
    const score = Math.round((r.correct / Math.max(1, r.total)) * 100);
    const passed = isPassed(score);
    recordQuiz(r.correct, r.total);
    updateSettings({
      ...settings,
      pathDone: { ...done, [stage.id]: { score, passed, at: Date.now() } },
    });
    setResult({ score, passed });
  }

  if (stage && stageWords.length > 0) {
    if (result) {
      const nextStage = currentStage(path, stageStates(path, done));
      return (
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <div className="text-6xl">{result.passed ? "🎉" : "💪"}</div>
          <h1 className="text-2xl font-bold">
            {result.passed ? "عدّيت الـcheckpoint" : "محتاج محاولة كمان"}
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            نتيجتك {result.score}% — المطلوب {CHECKPOINT_PASS}%
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {!result.passed && (
              <button
                onClick={() => setResult(null)}
                className="rounded-xl border-2 border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                🔁 أعد المحاولة
              </button>
            )}
            <button
              onClick={() => {
                setStage(null);
                setResult(null);
              }}
              className="rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900"
            >
              رجوع للمسار
            </button>
            {result.passed && nextStage && (
              <button
                onClick={() => start(nextStage)}
                className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700"
              >
                المرحلة اللي بعدها ←
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <button
          onClick={() => setStage(null)}
          className="self-start text-sm text-slate-500 hover:underline dark:text-slate-400"
        >
          → رجوع للمسار
        </button>
        <h1 className="text-2xl font-bold">checkpoint — {stage.label}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {stageWords.length} كلمة في المرحلة دي، والاختبار ٥ أسئلة. النجاح من {CHECKPOINT_PASS}%.
        </p>
        <Quiz words={stageWords} questionCount={5} mode="mix" onFinish={finish} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">🧭 المسار</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          من A1 لـ C1، مستوى ورا مستوى، ووحدة ورا وحدة، وكل مرحلة بتفتح اللي بعدها لما تعدّي الـcheckpoint.
        </p>
      </div>

      {current && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/40">
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">أنت هنا</p>
          <p className="mt-1 text-lg font-bold text-emerald-900 dark:text-emerald-200">
            {current.label} · {current.wordIds.length} كلمة
          </p>
          <button
            onClick={() => start(current)}
            className="mt-3 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700"
          >
            ابدأ الـcheckpoint ←
          </button>
        </section>
      )}

      <div className="flex flex-col gap-5">
        {path.map((lvl) => {
          const p = progress[lvl.level];
          return (
            <section
              key={lvl.level}
              className={`rounded-2xl border p-5 ${
                p.unlocked
                  ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  : "border-slate-200 bg-slate-50 opacity-70 dark:border-slate-800 dark:bg-slate-900/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    {lvl.level} · {LEVEL_LABEL[lvl.level]}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lvl.wordCount} كلمة · {lvl.stageCount} مرحلة · {lvl.units.length} وحدة
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    p.done
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : p.unlocked
                        ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {p.done ? "خلصت" : p.unlocked ? `${p.pct}%` : "🔒 مقفول"}
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${p.pct}%` }} />
              </div>

              <div className="mt-4 flex flex-col gap-3">
                {lvl.units.map((unit) => {
                  const unitStates = unit.stages.map((s) => states[s.id]);
                  const anyOpen = unitStates.some((s) => s !== "locked");
                  return (
                    <div
                      key={unit.id}
                      className={`rounded-xl border p-3 ${
                        anyOpen
                          ? "border-slate-200 dark:border-slate-700"
                          : "border-slate-100 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">
                          {unit.icon} {unit.labelAr}
                        </p>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {unitStates.filter((s) => s === "passed").length}/{unit.stages.length}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {unit.stages.map((s) => {
                          const st = states[s.id];
                          const rec = done[s.id];
                          const cls =
                            st === "passed"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : st === "open"
                                ? "border-emerald-500 bg-white text-emerald-700 dark:bg-slate-900 dark:text-emerald-300"
                                : "border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-500";
                          return (
                            <button
                              key={s.id}
                              disabled={st === "locked"}
                              onClick={() => start(s)}
                              className={`rounded-full border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed ${cls}`}
                            >
                              {st === "passed" ? "✓ " : st === "open" ? "▶ " : "🔒 "}
                              {s.label}
                              {rec ? ` · ${rec.score}%` : ""}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
