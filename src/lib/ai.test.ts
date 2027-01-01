import { describe, it, expect, vi, afterEach } from "vitest";
import {
  AiError,
  aiChat,
  classifyStatus,
  migrateRetiredModel,
  normalizeBaseUrl,
  normalizeModel,
  retrySecondsFrom,
  testConnection,
  type AiConfig,
} from "@/lib/ai";

const CFG: AiConfig = {
  baseUrl: "https://api.openai.com/v1",
  apiKey: "sk-test",
  model: "gpt-4o-mini",
};

function okResponse(content: string): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("classifyStatus", () => {
  it("maps HTTP status codes to user-facing error codes", () => {
    expect(classifyStatus(401)).toBe("unauthorized");
    expect(classifyStatus(403)).toBe("unauthorized");
    expect(classifyStatus(402)).toBe("payment");
    expect(classifyStatus(404)).toBe("model_not_found");
    expect(classifyStatus(408)).toBe("timeout");
    expect(classifyStatus(429)).toBe("rate_limit");
    expect(classifyStatus(500)).toBe("server");
    expect(classifyStatus(400)).toBe("bad_request");
  });
});

describe("normalizeModel", () => {
  it("prefixes bare model names for OpenRouter", () => {
    expect(normalizeModel("https://openrouter.ai/api/v1", "gpt-4o-mini")).toBe("openai/gpt-4o-mini");
  });

  it("keeps provider-qualified names intact", () => {
    expect(normalizeModel("https://openrouter.ai/api/v1", "meta-llama/llama-3.3:free")).toBe(
      "meta-llama/llama-3.3:free"
    );
  });

  it("does not touch names for OpenAI-compatible endpoints", () => {
    expect(normalizeModel("https://api.openai.com/v1", "gpt-4o-mini")).toBe("gpt-4o-mini");
  });
});

describe("normalizeBaseUrl", () => {
  it("trims whitespace and trailing slashes", () => {
    expect(normalizeBaseUrl("  https://api.openai.com/v1/  ")).toBe("https://api.openai.com/v1");
  });
});

describe("aiChat", () => {
  it("throws not_configured when the key is missing", async () => {
    await expect(aiChat([{ role: "user", content: "hi" }], { ...CFG, apiKey: "" })).rejects.toMatchObject({
      code: "not_configured",
    });
  });

  it("returns the assistant content on success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("Hello!"));
    await expect(aiChat([{ role: "user", content: "hi" }], CFG)).resolves.toBe("Hello!");
  });

  it("falls back to message.reasoning when content is empty (reasoning models)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "", reasoning: "OK" } }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    await expect(aiChat([{ role: "user", content: "hi" }], CFG)).resolves.toBe("OK");
  });

  it("maps a 401 to unauthorized with provider detail", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Invalid key" } }), { status: 401 })
    );
    await expect(aiChat([{ role: "user", content: "hi" }], CFG)).rejects.toMatchObject({
      code: "unauthorized",
      detail: "Invalid key",
    });
  });

  it("maps a 429 to rate_limit", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 429 }));
    await expect(aiChat([{ role: "user", content: "hi" }], CFG)).rejects.toMatchObject({
      code: "rate_limit",
    });
  });

  it("maps a network failure to the network code", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    const err = await aiChat([{ role: "user", content: "hi" }], CFG).catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect((err as AiError).code).toBe("network");
  });

  it("times out and reports the timeout code", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          const signal = (init as RequestInit).signal as AbortSignal;
          signal.addEventListener("abort", () => {
            const e = new Error("aborted");
            e.name = "AbortError";
            reject(e);
          });
        })
    );
    const err = await aiChat([{ role: "user", content: "hi" }], CFG, { timeoutMs: 10 }).catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect((err as AiError).code).toBe("timeout");
  });

  it("streams tokens through onToken", async () => {
    const sse =
      'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n' +
      'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n' +
      "data: [DONE]\n\n";
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(sse));
        controller.close();
      },
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(stream, { status: 200 })
    );
    const tokens: string[] = [];
    const full = await aiChat(
      [{ role: "user", content: "hi" }],
      CFG,
      { onToken: (t, whole) => tokens.push(`${t}|${whole}`) }
    );
    expect(full).toBe("Hello");
    expect(tokens).toEqual(["Hel|Hel", "lo|Hello"]);
  });

  it("reads a plain JSON reply in stream mode without a second request", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("Hi there"));
    const seen: string[] = [];
    const full = await aiChat([{ role: "user", content: "hi" }], CFG, {
      onToken: (_t, whole) => seen.push(whole),
    });
    expect(full).toBe("Hi there");
    expect(seen).toEqual(["Hi there"]);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe("testConnection", () => {
  it("uses the same chat/completions endpoint as the real chat", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("OK"));
    await testConnection(CFG);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0][0])).toContain("/chat/completions");
  });

  it("surfaces typed errors from the real endpoint", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "no credit" } }), { status: 402 })
    );
    await expect(testConnection(CFG)).rejects.toMatchObject({ code: "payment" });
  });
});

