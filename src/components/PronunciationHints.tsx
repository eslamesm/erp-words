"use client";

import { useT } from "@/hooks/useT";
import type { WordHint } from "@/lib/pronunciationHints";

// لوحة «إيه اللي محتاج شغل» — مشتركة بين تدريب النطق وصفحة العرض في التطوير.
export function PronunciationHints({
  hints,
  lang,
}: {
  hints: { word: string; hint: WordHint }[];
  lang: string;
}) {
  const { t } = useT();
  if (hints.length === 0) return null;
  return (
    <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-right dark:border-amber-900 dark:bg-amber-950/40">
      <p className="text-sm font-bold text-amber-800 dark:text-amber-300">{t("pronounce.hintsTitle")}</p>
      <ul className="mt-2 space-y-2">
        {hints.slice(0, 3).map((h) => (
          <li key={h.word} className="text-sm text-amber-900 dark:text-amber-200">
            <span dir="ltr" className="font-bold">«{h.word}»</span> — {lang === "en" ? h.hint.en : h.hint.ar}
          </li>
        ))}
      </ul>
    </div>
  );
}
