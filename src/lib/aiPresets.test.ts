import { describe, expect, it } from "vitest";
import { AI_PRESETS, chatCompletionsUrl, configFromPreset, presetForBaseUrl } from "./aiPresets";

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
    expect(gemini.model).toBe("gemini-helium");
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