describe("migrateRetiredModel", () => {
  it("بيصلّح الموديلات المقفولة عند جوجل وOpenRouter وGroq", () => {
    const google = "https://generativelanguage.googleapis.com/v1beta/openai";
    expect(migrateRetiredModel(google, "gemini")).toBe("gemini-3.5-flash-lite");
    expect(migrateRetiredModel(google, "gemini-2.5-flash")).toBe("gemini-3.5-flash-lite");
    expect(migrateRetiredModel(google, "gemini-helium")).toBe("gemini-helium");
    const or = "https://openrouter.ai/api/v1";
    expect(migrateRetiredModel(or, "meta-llama/llama-3.3-70b-instruct:free")).toBe("google/gemma-4-31b-it:free");
    expect(migrateRetiredModel("https://api.groq.com/openai/v1", "llama-3.3-70b-versatile")).toBe("openai/gpt-oss-120b");
  });

  it("بيسيب الموديل السليم زي ما هو ومش بيلمس مزوّد مش معروف", () => {
    const google = "https://generativelanguage.googleapis.com/v1beta/openai";
    expect(migrateRetiredModel(google, "gemini-4-hydrogen")).toBe("gemini-4-hydrogen");
    expect(migrateRetiredModel("https://api.openai.com/v1", "gpt-6.2-sol")).toBe("gpt-6.2-sol");
    expect(migrateRetiredModel("http://localhost:11434/v1", "llama3.1")).toBe("llama3.1");
  });

  it("OpenAI: الموديلات القديمة بتتحوّل لأرخص موديل حالي", () => {
    const openai = "https://api.openai.com/v1";
    expect(migrateRetiredModel(openai, "gpt-4o-mini")).toBe("gpt-6-luna");
    expect(migrateRetiredModel(openai, "gpt-3.5-turbo")).toBe("gpt-6-luna");
    expect(migrateRetiredModel(openai, "")).toBe("gpt-6-luna");
    expect(migrateRetiredModel(openai, "gpt-6.3-astra")).toBe("gpt-6.3-astra");
  });

  it("موديل فاضي على مزوّد معروف بياخد البديل", () => {
    expect(migrateRetiredModel("https://openrouter.ai/api/v1", "")).toBe("google/gemma-4-31b-it:free");
  });
});

describe("عنوان الطلب", () => {
  it("بيضيف /chat/completions على الـbase URL لجوجل", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("hi"));
    await aiChat([{ role: "user", content: "x" }], {
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      apiKey: "k",
      model: "gemini-helium",
    });
    expect(fetchSpy.mock.calls[0][0]).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    );
  });
});

describe("إصلاح عنوان جوجل تلقائيًا", () => {
  const GOOD = "https://generativelanguage.googleapis.com/v1beta/openai";
  it("عنوان جوجل بدون مسار بيتصلّح للمسار المتوافق مع OpenAI", () => {
    expect(normalizeBaseUrl("https://generativelanguage.googleapis.com")).toBe(GOOD);
    expect(normalizeBaseUrl("https://generativelanguage.googleapis.com/")).toBe(GOOD);
    expect(normalizeBaseUrl("https://generativelanguage.googleapis.com/v1beta")).toBe(GOOD);
    expect(normalizeBaseUrl("https://generativelanguage.googleapis.com/v1")).toBe(GOOD);
    expect(normalizeBaseUrl("https://generativelanguage.googleapis.com/v1beta/openai/")).toBe(GOOD);
  });

  it("لو المستخدم لصق عنوان الطلب النهائي، بنشيل /chat/completions المكرر", () => {
    expect(normalizeBaseUrl(`${GOOD}/chat/completions`)).toBe(GOOD);
  });

  it("مش بيلمس مزوّد تاني", () => {
    expect(normalizeBaseUrl("https://api.groq.com/openai/v1/")).toBe("https://api.groq.com/openai/v1");
    expect(normalizeBaseUrl("https://openrouter.ai/api/v1")).toBe("https://openrouter.ai/api/v1");
  });

  it("aiChat بيروح على المسار الصح حتى لو الإعداد المحفوظ كان ناقص", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("hi"));
    await aiChat([{ role: "user", content: "x" }], {
      baseUrl: "https://generativelanguage.googleapis.com",
      apiKey: "k",
      model: "gemini-helium",
    });
    expect(fetchSpy.mock.calls[0][0]).toBe(`${GOOD}/chat/completions`);
  });

  it("جوجل: طلب واحد غير متدفق حتى لو فيه onToken", async () => {
    const calls: RequestInit[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_u, init) => {
      calls.push(init as RequestInit);
      return okResponse("مرحبا");
    });
    const reply = await aiChat(
      [{ role: "user", content: "x" }],
      { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKey: "k", model: "gemini-helium" },
      { onToken: () => {} }
    );
    expect(reply).toBe("مرحبا");
    expect(calls).toHaveLength(1);
    expect(JSON.parse(String(calls[0].body)).stream).toBeUndefined();
  });

  it("خطأ الشبكة بيوصل معاه العنوان اللي فشل عشان يتشخّص", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(
      aiChat([{ role: "user", content: "x" }], {
        baseUrl: "https://api.groq.com/openai/v1",
        apiKey: "k",
        model: "openai/gpt-oss-120b",
      })
    ).rejects.toMatchObject({
      code: "network",
      detail: expect.stringContaining("https://api.groq.com/openai/v1/chat/completions"),
    });
  });
});

