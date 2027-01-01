import { describe, expect, it } from "vitest";
import {
  AI_PRESETS,
  MODEL_OPTIONS,
  chatCompletionsUrl,
  configFromPreset,
  defaultModelFor,
  isKnownModel,
  modelsForBaseUrl,
  presetForBaseUrl,
} from "./aiPresets";

describe("presets", () => {
  it("كل preset له عنوان وموديل ومفتاح صفحة", () => {
    expect(AI_PRESETS.length).toBeGreaterThanOrEqual(5);
    for (const p of AI_PRESETS) {
      expect(p.baseUrl, p.id).toMatch(/^https?:\/\//);
      expect(p.baseUrl.endsWith("/"), p.id).toBe(false);
      expect(p.model.length, p.id).toBeGreaterThan(2);
      expect(p.keysUrl, p.id).toMatch(/^https?:\/\//);
    }
  });

  it("معرّفات الـpresets فريدة وعناوينها فريدة", () => {
    expect(new Set(AI_PRESETS.map((p) => p.id)).size).toBe(AI_PRESETS.length);
    expect(new Set(AI_PRESETS.map((p) => p.baseUrl)).size).toBe(AI_PRESETS.length);
  });

  it("جوجل: العنوان يطلع منه endpoint متوافق مع OpenAI بالظبط", () => {
    const gemini = AI_PRESETS.find((p) => p.id === "gemini")!;
    expect(chatCompletionsUrl(gemini.baseUrl)).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    );
    expect(gemini.model).toBe("gemini-3.5-flash-lite");
  });

  it("العنوان بيتظبط لو المستخدم حطّ شرطة مائلة في الآخر", () => {
    const g = AI_PRESETS.find((p) => p.id === "gemini")!;
    expect(chatCompletionsUrl(`${g.baseUrl}/`)).toBe(chatCompletionsUrl(g.baseUrl));
    expect(presetForBaseUrl(`${g.baseUrl}/`)?.id).toBe("gemini");
  });

  it("Groq وOpenRouter على مسار OpenAI المتوافق", () => {
    const groq = AI_PRESETS.find((p) => p.id === "groq")!;
    const or = AI_PRESETS.find((p) => p.id === "openrouter")!;
    expect(chatCompletionsUrl(groq.baseUrl)).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(chatCompletionsUrl(or.baseUrl)).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(or.model).toContain(":free");
    expect(or.model).toContain("/");
  });

  it("configFromPreset بيرجّع إعدادات صالحة", () => {
    const g = AI_PRESETS.find((p) => p.id === "gemini")!;
    expect(configFromPreset(g, "k")).toEqual({ baseUrl: g.baseUrl, apiKey: "k", model: g.model });
  });
});

describe("كتالوج الموديلات", () => {
  it("كل مزوّد عنده قايمة، وأول موديل في جوجل هو flash-lite (أوسع حدود) ومجاني", () => {
    expect(MODEL_OPTIONS.gemini.length).toBeGreaterThan(0);
    expect(MODEL_OPTIONS.gemini[0]).toEqual({ id: "gemini-3.5-flash-lite", free: true, faster: true });
    expect(MODEL_OPTIONS.gemini.some((m) => m.id === "gemini-helium" && m.free)).toBe(true);
    const freeGoogle = MODEL_OPTIONS.gemini.filter((m) => m.free).map((m) => m.id);
    expect(freeGoogle).toContain("gemini-4-hydrogen");
    expect(freeGoogle).toContain("gemini-3.8-flash");
    expect(freeGoogle).not.toContain("gemini-4-carbon");
    expect(freeGoogle).not.toContain("gemini-4-neon");
  });

  it("موديل الـpreset موجود في الكتالوج وفعّال كافتراضي", () => {
    for (const p of AI_PRESETS) {
      const list = MODEL_OPTIONS[p.id] ?? [];
      if (list.length === 0) continue; // Ollama: كتابة يدوية
      expect(list.some((m) => m.id === p.model), p.id).toBe(true);
      expect(defaultModelFor(p.baseUrl), p.id).toBe(list[0].id);
      expect(modelsForBaseUrl(p.baseUrl).length, p.id).toBe(list.length);
    }
  });

  it("معرّفات الموديلات فريدة داخل كل مزوّد", () => {
    for (const [id, list] of Object.entries(MODEL_OPTIONS)) {
      expect(new Set(list.map((m) => m.id)).size, id).toBe(list.length);
    }
  });

  it("OpenRouter كله :free، وGroq الافتراضي gpt-oss", () => {
    expect(MODEL_OPTIONS.openrouter.every((m) => m.id.endsWith(":free"))).toBe(true);
    expect(MODEL_OPTIONS.groq[0].id).toBe("openai/gpt-oss-120b");
  });

  it("عنوان مخصص أو Ollama: مفيش قايمة، والمستخدم بيكتب الاسم", () => {
    const ollama = AI_PRESETS.find((p) => p.id === "ollama")!;
    expect(modelsForBaseUrl(ollama.baseUrl)).toEqual([]);
    expect(defaultModelFor(ollama.baseUrl)).toBe(ollama.model);
    expect(modelsForBaseUrl("https://my-proxy.example.com/v1")).toEqual([]);
    expect(defaultModelFor("https://my-proxy.example.com/v1")).toBe("");
  });

  it("isKnownModel بيتعامل مع الشرطة المائلة في الآخر", () => {
    const g = AI_PRESETS.find((p) => p.id === "gemini")!;
    expect(isKnownModel(g.baseUrl, "gemini-helium")).toBe(true);
    expect(isKnownModel(`${g.baseUrl}/`, "gemini-helium")).toBe(true);
    expect(isKnownModel(g.baseUrl, "gemini-2.0-flash")).toBe(false);
  });
});
