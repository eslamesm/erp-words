"use client";

// تدريب الكتابة: المستخدم بيكتب الإنجليزي بنفسه والتصحيح محلي بالكامل (بدون أي خدمة خارجية).
// تلات أنواع: المصطلح في سياقه، ترجمة جملة من العربي للإنجليزي، وكتابة حرة موجّهة.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useProgress } from "@/hooks/useProgress";
import { gamePool } from "@/lib/gamePool";
import {
  buildExercises,
  buildFreePrompt,
  buildTranslationExercises,
  correctSentence,
  correctTerm,
  reviewFreeWriting,
  summariseWriting,
  type Correction,
  type FreeWritingReview,
  type SentenceCorrection,
} from "@/lib/writingPractice";
import { seedAssistantQuestion } from "@/lib/assistantSeed";
import { coachSystemPrompt, type CoachContext } from "@/lib/writingCoach";
import { AiError, aiChat, isAiConfigured, readAiConfig } from "@/lib/ai";
import {
  EMPTY_WRITING_SUMMARY,
  loadWritingAttempts,
  recordWritingAttempt,
  summariseWriting as summariseStats,
  type WritingSummary,
} from "@/lib/writingStats";

const SESSION = 5;
const TRANSLATIONS = 4;

type Mode = "term" | "translate" | "free";

const TABS: { id: Mode; label: string; hint: string }[] = [
  { id: "term", label: "المصطلح في سياقه", hint: "اكتب المصطلح اللي ناقص في الجملة" },
  { id: "translate", label: "ترجمة جملة", hint: "اقرا العربي واكتبه إنجليزي" },
  { id: "free", label: "كتابة حرة", hint: "اكتب إنت بكلمات درسك" },
];

function verdictClasses(v: Correction["verdict"] | SentenceCorrection["verdict"]) {
  return v === "correct"
    ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
    : v === "close"
      ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
      : "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200";
}

function verdictLabel(v: Correction["verdict"] | SentenceCorrection["verdict"]) {
  return v === "correct" ? "✅ صح" : v === "close" ? "🟡 قريب" : "❌ غلط";
}