describe("هيدرز الطلب", () => {
  it("جوجل: Authorization + Content-Type بس، ومفيش أي هيدر خاص بمزوّد تاني", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("hi"));
    await aiChat([{ role: "user", content: "x" }], {
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      apiKey: "k-google",
      model: "gemini-helium",
    });
    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(Object.keys(headers).map((h) => h.toLowerCase()).sort()).toEqual([
      "authorization",
      "content-type",
    ]);
    expect(headers.Authorization).toBe("Bearer k-google");
    expect(headers["Content-Type"]).toBe("application/json");
  });

  it("مفيش HTTP-Referer ولا X-Title ولا X-OpenRouter-Title في أي طلب (حتى OpenRouter)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("hi"));
    await aiChat([{ role: "user", content: "x" }], {
      baseUrl: "https://openrouter.ai/api/v1",
      apiKey: "k-or",
      model: "google/gemma-4-31b-it:free",
    });
    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    const names = Object.keys(init.headers as Record<string, string>).map((h) => h.toLowerCase());
    for (const banned of ["http-referer", "x-title", "x-openrouter-title", "referer"]) {
      expect(names).not.toContain(banned);
    }
  });
});

describe("فشل الطلب المتدفق", () => {
  it("لو stream رمى TypeError من الـfetch، بيعيد الطلب بدون stream وينجح", async () => {
    const calls: RequestInit[] = [];
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      calls.push(init as RequestInit);
      const body = JSON.parse(String((init as RequestInit).body ?? "{}"));
      if (body.stream) throw new TypeError("Failed to fetch");
      return okResponse("مرحبا");
    });
    const tokens: string[] = [];
    const reply = await aiChat(
      [{ role: "user", content: "x" }],
      { baseUrl: "https://openrouter.ai/api/v1", apiKey: "k", model: "google/gemma-4-31b-it:free" },
      { onToken: (t) => tokens.push(t) }
    );
    expect(reply).toBe("مرحبا");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const first = JSON.parse(String(calls[0].body));
    const second = JSON.parse(String(calls[1].body));
    expect(first.stream).toBe(true);
    expect(second.stream).toBeUndefined();
  });

  it("لو الاتنين فشلوا، بيطلع خطأ شبكة فيه العنوان", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(
      aiChat(
        [{ role: "user", content: "x" }],
        { baseUrl: "https://openrouter.ai/api/v1", apiKey: "k", model: "google/gemma-4-31b-it:free" },
        { onToken: () => {} }
      )
    ).rejects.toMatchObject({ code: "network" });
  });
});

describe("مدة الانتظار عند 429", () => {
  const mk = (headers: Record<string, string>) => new Response("{}", { status: 429, headers });

  it("بيقرأ هيدر Retry-After بالثواني", () => {
    expect(retrySecondsFrom(mk({ "retry-after": "42" }), "")).toBe(42);
  });

  it("بيقرأ retryDelay من رد جوجل", () => {
    const detail = JSON.stringify({ error: { details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "27s" }] } });
    expect(retrySecondsFrom(mk({}), detail)).toBe(27);
  });

  it("بيرجّع undefined لو مفيش أي إشارة", () => {
    expect(retrySecondsFrom(mk({}), "quota exceeded")).toBeUndefined();
  });

  it("aiChat بيرفع 429 ومعاه المدة", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "quota" } }), { status: 429, headers: { "retry-after": "30" } })
    );
    await expect(
      aiChat([{ role: "user", content: "x" }], { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKey: "k", model: "gemini-3.5-flash-lite" })
    ).rejects.toMatchObject({ code: "rate_limit", retryAfter: 30 });
  });
});
