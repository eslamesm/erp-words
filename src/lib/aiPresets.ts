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
    // gemini-helium هو موديل جوجل الحالي المتاح في الطبقة المجانية.
    model: "gemini-helium",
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
    model: "gpt-4o-mini",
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
