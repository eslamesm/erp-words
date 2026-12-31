"use client";

// تدريب الكتابة: المستخدم بيكتب المصطلح الإنجليزي بنفسه والتصحيح محلي بالكامل.
import { useMemo, useRef, useState } from "react";
import { useProgress } from "@/hooks/useProgress";
import { gamePool } from "@/lib/gamePool";
import { buildExercises, correctTerm, summariseWriting, type Correction } from "@/lib/writingPractice";

const SESSION = 5;

export default function WritePage() {
  const { settings, progress, rate } = useProgress();
  const pool = useMemo(
    () => gamePool({ progress, pathDone: settings?.pathDone }),
    [progress, settings?.pathDone]
  );
  const [exercises, setExercises] = useState(() =>
    buildExercises({ progress, pathDone: settings?.pathDone, count: SESSION })
  );
  const [idx, setIdx] = useState(0);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Correction | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [results, setResults] = useState<{ verdict: Correction["verdict"]; wordId: string }[]>([]);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const ex = exercises[idx];
  const summary = summariseWriting(results);

  function restart() {
    setExercises(buildExercises({ progress, pathDone: settings?.pathDone, count: SESSION }));
    setIdx(0);
    setValue("");
    setResult(null);
    setShowHint(false);
    setResults([]);
    setDone(false);
    inputRef.current?.focus();
  }

  function check() {
    if (!ex || result) return;
    const c = correctTerm(value, ex.answer);
    setResult(c);
    setResults((r) => [...r, { verdict: c.verdict, wordId: ex.wordId }]);
    // الكتابة الصحيحة من أول مرة = الكلمة ثبتت؛ الغلط أو القريب = ترجع في المراجعة.
    rate(ex.wordId, c.verdict === "correct" ? "good" : "again");
  }

  function next() {
    if (idx + 1 >= exercises.length) {
      setDone(true);
      return;
    }
    setIdx((i) => i + 1);
    setValue("");
    setResult(null);
    setShowHint(false);
    inputRef.current?.focus();
  }

  if (done) {
    const pct = summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold">✍️ تدريب الكتابة</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">خلصت الجلسة — شوف نتيجتك.</p>
        </div>
        <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="text-5xl">{pct >= 80 ? "🏆" : pct >= 50 ? "🎯" : "💪"}</div>
          <div className="mt-3 text-xl font-bold">{pct}% كتابة صحيحة من أول مرة</div>
          <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            صح {summary.correct} · قريب {summary.close} · غلط {summary.wrong} من {summary.total}
          </div>
          {summary.needsReview.length > 0 && (
            <p className="mt-3 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {summary.needsReview.length} كلمة دخلت مراجعتك عشان تتدرّب عليها تاني.
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={restart}
              className="rounded-2xl bg-emerald-600 px-6 py-3 font-bold text-white hover:bg-emerald-700"
            >
              ✍️ جلسة تانية
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!ex) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold">✍️ تدريب الكتابة</h1>
        <p className="text-slate-600 dark:text-slate-300">
          مفيش تمارين جاهزة دلوقتي — كمّل درس في المسار الأول عشان تتولّد منه تمارين كتابة.
        </p>
      </div>
    );
  }

  const verdictStyle =
    result?.verdict === "correct"
      ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
      : result?.verdict === "close"
        ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        : "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-bold">✍️ تدريب الكتابة</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          اكتب المصطلح الإنجليزي بنفسك — مش اختيار من متعدد. التصحيح محلي على جهازك.
        </p>
      </div>

      {pool.unitLabel && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
          <span className="font-bold text-emerald-800 dark:text-emerald-200">بنتدرّب على كلمات درسك: </span>
          <span className="text-emerald-900 dark:text-emerald-100">
            {pool.unitLabel} · {pool.stageLabel}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
        <span>
          تمرين {idx + 1} من {exercises.length}
        </span>
        <span className="font-bold text-emerald-600 dark:text-emerald-400">
          صح {summary.correct}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all"
          style={{ width: `${(idx / exercises.length) * 100}%` }}
        />
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-bold uppercase text-slate-400">اكتب المصطلح الإنجليزي لـ</p>
        <p className="mt-2 text-2xl font-extrabold">{ex.promptAr}</p>

        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-lg leading-9 text-slate-800 dark:bg-slate-800/60 dark:text-slate-100" dir="ltr">
          {ex.sentence}
        </p>

        <label className="mt-4 block text-sm font-medium" htmlFor="write-answer">
          إجابتك بالإنجليزي
        </label>
        <input
          id="write-answer"
          ref={inputRef}
          dir="ltr"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (result ? next() : check());
          }}
          disabled={!!result}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Type the term…"
          className="mt-1 w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-lg outline-none transition-colors focus:border-emerald-500 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />

        {showHint && !result && ex.hint && (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">💡 {ex.hint}</p>
        )}

        {result && (
          <div className={`mt-4 rounded-2xl border p-4 ${verdictStyle}`}>
            <p className="font-bold">
              {result.verdict === "correct" ? "✅ صح" : result.verdict === "close" ? "🟡 قريب" : "❌ غلط"}
            </p>
            <p className="mt-1 text-sm">{result.reason}</p>
            <p className="mt-2 text-sm">
              <span className="font-semibold">الإجابة الصح: </span>
              <span dir="ltr" className="font-bold">{result.answer}</span>
            </p>
            <p className="mt-1 text-sm">
              <span className="font-semibold">الجملة كاملة: </span>
              <span dir="ltr">{ex.fullSentence}</span>
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          {!result ? (
            <>
              <button
                onClick={check}
                className="rounded-xl bg-emerald-600 px-6 py-3 font-bold text-white hover:bg-emerald-700"
              >
                تحقّق
              </button>
              {ex.hint && (
                <button
                  onClick={() => setShowHint(true)}
                  className="rounded-xl border-2 border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  تلميح
                </button>
              )}
            </>
          ) : (
            <button
              onClick={next}
              className="rounded-xl bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              {idx + 1 >= exercises.length ? "شوف النتيجة ←" : "التمرين اللي بعده ←"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
