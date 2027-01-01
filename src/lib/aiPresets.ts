// مزوّدو الذكاء الاصطناعي الجاهزون (BYOK): عنوان الـBase URL + اسم موديل شغال.
// القاعدة: الكود بيضيف "/chat/completions" بعد العنوان، فالعنوان لازم يكون الجزء اللي قبلها بالظبط.
// أسماء الموديلات بتتغير عند المزوّدين — دي متأكدة من صفحاتهم الرسمية (يناير ٢٠٢٧).
import type { AiConfig } from "@/lib/ai";

export interface AiPreset {
  id: string;
  label?: string;
  labelKey?: string;
  baseUrl: string;
  model: string;
  keysUrl: string;
}

export const AI_PRESETS: AiPreset[] = [
  {
    id: "gemini",
    label: "Google AI Studio · Free",
    // OpenAI compatibility: https://ai.google.dev/gemini-api/docs/openai
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    // gemini-3.5-flash-lite افتراضي: من المتاحين في الطبقة المجانية وحدوده أوسع من helium.
    model: "gemini-3.5-flash-lite",
    keysUrl: "https://aistudio.google.com/apikey",
  },
  {
    id: "groq",
    label: "Groq · Free",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "openai/gpt-oss-120b",
    keysUrl: "https://console.groq.com/keys",
  },
  {
    id: "openrouter",
    label: "OpenRouter · Free",
    baseUrl: "https://openrouter.ai/api/v1",
    // موديل مجاني موجود فعليًا في قايمة OpenRouter (الموديلات المجانية بتتقفل مع الوقت).
    model: "google/gemma-4-31b-it:free",
    keysUrl: "https://openrouter.ai/keys",
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    // gpt-6-luna أرخص موديل نصي حالي عند OpenAI (الكتالوج القديم gpt-4o-mini اتقفل).
    model: "gpt-6-luna",
    keysUrl: "https://platform.openai.com/api-keys",
  },
  {
    id: "ollama",
    labelKey: "set.aiOllama",
    baseUrl: "http://localhost:11434/v1",
    model: "llama3.1",
    keysUrl: "https://ollama.com/download",
  },
];

/** عنوان الطلب النهائي لمزوّد — نفس اللي بيبنيه aiChat. */
export function chatCompletionsUrl(baseUrl: string): string {
  return `${(baseUrl || "").trim().replace(/\/+$/, "")}/chat/completions`;
}

/** الـpreset المطابق لعنوان محفوظ (لمقارنة الواجهة). */
export function presetForBaseUrl(baseUrl: string, presets: AiPreset[] = AI_PRESETS): AiPreset | undefined {
  const clean = (baseUrl || "").trim().replace(/\/+$/, "");
  return presets.find((p) => p.baseUrl.replace(/\/+$/, "") === clean);
}

/** إعدادات جاهزة من preset (المستخدم لسه محتاج يحط مفتاحه). */
export function configFromPreset(preset: AiPreset, apiKey = ""): AiConfig {
  return { baseUrl: preset.baseUrl, apiKey, model: preset.model };
}

// ── كتالوج الموديلات لكل مزوّد ─────────────────────────────────────────────
// المصادر (اتأكدت منها يناير ٢٠٢٧): ai.google.dev/gemini-api/docs/pricing،
// console.groq.com/docs/models، openrouter.ai/api/v1/models، platform.openai.com/docs/pricing.
// free=true معناها إن الموديل متاح في الطبقة المجانية عند المزوّد (بحدود استخدام).
// ترتيب القايمة مقصود: الأول هو الافتراضي لما المستخدم يختار المزوّد.
export interface ModelOption {
  id: string;
  free: boolean;
  /** أسرع من غيره عند نفس المزوّد (بيتعرض بعلامة «أسرع») */
  faster?: boolean;
}

export const MODEL_OPTIONS: Record<string, ModelOption[]> = {
  gemini: [
    { id: "gemini-3.5-flash-lite", free: true, faster: true },
    { id: "gemini-helium", free: true },
    { id: "gemini-4-hydrogen", free: true },
    { id: "gemini-3.8-flash", free: true },
    { id: "gemini-3.6-flash", free: true },
    { id: "gemini-3.1-flash-lite", free: true },
    { id: "gemini-3-flash-preview", free: true },
    { id: "gemini-4-carbon", free: false },
    { id: "gemini-4-neon", free: false },
    { id: "gemini-3.1-pro-preview", free: false },
  ],
  groq: [
    { id: "openai/gpt-oss-120b", free: true },
    { id: "openai/gpt-oss-20b", free: true },
    { id: "qwen/qwen3.8-27b", free: true },
    { id: "llama-3.3-70b-versatile", free: false },
    { id: "llama-3.1-8b-instant", free: false },
  ],
  openrouter: [
    { id: "google/gemma-4-31b-it:free", free: true },
    { id: "google/gemma-4-26b-a4b-it:free", free: true },
    { id: "z-ai/glm-5.3:free", free: true },
    { id: "z-ai/glm-latest:free", free: true },
    { id: "nvidia/nemotron-3.5-lightning:free", free: true },
    { id: "nvidia/nemotron-3-ultra-550b-a55b:free", free: true },
    { id: "particle-ai/particle-1:free", free: true },
    { id: "recursive/flint-latest:free", free: true },
  ],
  openai: [
    { id: "gpt-6-luna", free: false },
    { id: "gpt-6.2-sol", free: false },
    { id: "gpt-6.3-astra", free: false },
    { id: "gpt-6.1-terra", free: false },
  ],
  // Ollama: أسماء الموديلات محلية عند المستخدم — بنكتبها يدويًا (مفيش قايمة ثابتة).
  ollama: [],
};

/** موديلات مزوّد عنوانه محفوظ (قايمة فاضية = اكتب الاسم يدويًا). */
export function modelsForBaseUrl(baseUrl: string, presets: AiPreset[] = AI_PRESETS): ModelOption[] {
  const preset = presetForBaseUrl(baseUrl, presets);
  return preset ? MODEL_OPTIONS[preset.id] ?? [] : [];
}

/** الافتراضي المقترح لعنوان معيّن (أول موديل في الكتالوج، أو موديل الـpreset). */
export function defaultModelFor(baseUrl: string, presets: AiPreset[] = AI_PRESETS): string {
  const preset = presetForBaseUrl(baseUrl, presets);
  if (!preset) return "";
  return MODEL_OPTIONS[preset.id]?.[0]?.id ?? preset.model;
}

/** هل الموديل ده معروف في كتالوج المزوّد؟ (لو لأ: بنعرضه كاختيار «آخر»). */
export function isKnownModel(baseUrl: string, model: string): boolean {
  const id = (model || "").trim();
  return modelsForBaseUrl(baseUrl).some((m) => m.id === id);
}
