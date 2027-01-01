"use client";

import { useEffect, useState } from "react";
import { WordBadge } from "@/components/ui/AiWordmarks";
import { usePathname } from "next/navigation";
import { AssistantChat } from "./AssistantChat";
import { useProgress } from "@/hooks/useProgress";
import { useT } from "@/hooks/useT";

// أيقونة المساعد العائمة: زر متحرك يفتح لوحة المحادثة، مناسبة للهاتف والحاسوب.
export function AssistantWidget() {
  const pathname = usePathname();
  const { t } = useT();
  const { profile } = useProgress();
  const [open, setOpen] = useState(false);
  // الفوتر ظاهر في الشاشة؟ لو آه بنخفي الزر العائم عشان ما يغطيش روابط الخصوصية والشروط.
  const [footerVisible, setFooterVisible] = useState(false);

  // إغلاق تلقائي عند تغيير الصفحة، وعدم الظهور في صفحة المساعد المخصّصة.
  useEffect(() => {
    const id = setTimeout(() => setOpen(false), 0);
    return () => clearTimeout(id);
  }, [pathname]);

  // مراقبة الفوتر: أول ما يبان في الشاشة، الزر العائم يختفي فما يغطيش لينكاته.
  // فحص مباشر على scroll/resize + إعادة فحص بعد تحميل الصور (مشتمدش على IntersectionObserver لوحده).
  useEffect(() => {
    const check = () => {
      const el = document.getElementById("site-footer");
      if (!el) {
        setFooterVisible(false);
        return;
      }
      const r = el.getBoundingClientRect();
      setFooterVisible(r.top < window.innerHeight && r.bottom > 0);
    };
    const raf = requestAnimationFrame(check);
    const timers = [setTimeout(check, 600), setTimeout(check, 1500)];
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(check) : null;
    ro?.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      ro?.disconnect();
    };
  }, [pathname]);

  // الزر العائم بيظهر في الشاشات الرئيسية بس، اللي فيها مساحة كفاية.
  // الشاشات اللي فيها خيارات إجابة أو أزرار أو قوائم كثيفة (اختبار، تدريب، كتابة، نطق،
  // كلمات، ألعاب، مسارات، إعدادات…) بيختفي فيها، عشان ما يغطيش أي عنصر تفاعلي.
  const SHOW_ON = ["/", "/path", "/achievements", "/progress"];
  if (!SHOW_ON.includes(pathname)) return null;

  // شاشات أول تشغيل واختبار تحديد المستوى: مفيش زر عائم فوق خيارات الإجابة.
  // وآخر الصفحة (الفوتر ظاهر): نخفيه بدل ما يغطي اللينكات.
  // الإخفاء بيخص الزر بس — لو المحادثة مفتوحة بتفضل مفتوحة.
  const hideButton = !profile || footerVisible;

  return (
    <>
      {!open && !hideButton && (
        <button
          onClick={() => setOpen(true)}
          aria-label={t("nav.assistant")}
          title={t("nav.assistant")}
          className="assistant-fab fixed bottom-[4.25rem] right-3 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-2xl text-white shadow-xl ring-4 ring-emerald-500/20 transition-transform hover:scale-105 active:scale-95 sm:bottom-6 sm:right-6 sm:h-14 sm:w-14"
        >
          <WordBadge size={30} />
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-ping rounded-full bg-emerald-400" />
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400" />
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:p-6">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm sm:hidden"
            onClick={() => setOpen(false)}
          />
          <div className="assistant-pop relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-50 shadow-2xl dark:bg-slate-950 sm:h-[80vh] sm:max-h-[720px] sm:w-[400px] sm:rounded-3xl sm:border sm:border-slate-200 sm:dark:border-slate-800">
            <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="flex items-center gap-2 font-bold">
                <WordBadge size={24} />
                {t("nav.assistant")}
              </h2>
              <button
                onClick={() => setOpen(false)}
                aria-label={t("common.cancel")}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </header>
            <div className="flex-1 min-h-0 overflow-hidden p-3">
              <AssistantChat variant="widget" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
