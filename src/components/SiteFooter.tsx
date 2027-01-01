"use client";

import Link from "next/link";
import { useT } from "@/hooks/useT";

// فوتر الموقع: بيان المجانية + روابط «عن التطبيق» و«الخصوصية» و«الشروط».
// id="site-footer" بيستخدمه زر المساعد العائم عشان يختفي لما الفوتر يبان (ما يغطيش اللينكات).
export function SiteFooter() {
  const { t } = useT();

  return (
    <footer
      id="site-footer"
      className="border-t border-slate-200 pt-4 pb-[calc(7.75rem+env(safe-area-inset-bottom,0px))] text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 px-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[0.7rem] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          🎁 {t("footer.free")}
        </span>
        <p className="m-0">{t("footer.tagline")}</p>
        <nav className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1" aria-label={t("footer.linksLabel")}>
          <Link href="/about" className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
            {t("footer.about")}
          </Link>
          <span aria-hidden>·</span>
          <Link href="/privacy" className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
            {t("footer.privacy")}
          </Link>
          <span aria-hidden>·</span>
          <Link href="/terms" className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
            {t("footer.terms")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
