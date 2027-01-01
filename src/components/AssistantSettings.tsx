"use client";

import { useEffect, useState } from "react";
import { useT } from "@/hooks/useT";
import {
  AiError,
  DEFAULT_AI,
  aiErrorMessageKey,
  readAiConfig,
  testConnection,
  writeAiConfig,
  type AiConfig,
  type AiErrorCode,
} from "@/lib/ai";
import {
  AI_PRESETS,
  isKnownModel,
  modelsForBaseUrl,
  presetForBaseUrl,
  type AiPreset,
} from "@/lib/aiPresets";

const CUSTOM = "__custom__";

export function AssistantSettings() {
  const { t, lang } = useT();
  const [cfg, setCfg] = useState<AiConfig>(DEFAULT_AI);
  const [saved, setSaved] = useState(false);
  const [customModel, setCustomModel] = useState(false);
  const [test, setTest] = useState<
    null | "testing" | "ok" | { code: AiErrorCode; detail?: string }
  >(null);

  useEffect(() => {
    const id = setTimeout(() => setCfg(readAiConfig()), 0);
    return () => clearTimeout(id);
  }, []);

  // لما المزوّد يتغيّر، بنرجّع اختيار الموديل للقايمة الجاهزة.
  useEffect(() => {
    setCustomModel(false);
  }, [cfg.baseUrl]);

  function save(next: AiConfig) {
    const saved = writeAiConfig(next);
    setCfg(saved);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  function applyPreset(p: AiPreset) {
    save({ ...cfg, baseUrl: p.baseUrl, model: p.model });
  }

  async function runTest() {
    // نحفظ الإعدادات الحالية أولًا حتى يختبر المساعد نفس المفتاح/الإعداد الذي سيستخدمه فعلًا
    // في الدردشة (التي تقرأ الإعدادات المحفوظة).
    const saved = writeAiConfig(cfg);
    setCfg(saved);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
    setTest("testing");
    try {
      await testConnection(saved);
      setTest("ok");
    } catch (e) {
      if (e instanceof AiError) setTest({ code: e.code, detail: e.detail });
      else setTest({ code: "unknown" });
    }
  }

  const field =
    "mt-1 w-full rounded-xl border-2 border-slate-300 px-4 py-2.5 outline-none transition-colors focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  const keysUrl =
    presetForBaseUrl(cfg.baseUrl)?.keysUrl ?? AI_PRESETS[0].keysUrl;

  // قايمة موديلات المزوّد المختار: فاضية = اكتب الاسم يدويًا (Ollama أو عنوان مخصص).
  const modelOptions = modelsForBaseUrl(cfg.baseUrl);
  const hasList = modelOptions.length > 0;
  const known = isKnownModel(cfg.baseUrl, cfg.model);
  const showInput = !hasList || customModel || !known;
  const selectValue = showInput ? CUSTOM : cfg.model;
  const picked = modelOptions.find((m) => m.id === cfg.model);
  const modelHint = !hasList
    ? t("set.aiModelOllamaHint")
    : picked && !picked.free
      ? t("set.aiModelPaidHint")
      : t("set.aiModelHint");

  return (
    <section className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm dark:border-sky-900 dark:bg-slate-900">
      <h2 className="font-bold">{t("set.aiTitle")}</h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("set.aiDesc")}</p>
      <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs leading-6 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
        {t("set.aiFallbackHint")}
      </p>

      <div className="mt-4">
        <div className="text-sm font-medium">{t("set.aiProvider")}</div>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t("set.aiProviderHint")}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {AI_PRESETS.map((p) => {
            const active = cfg.baseUrl.replace(/\/+$/, "") === p.baseUrl.replace(/\/+$/, "");
            return (
              <button
                key={p.id}
                onClick={() => applyPreset(p)}
                className={`rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-sky-600 text-white"
                    : "border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {p.label ?? t(p.labelKey!)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium" htmlFor="ai-base">
            {t("set.aiBaseUrl")}
          </label>
          <input
            id="ai-base"
            dir="ltr"
            value={cfg.baseUrl}
            placeholder="https://api.groq.com/openai/v1"
            onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })}
            className={field}
          />
        </div>
        <div>
          <label
            className="block text-sm font-medium"
            htmlFor={showInput ? "ai-model" : "ai-model-select"}
          >
            {t("set.aiModel")}
          </label>
          {hasList && (
            <select
              id="ai-model-select"
              dir="ltr"
              value={selectValue}
              onChange={(e) => {
                const v = e.target.value;
                if (v === CUSTOM) {
                  setCustomModel(true);
                  return;
                }
                setCustomModel(false);
                setCfg({ ...cfg, model: v });
              }}
              className={field}
            >
              {modelOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {`${m.id} — ${m.free ? t("set.aiModelFree") : t("set.aiModelPaid")}${m.faster ? " · " + t("set.aiModelFaster") : ""}`}
                </option>
              ))}
              <option value={CUSTOM}>{t("set.aiModelCustom")}</option>
            </select>
          )}
          {showInput && (
            <input
              id="ai-model"
              dir="ltr"
              value={cfg.model}
              placeholder={hasList ? "model-id" : "llama3.1"}
              onChange={(e) => setCfg({ ...cfg, model: e.target.value })}
              className={hasList ? `${field} mt-2` : field}
            />
          )}
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{modelHint}</p>
        </div>
        <div>
          <label className="block text-sm font-medium" htmlFor="ai-key">
            {t("set.aiKey")}
          </label>
          <input
            id="ai-key"
            dir="ltr"
            type="password"
            autoComplete="off"
            value={cfg.apiKey}
            placeholder="gsk_... / sk-..."
            onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })}
            className={field}
          />
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        {t("set.aiKeyHint")}{" "}
        <a
          href={keysUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sky-600 underline hover:text-sky-500 dark:text-sky-400"
        >
          {t("set.aiGetKey")}
        </a>
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={() => save(cfg)}
          className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
        >
          {t("set.aiSave")}
        </button>
        <button
          onClick={() => void runTest()}
          disabled={test === "testing" || !cfg.apiKey}
          className="rounded-xl border-2 border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {test === "testing" ? t("set.aiTesting") : t("set.aiTest")}
        </button>
        <button
          onClick={() => save({ ...DEFAULT_AI })}
          className="rounded-xl border-2 border-rose-300 px-5 py-2.5 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950"
        >
          {t("set.aiClear")}
        </button>
        {saved && <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{t("set.aiSaved")}</span>}
        {test === "ok" && <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{t("set.aiTestOk")}</span>}
        {test && test !== "ok" && test !== "testing" && (
          <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
            {t("set.aiTestFail", { msg: t(aiErrorMessageKey(test.code)) })}
            {test.detail ? ` — ${test.detail}` : ""}
          </span>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-400">
        {lang === "en"
          ? "Tip: any OpenAI-compatible endpoint works (OpenAI, Azure, OpenRouter, Groq, local Ollama…)."
          : "ملاحظة: يعمل أي مزوّد متوافق مع OpenAI (OpenAI، Azure، OpenRouter، Groq، Ollama المحلي…)."}
      </p>
    </section>
  );
}
