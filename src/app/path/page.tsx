"use client";

import { useEffect, useMemo, useState } from "react";
import type { Word } from "@/types";
import { MODULES } from "@/data/modules";
import { WORDS } from "@/data/words";
import { Quiz } from "@/components/Quiz";
import { speak } from "@/lib/speech";
import { useProgress } from "@/hooks/useProgress";
import { useT } from "@/hooks/useT";
import {
  CHECKPOINT_PASS,
  buildPath,
  currentStage,
  isPassed,
  levelProgress,
  stageStates,
  type PathStage,
} from "@/lib/learningPath";

const LEVEL_LABEL_KEY: Record<string, string> = {
  A1: "level.A1",
  A2: "level.A2",
  B1: "level.B1",
  B2: "level.B2",
  C1: "level.C1",
};

export default function PathPage() {
  const { t, lang } = useT();
  const { settings, updateSettings, recordQuiz, stats } = useProgress();
  const done = settings.pathDone ?? {};

  const path = useMemo(() => buildPath(WORDS, MODULES), []);
  const states = useMemo(() => stageStates(path, done), [path, done]);
  const progress = useMemo(() => levelProgress(path, states), [path, states]);
  const current = useMemo(() => currentStage(path, states), [path, states]);

  const [stage, setStage] = useState<PathStage | null>(null);
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [phase, setPhase] = useState<"lesson" | "quiz">("lesson");
  const [cardIndex, setCardIndex] = useState(0);

  // الوحدة اللي فيها الدرس الحالي، عشان نعرض «الدرس ٢ من ٣ في وحدة كذا».
  const currentUnit = useMemo(() => {
    if (!stage) return null;
    for (const lvl of path) {
      const u = lvl.units.find((unit) => unit.stages.some((st) => st.id === stage.id));
      if (u) return u;
    }
    return null;
  }, [path, stage]);

  // عنوان الدرس: أول كلمة إنجليزي في المرحلة، عشان المستخدم يعرف الدرس بيعلم إيه.
  const stageLabel = (s: PathStage): string => (lang === "en" ? s.labelEn : s.label);

  const lessonTitle = (s: PathStage): string => {
    const first = WORDS.find((w) => w.id === s.wordIds[0]);
    const extra = s.wordIds.length - 1;
    if (!first) return t("path.stageN", { n: s.indexInUnit });
    return extra > 0 ? `${first.english} +${extra}` : first.english;
  };

  const stageWords: Word[] = useMemo(() => {
    if (!stage) return [];
    return stage.wordIds
      .map((id) => WORDS.find((w) => w.id === id))
      .filter((w): w is Word => Boolean(w));
  }, [stage]);

  // رابط مباشر لمرحلة: /path?stage=<id>
  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = new URLSearchParams(window.location.search).get("stage");
    if (!id) return;
    const target = path.flatMap((l) => l.units).flatMap((u) => u.stages).find((s) => s.id === id);
    if (target && states[target.id] !== "locked") {
      setStage(target);
      setResult(null);
      setPhase("lesson");
      setCardIndex(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function start(s: PathStage) {
    setStage(s);
    setResult(null);
    setPhase("lesson");
    setCardIndex(0);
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

  if (stage && stageWords.length > 0 && phase === "lesson" && !result) {
    const w = stageWords[cardIndex];
    return (
      <div className="flex flex-col gap-4">
        <button
          onClick={() => setStage(null)}
          className="self-start text-sm text-slate-500 hover:underline dark:text-slate-400"
        >
          → {t("path.backToPath")}
        </button>
        <div>
          {currentUnit && (
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {currentUnit.icon} {lang === "en" ? currentUnit.labelEn : currentUnit.labelAr} ·{" "}
              {t("path.lessonOf", { n: stage.indexInUnit, total: currentUnit.stages.length })}
            </p>
          )}
          <h1 className="text-2xl font-bold">{t("path.lessonTitle", { label: stageLabel(stage) })}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t("path.lessonIntro", { n: stageWords.length })}
          </p>
          <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300" dir="ltr">
            {stageWords.map((x) => x.english).join(" · ")}
          </p>
        </div>

        <a
          href="/write"
          className="block rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          ✍️ {t("path.writeCta")}
        </a>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-400">
            {t("path.cardOf", { n: cardIndex + 1, total: stageWords.length })}
          </p>
          <p className="mt-3 text-3xl font-extrabold" dir="ltr">
            {w.english}
          </p>
          {w.pronunciation && (
            <p className="mt-1 text-sm text-slate-400" dir="ltr">
              {w.pronunciation.startsWith("/") ? w.pronunciation : `/${w.pronunciation}/`}
            </p>
          )}
          <p className="mt-3 text-lg text-slate-700 dark:text-slate-200">{w.arabic}</p>
          {w.examples?.[0] && (
            <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300" dir="ltr">
              {w.examples[0]}
            </p>
          )}
          <button
            onClick={() => speak(w.english)}
            className="mt-4 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 px-6 py-2 text-sm font-bold text-white"
          >
            🔊 {t("path.listen")}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => setCardIndex((i) => Math.max(0, i - 1))}
            disabled={cardIndex === 0}
            className="rounded-xl border-2 border-slate-300 px-5 py-3 font-semibold text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
          >
            ← {t("path.previous")}
          </button>
          {cardIndex + 1 < stageWords.length ? (
            <button
              onClick={() => setCardIndex((i) => i + 1)}
              className="flex-1 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900"
            >
              {t("path.nextWord")} ←
            </button>
          ) : (
            <button
              onClick={() => setPhase("quiz")}
              className="flex-1 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700"
            >
              {t("path.startCheckpoint")} ←
            </button>
          )}
        </div>
      </div>
    );
  }

  if (stage && stageWords.length > 0) {
    if (result) {
      const nextStage = currentStage(path, stageStates(path, done));
      return (
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <div className="text-6xl">{result.passed ? "🎉" : "💪"}</div>
          <h1 className="text-2xl font-bold">
            {result.passed ? t("path.passed") : t("path.failed")}
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            {t("path.score", { score: result.score, pass: CHECKPOINT_PASS })}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {!result.passed && (
              <button
                onClick={() => setResult(null)}
                className="rounded-xl border-2 border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                🔁 {t("path.retry")}
              </button>
            )}
            <button
              onClick={() => {
                setStage(null);
                setResult(null);
              }}
              className="rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900"
            >
              {t("path.backToPath")}
            </button>
            {result.passed && nextStage && (
              <button
                onClick={() => start(nextStage)}
                className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700"
              >
                {t("path.nextStage")} ←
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
          → {t("path.backToPath")}
        </button>
        <h1 className="text-2xl font-bold">checkpoint — {stageLabel(stage)}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t("path.checkpointIntro", { n: stageWords.length, pass: CHECKPOINT_PASS })}
        </p>
        <Quiz words={stageWords} questionCount={5} mode="mix" onFinish={finish} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">🧭 {t("path.title")}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">{t("path.subtitle")}</p>
      </div>

      {current && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{t("path.youAreHere")}</p>
            <span className="rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
              {(stats?.streak ?? 0) > 0 ? t("path.streak", { n: stats?.streak ?? 0 }) : t("path.startStreak")}
            </span>
          </div>
          <p className="mt-1 text-lg font-bold text-emerald-900 dark:text-emerald-200">
            {stageLabel(current)} · {t("path.wordCount", { n: current.wordIds.length })}
          </p>
          <button
            onClick={() => start(current)}
            className="mt-3 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700"
          >
            {t("path.startCheckpoint")} ←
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
                    {lvl.level} · {t(LEVEL_LABEL_KEY[lvl.level] ?? "level.A1")}
                  </h2>
                  <p className="mt-1 flex flex-wrap gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">{t("path.wordCount", { n: lvl.wordCount })}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">{t("path.stageCount", { n: lvl.stageCount })}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800">{t("path.unitCount", { n: lvl.units.length })}</span>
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
                  {p.done ? t("path.done") : p.unlocked ? `${p.pct}%` : `🔒 ${t("path.locked")}`}
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${p.pct}%` }} />
              </div>

              <div className="mt-4 flex flex-col gap-3">
                {lvl.units.map((unit) => {
                  const unitStates = unit.stages.map((s) => states[s.id]);
                  const anyOpen = unitStates.some((s) => s !== "locked");
                  // وحدة بمرحلة واحدة بتتعرض كسطر مضغوط بدل كارت كبير.
                  if (unit.stages.length === 1) {
                    const only = unit.stages[0];
                    const st = states[only.id];
                    const rec = done[only.id];
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        disabled={st === "locked"}
                        onClick={() => start(only)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors disabled:cursor-not-allowed ${
                          anyOpen
                            ? "border-slate-200 hover:border-emerald-300 dark:border-slate-700 dark:hover:border-emerald-700"
                            : "border-slate-100 opacity-70 dark:border-slate-800"
                        }`}
                      >
                        <span className="font-semibold">
                          {unit.icon} {lang === "en" ? unit.labelEn : unit.labelAr}
                        </span>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                            st === "passed"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : st === "open"
                                ? "border-emerald-500 bg-white text-emerald-700 dark:bg-slate-900 dark:text-emerald-300"
                                : "border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-500"
                          }`}
                        >
                          <span aria-hidden className="leading-none">
                            {st === "passed" ? "✓" : st === "open" ? "▶" : "🔒"}
                          </span>
                          <span>{lessonTitle(only)}</span>
                          {rec ? (
                            <span className="tabular-nums">{rec.score}%</span>
                          ) : st === "open" ? (
                            <span>{t("path.start")}</span>
                          ) : (
                            <span>{t("path.locked")}</span>
                          )}
                        </span>
                      </button>
                    );
                  }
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
                          {unit.icon} {lang === "en" ? unit.labelEn : unit.labelAr}
                        </p>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {t("path.stagesCount", { done: unitStates.filter((s) => s === "passed").length, total: unit.stages.length })}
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
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed ${cls}`}
                            >
                              <span aria-hidden className="text-[11px] leading-none">
                                {st === "passed" ? "✓" : st === "open" ? "▶" : "🔒"}
                              </span>
                              <span>{lessonTitle(s)}</span>
                              {rec ? (
                                <span className="rounded-full bg-white/70 px-1.5 py-0.5 text-[10px] tabular-nums opacity-80 dark:bg-slate-900/60">
                                  {rec.score}%
                                </span>
                              ) : null}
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
