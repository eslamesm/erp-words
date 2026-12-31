"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useProgress } from "@/hooks/useProgress";
import { useT } from "@/hooks/useT";
import { WordChallenge } from "@/components/games/WordChallenge";
import { MatchingGame } from "@/components/games/MatchingGame";
import { WordBuilder } from "@/components/games/WordBuilder";
import { SentenceBuilder } from "@/components/games/SentenceBuilder";
import { ConversationBuilder } from "@/components/games/ConversationBuilder";
import { gamePool } from "@/lib/gamePool";

type GameId =
  | "word-challenge"
  | "matching"
  | "word-builder"
  | "sentence-builder"
  | "conversation-builder";

// كل لعبة مربوطة بمهارة معيّنة عشان يبقى واضح بتدرّب إيه، مش لعبة وخلاص.
const GAMES: {
  id: GameId;
  icon: string;
  titleKey: string;
  descKey: string;
  skill: string;
}[] = [
  { id: "word-challenge", icon: "⚡", titleKey: "game.wordChallenge", descKey: "game.wordChallengeDesc", skill: "تعرّف على المعنى" },
  { id: "matching", icon: "🧠", titleKey: "game.matching", descKey: "game.matchingDesc", skill: "ربط الكلمة بمعناها" },
  { id: "word-builder", icon: "🔤", titleKey: "game.wordBuilder", descKey: "game.wordBuilderDesc", skill: "تهجئة" },
  { id: "sentence-builder", icon: "🧩", titleKey: "game.sentenceBuilder", descKey: "game.sentenceBuilderDesc", skill: "بناء جملة" },
  { id: "conversation-builder", icon: "💬", titleKey: "game.conversationBuilder", descKey: "game.conversationBuilderDesc", skill: "ترتيب حوار" },
];

export default function GamesPage() {
  const { t } = useT();
  const { games, progress, settings } = useProgress();
  const [active, setActive] = useState<GameId | null>(null);
  const pool = useMemo(() => gamePool({ progress, pathDone: settings?.pathDone }), [progress, settings?.pathDone]);

  if (active === "word-challenge") return <WordChallenge onExit={() => setActive(null)} />;
  if (active === "matching") return <MatchingGame onExit={() => setActive(null)} />;
  if (active === "word-builder") return <WordBuilder onExit={() => setActive(null)} />;
  if (active === "sentence-builder") return <SentenceBuilder onExit={() => setActive(null)} />;
  if (active === "conversation-builder") return <ConversationBuilder onExit={() => setActive(null)} />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">{t("nav.games")}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">{t("game.hubDesc")}</p>
      </div>

      {pool.unitLabel && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">هتلعب على كلمات درسك الحالي</p>
          <p className="mt-1 font-bold text-emerald-900 dark:text-emerald-200">
            {pool.unitLabel} · {pool.stageLabel}
          </p>
          <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-300/80">
            {pool.words.length} كلمة من المنهج، وأولها كلمات درسك، وبعدها الكلمات الضعيفة.
          </p>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {GAMES.map((g) => {
          const rec = games[g.id];
          return (
            <button
              key={g.id}
              onClick={() => setActive(g.id)}
              className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-start shadow-sm transition-transform hover:scale-[1.01] hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-3xl">{g.icon}</div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {g.skill}
                </span>
              </div>
              <div className="text-lg font-bold">{t(g.titleKey)}</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">{t(g.descKey)}</div>
              <div className="mt-1 flex items-center gap-3 text-xs font-semibold">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {t("game.best", { n: rec?.best ?? 0 })}
                </span>
                <span className="text-slate-400">{t("game.plays", { n: rec?.plays ?? 0 })}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div>
        <h2 className="text-xl font-bold">تدريبات إضافية</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          More practice · تسمع وتكتب، واختبار سريع
        </p>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/write"
            className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-start shadow-sm transition-transform hover:scale-[1.01] hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-3xl">✍️</div>
            <div className="text-lg font-bold">تدريب الكتابة</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">
              اكتب المصطلح بنفسك — كتابة مش اختيار من متعدد
            </div>
          </Link>
          <Link
            href="/dictation"
            className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-start shadow-sm transition-transform hover:scale-[1.01] hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-3xl">🎧</div>
            <div className="text-lg font-bold">التفقيط الصوتي</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">
              اسمع الكلمة أو الجملة واكتبها بالإنجليزية — تدريب قوي على السمع والهجاء.
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              ابدأ ←
            </div>
          </Link>
          <Link
            href="/quiz"
            className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-start shadow-sm transition-transform hover:scale-[1.01] hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-3xl">📝</div>
            <div className="text-lg font-bold">اختبار سريع</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">
              ١٠ أسئلة على مفردات وحدة أو كل الوحدات.
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              ابدأ ←
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
