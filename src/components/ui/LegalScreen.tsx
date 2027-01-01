"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconBack } from "./icons";
import { useT } from "@/hooks/useT";
import { LEGAL, type LegalKind } from "@/data/legal";

// صفحة قانونية (خصوصية/شروط): نفس هوية «عن التطبيق»، بمحتوى عربي وإنجليزي
// وتبديل لغة داخل الصفحة نفسها عشان النصين متاحين دايمًا.
export function LegalScreen({ kind }: { kind: LegalKind }) {
  const router = useRouter();
  const { t, lang } = useT();
  const [docLang, setDocLang] = useState<"ar" | "en">(lang === "en" ? "en" : "ar");
  const doc = LEGAL[kind][docLang];
  const rtl = docLang === "ar";

  return (
    <div className="erp-app erp-app--embed">
      <header className="topbar" style={{ padding: "8px 8px 0" }}>
        <button className="icon-btn" aria-label={t("legal.back")} onClick={() => router.push("/")}>
          <IconBack />
        </button>
        <b>{t(kind === "privacy" ? "legal.privacy" : "legal.terms")}</b>
        <span style={{ width: 44 }} />
      </header>

      <div className="erp-screen erp-screen--flush legal" dir={rtl ? "rtl" : "ltr"} lang={docLang}>
        <div className="legal__head">
          <div className="legal__langs" role="tablist" aria-label={t("legal.langLabel")}>
            <button
              role="tab"
              aria-selected={docLang === "ar"}
              className={`legal__lang${docLang === "ar" ? " is-active" : ""}`}
              onClick={() => setDocLang("ar")}
            >
              العربية
            </button>
            <button
              role="tab"
              aria-selected={docLang === "en"}
              className={`legal__lang${docLang === "en" ? " is-active" : ""}`}
              onClick={() => setDocLang("en")}
            >
              English
            </button>
          </div>
          <p className="legal__free">{t("legal.freeBadge")}</p>
          <p className="legal__updated">{doc.updated}</p>
          <p className="legal__intro">{doc.intro}</p>
        </div>

        {doc.sections.map((s) => (
          <section key={s.h} className="legal__card">
            <h2>{s.h}</h2>
            {s.p?.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {s.list && (
              <ul>
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <div className="legal__links">
          <Link href={kind === "privacy" ? "/terms" : "/privacy"}>
            {t(kind === "privacy" ? "legal.terms" : "legal.privacy")}
          </Link>
          <span aria-hidden>·</span>
          <Link href="/about">{t("legal.about")}</Link>
        </div>
      </div>
    </div>
  );
}