export default function WritePage() {
  const router = useRouter();
  const { settings, progress, rate } = useProgress();
  const pathDone = settings?.pathDone;
  const pool = useMemo(() => gamePool({ progress, pathDone }), [progress, pathDone]);

  const [mode, setMode] = useState<Mode>("term");
  const [stats, setStats] = useState<WritingSummary>(EMPTY_WRITING_SUMMARY);

  // الإحصائيات بتتقري بعد الترطيب عشان الصفحة تتفدّى ثابتة (prerender) من غير Date.now.
  useEffect(() => {
    setStats(summariseStats(loadWritingAttempts()));
  }, []);

  // ── المصطلح في سياقه ──
  const [exercises, setExercises] = useState(() => buildExercises({ progress, pathDone, count: SESSION }));
  const [idx, setIdx] = useState(0);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Correction | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [results, setResults] = useState<{ verdict: Correction["verdict"]; wordId: string }[]>([]);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── ترجمة الجمل ──
  const [translations, setTranslations] = useState(() =>
    buildTranslationExercises({ progress, pathDone, count: TRANSLATIONS })
  );
  const [tIdx, setTIdx] = useState(0);
  const [tValue, setTValue] = useState("");
  const [tResult, setTResult] = useState<SentenceCorrection | null>(null);
  const [tDone, setTDone] = useState(false);
  const [tCorrect, setTCorrect] = useState(0);

  // ── الكتابة الحرة ──
  const [freePrompt, setFreePrompt] = useState(() => buildFreePrompt({ progress, pathDone }));
  const [freeText, setFreeText] = useState("");
  const [freeReview, setFreeReview] = useState<FreeWritingReview | null>(null);
  // التصحيح الذكي: بيشتغل تلقائيًا لو فيه مفتاح، والمحلي شغال في كل الأحوال.
  const [aiReady, setAiReady] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setAiReady(isAiConfigured());
  }, []);

  const ex = exercises[idx];
  const summary = summariseWriting(results);
  const tEx = translations[tIdx];

  function restart() {
    setExercises(buildExercises({ progress, pathDone, count: SESSION }));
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
    setStats(summariseStats(recordWritingAttempt({ kind: "term", verdict: c.verdict, wordId: ex.wordId })));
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

  function checkTranslation() {
    if (!tEx || tResult) return;
    const c = correctSentence(tValue, tEx.answer, tEx.accepted);
    setTResult(c);
    if (c.verdict === "correct") setTCorrect((n) => n + 1);
    rate(tEx.wordId, c.verdict === "correct" ? "good" : "again");
    setStats(
      summariseStats(
        recordWritingAttempt({
          kind: "translate",
          verdict: c.verdict,
          wordId: tEx.wordId,
          words: tValue.split(/\s+/).filter(Boolean).length,
        })
      )
    );
  }

  function nextTranslation() {
    if (tIdx + 1 >= translations.length) {
      setTDone(true);
      return;
    }
    setTIdx((i) => i + 1);
    setTValue("");
    setTResult(null);
  }

  function restartTranslations() {
    setTranslations(buildTranslationExercises({ progress, pathDone, count: TRANSLATIONS }));
    setTIdx(0);
    setTValue("");
    setTResult(null);
    setTDone(false);
    setTCorrect(0);
  }

  /** التصحيح الذكي بنفس شكل رد المدرّب: الغلط، القاعدة، مثال، سؤال واحد. */
  async function runAiCorrection(review: FreeWritingReview) {
    const cfg = readAiConfig();
    if (!isAiConfigured(cfg)) return;
    setAiBusy(true);
    setAiError(null);
    setAiReply(null);
    try {
      const ctx: CoachContext = {
        kind: "free",
        given: freeText,
        answer: review.corrected,
        promptAr: freePrompt.topicAr,
        issues: review.issues,
        missing: freePrompt.targets
          .filter((t) => review.wordsMissing.includes(t.wordId))
          .map((t) => t.english),
      };
      const reply = await aiChat(
        [
          { role: "system", content: coachSystemPrompt(ctx) },
          { role: "user", content: freeText },
        ],
        cfg
      );
      setAiReply(reply.trim());
    } catch (e) {
      const code = e instanceof AiError ? e.code : "unknown";
      setAiError(
        code === "not_configured"
          ? "مفيش مفتاح للمساعد — التصحيح المحلي فوق شغال."
          : "المساعد الذكي مش متاح دلوقتي (شبكة أو مفتاح). التصحيح المحلي فوق شغال — جرّب تاني."
      );
    } finally {
      setAiBusy(false);
    }
  }

  function checkFree() {
    const r = reviewFreeWriting(freeText, freePrompt);
    setFreeReview(r);
    setAiReply(null);
    setAiError(null);
    for (const id of r.wordsUsed) rate(id, "good");
    for (const id of r.wordsMissing) rate(id, "again");
    setStats(
      summariseStats(
        recordWritingAttempt({
          kind: "free",
          verdict: r.ok ? "correct" : "close",
          words: r.wordCount,
        })
      )
    );
    // مفتاح موجود = تصحيح حقيقي من المساعد كمان، مش القواعد المحلية بس.
    if (isAiConfigured()) void runAiCorrection(r);
  }

  /** بيسلّم السؤال وسياق الغلطة للمساعد الذكي ويفتح صفحته. */
  function askAssistant(question: string, ctx: CoachContext) {
    seedAssistantQuestion(question, ctx);
    router.push("/assistant");
  }

  function restartFree() {
    setFreePrompt(buildFreePrompt({ progress, pathDone }));
    setFreeText("");
    setFreeReview(null);
    setAiReply(null);
    setAiError(null);
  }

  const tabs = (
    <div className="flex flex-wrap gap-2">
      {TABS.map((t) => (
        <button
          key={t.id}
          onClick={() => setMode(t.id)}
          title={t.hint}
          className={`rounded-2xl border-2 px-4 py-2 text-sm font-bold transition-colors ${
            mode === t.id
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  const header = (
    <div>
      <h1 className="text-3xl font-bold">✍️ تدريب الكتابة</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        اكتب الإنجليزي بنفسك — مش اختيار من متعدد. التصحيح محلي على جهازك.
      </p>
    </div>
  );

  const unitBanner = pool.unitLabel ? (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
      <span className="font-bold text-emerald-800 dark:text-emerald-200">بنتدرّب على كلمات درسك: </span>
      <span className="text-emerald-900 dark:text-emerald-100">
        {pool.unitLabel} · {pool.stageLabel}
      </span>
    </div>
  ) : null;

  const statsStrip =
    stats.total > 0 ? (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="font-bold text-slate-700 dark:text-slate-200">📊 كتابتك</span>
        <span className="text-slate-600 dark:text-slate-300">{stats.total} تمرين</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{stats.accuracy}% صح</span>
        {stats.words > 0 && <span className="text-slate-600 dark:text-slate-300">{stats.words} كلمة كتبتها</span>}
        {stats.streak > 1 && (
          <span className="font-semibold text-amber-600 dark:text-amber-400">🔥 {stats.streak} أيام ورا بعض</span>
        )}
      </div>
    ) : null;

  // ───────────────────────── ترجمة الجمل ─────────────────────────
  if (mode === "translate") {
    return (
      <div className="flex flex-col gap-5">
        {header}
        {tabs}
        {unitBanner}
        {statsStrip}
        {tDone ? (
          <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="text-5xl">{tCorrect >= translations.length ? "🏆" : "💪"}</div>
            <div className="mt-3 text-xl font-bold">
              ترجمت {tCorrect} من {translations.length} جمل صح
            </div>
            <button
              onClick={restartTranslations}
              className="mt-6 rounded-2xl bg-emerald-600 px-6 py-3 font-bold text-white hover:bg-emerald-700"
            >
              🔁 جمل تانية
            </button>
          </section>
        ) : tEx ? (
          <>
            <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
              <span>
                جملة {tIdx + 1} من {translations.length}
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">صح {tCorrect}</span>
            </div>
            <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-bold uppercase text-slate-400">اكتب الجملة دي بالإنجليزي</p>
              <p className="mt-2 text-xl font-bold leading-9">{tEx.promptAr}</p>
              <textarea
                dir="ltr"
                rows={3}
                value={tValue}
                onChange={(e) => setTValue(e.target.value)}
                disabled={!!tResult}
                spellCheck={false}
                placeholder="Write the sentence in English…"
                className="mt-4 w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-lg outline-none transition-colors focus:border-emerald-500 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {tResult && (
                <div className={`mt-4 rounded-2xl border p-4 ${verdictClasses(tResult.verdict)}`}>
                  <p className="font-bold">{verdictLabel(tResult.verdict)}</p>
                  <p className="mt-1 text-sm">{tResult.reason}</p>
                  {tResult.missing.length > 0 && (
                    <p className="mt-2 text-sm">
                      <span className="font-semibold">ناقص: </span>
                      <span dir="ltr">{tResult.missing.join(", ")}</span>
                    </p>
                  )}
                  {tResult.extra.length > 0 && (
                    <p className="mt-1 text-sm">
                      <span className="font-semibold">زايد: </span>
                      <span dir="ltr">{tResult.extra.join(", ")}</span>
                    </p>
                  )}
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">الجملة الصح: </span>
                    <span dir="ltr" className="font-bold">
                      {tResult.answer}
                    </span>
                  </p>
                  {tResult.verdict !== "correct" && (
                    <button
                      onClick={() =>
                        askAssistant("إيه الغلط في ترجمتي؟", {
                          kind: "translate",
                          given: tResult.given,
                          answer: tResult.answer,
                          promptAr: tEx.promptAr,
                          missing: tResult.missing,
                          extra: tResult.extra,
                        })
                      }
                      className="mt-3 rounded-xl border-2 border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    >
                      🤖 اشرحلي الغلط
                    </button>
                  )}
                </div>
              )}
              <div className="mt-5">
                {!tResult ? (
                  <button
                    onClick={checkTranslation}
                    className="rounded-xl bg-emerald-600 px-6 py-3 font-bold text-white hover:bg-emerald-700"
                  >
                    تحقّق
                  </button>
                ) : (
                  <button
                    onClick={nextTranslation}
                    className="rounded-xl bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                  >
                    {tIdx + 1 >= translations.length ? "شوف النتيجة ←" : "الجملة اللي بعدها ←"}
                  </button>
                )}
              </div>
            </section>
          </>
        ) : (
          <p className="text-slate-600 dark:text-slate-300">
            مفيش جمل جاهزة دلوقتي — كمّل درس في المسار عشان تتولّد جمل من كلماتك.
          </p>
        )}
      </div>
    );
  }

  // ───────────────────────── الكتابة الحرة ─────────────────────────
  if (mode === "free") {
    return (
      <div className="flex flex-col gap-5">
        {header}
        {tabs}
        {unitBanner}
        {statsStrip}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase text-slate-400">{freePrompt.topicAr}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {freePrompt.targets.map((t) => {
              const used = freeReview?.wordsUsed.includes(t.wordId);
              return (
                <span
                  key={t.wordId}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    used
                      ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200"
                      : "border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  <span dir="ltr" className="font-bold">
                    {t.english}
                  </span>
                  <span className="mx-1 text-slate-400">·</span>
                  {t.arabic}
                </span>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            الحد الأدنى {freePrompt.minWords} كلمة. اكتب جمل كاملة، وابدأ كل جملة بحرف كبير.
          </p>
          <textarea
            dir="ltr"
            rows={6}
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            spellCheck={false}
            placeholder="Write a few sentences about your work…"
            className="mt-3 w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-lg leading-8 outline-none transition-colors focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          {freeReview && (() => {
            const grammar = freeReview.grammarFixes;
            const verdict = freeReview.ok ? "correct" : grammar.length >= 2 ? "wrong" : "close";
            const label = freeReview.ok
              ? "✅ كتابة سليمة"
              : grammar.length >= 2
                ? `🔴 فيها ${grammar.length} أخطاء قواعد`
                : grammar.length === 1
                  ? "🟡 فيها خطأ قاعدة واحد"
                  : "🟡 محتاجة تعديل بسيط";
            const surface = freeReview.issues.filter((i) => !grammar.some((f) => f.type === i.type));
            return (
            <div className="mt-4 flex flex-col gap-2">
              <div className={`rounded-2xl border p-4 ${verdictClasses(verdict)}`}>
                <p className="font-bold">{label}</p>
                <p className="mt-1 text-sm">
                  {freeReview.wordCount} كلمة · {freeReview.sentenceCount} جملة · استخدمت{" "}
                  {freeReview.wordsUsed.length} من {freePrompt.targets.length} كلمة من درسك
                </p>
                {freeReview.wordsMissing.length > 0 && (
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">كلمات لسه ما استخدمتهاش: </span>
                    {freePrompt.targets
                      .filter((t) => freeReview.wordsMissing.includes(t.wordId))
                      .map((t) => t.english)
                      .join(", ")}
                  </p>
                )}
                {grammar.length > 0 && (
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">الصح: </span>
                    <span dir="ltr" className="font-bold">{freeReview.corrected}</span>
                  </p>
                )}
              </div>

              {grammar.length > 0 && (
                <ul className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
                  {grammar.map((f, i) => (
                    <li key={`${f.type}-${i}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span dir="ltr" className="rounded bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 line-through dark:bg-rose-950/40 dark:text-rose-300">
                          {f.snippet}
                        </span>
                        <span aria-hidden>→</span>
                        <span dir="ltr" className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          {f.corrected}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{f.rule}</p>
                    </li>
                  ))}
                </ul>
              )}

              {surface.length > 0 && (
                <ul className="flex flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
                  {surface.map((i) => (
                    <li key={i.type}>• {i.message}</li>
                  ))}
                </ul>
              )}

              {aiReady && (
                <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm dark:border-sky-900 dark:bg-sky-950/40">
                  <p className="font-bold">🤖 تصحيح المساعد الذكي</p>
                  {aiBusy && <p className="mt-1 text-slate-600 dark:text-slate-300">بيصحّح كتابتك…</p>}
                  {aiReply && <p className="mt-1 whitespace-pre-wrap leading-7">{aiReply}</p>}
                  {aiError && <p className="mt-1 text-rose-700 dark:text-rose-300">{aiError}</p>}
                  {!aiBusy && (
                    <button
                      onClick={() => void runAiCorrection(freeReview)}
                      className="mt-2 rounded-xl border border-sky-300 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 dark:border-sky-700 dark:text-sky-200 dark:hover:bg-sky-900"
                    >
                      {aiReply || aiError ? "جرّب تاني" : "صحّح بذكاء"}
                    </button>
                  )}
                </div>
              )}

              <button
                onClick={() =>
                  askAssistant("صحّح كتابتي دي", {
                    kind: "free",
                    given: freeText,
                    answer: "",
                    issues: freeReview.issues,
                    missing: freePrompt.targets
                      .filter((t) => freeReview.wordsMissing.includes(t.wordId))
                      .map((t) => t.english),
                  })
                }
                className="mt-2 self-start rounded-xl border-2 border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              >
                🤖 اشرحلي الغلط
              </button>
            </div>
            );
          })()}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={checkFree}
              className="rounded-xl bg-emerald-600 px-6 py-3 font-bold text-white hover:bg-emerald-700"
            >
              {freeReview ? "تحقّق تاني" : "صحّح كتابتي"}
            </button>
            <button
              onClick={restartFree}
              className="rounded-xl border-2 border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              كلمات تانية
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ───────────────────────── المصطلح في سياقه ─────────────────────────
  if (done) {
    const pct = summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;
    return (
      <div className="flex flex-col gap-6">
        {header}
        {tabs}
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
        {header}
        {tabs}
        <p className="text-slate-600 dark:text-slate-300">
          مفيش تمارين جاهزة دلوقتي — كمّل درس في المسار الأول عشان تتولّد منه تمارين كتابة.
        </p>
      </div>
    );
  }

  const verdictStyle = verdictClasses(result?.verdict ?? "wrong");

  return (
    <div className="flex flex-col gap-5">
      {header}
      {tabs}
      {unitBanner}
      {statsStrip}

      <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
        <span>
          تمرين {idx + 1} من {exercises.length}
        </span>
        <span className="font-bold text-emerald-600 dark:text-emerald-400">صح {summary.correct}</span>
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

        <p
          className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-lg leading-9 text-slate-800 dark:bg-slate-800/60 dark:text-slate-100"
          dir="ltr"
        >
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
            <p className="font-bold">{verdictLabel(result.verdict)}</p>
            <p className="mt-1 text-sm">{result.reason}</p>
            <p className="mt-2 text-sm">
              <span className="font-semibold">الإجابة الصح: </span>
              <span dir="ltr" className="font-bold">
                {result.answer}
              </span>
            </p>
            <p className="mt-1 text-sm">
              <span className="font-semibold">الجملة كاملة: </span>
              <span dir="ltr">{ex.fullSentence}</span>
            </p>
            {result.verdict !== "correct" && (
              <button
                onClick={() =>
                  askAssistant("إيه الغلط في إجابتي؟", {
                    kind: "term",
                    given: result.given,
                    answer: result.answer,
                    meaningAr: ex.promptAr,
                    exampleEn: ex.fullSentence,
                  })
                }
                className="mt-3 rounded-xl border-2 border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              >
                🤖 اشرحلي الغلط
              </button>
            )}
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
