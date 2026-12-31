"use client";

import { useState } from "react";
import { useT } from "@/hooks/useT";

export function BiText({
  en,
  ar,
  className = "",
  arClassName = "",
}: {
  en: string;
  ar?: string;
  className?: string;
  arClassName?: string;
}) {
  const { t } = useT();
  const [showAr, setShowAr] = useState(false);
  const hasAr = Boolean(ar) && ar !== en;

  return (
    <span
      className={`${hasAr ? "cursor-pointer rounded-sm decoration-dotted underline-offset-4 hover:underline " : ""}${className}`}
      role={hasAr ? "button" : undefined}
      tabIndex={hasAr ? 0 : undefined}
      aria-expanded={hasAr ? showAr : undefined}
      onClick={hasAr ? () => setShowAr((v) => !v) : undefined}
      onKeyDown={
        hasAr
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setShowAr((v) => !v);
              }
            }
          : undefined
      }
      title={hasAr ? t("paths.dblHint") : undefined}
    >
      {en}
      {hasAr && showAr ? (
        <span dir="rtl" className={`block ${arClassName}`}>
          {ar}
        </span>
      ) : null}
    </span>
  );
}
