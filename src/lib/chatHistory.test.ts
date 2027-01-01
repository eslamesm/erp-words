import { beforeEach, describe, expect, it } from "vitest";
import type { AssistantMessage } from "@/lib/assistant";
import {
  MAX_SESSIONS,
  WARN_AT,
  clearSessions,
  deleteSession,
  getSession,
  listSessions,
  nearLimit,
  renameSession,
  saveSession,
  titleFrom,
} from "@/lib/chatHistory";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "window", {
    value: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    },
    configurable: true,
  });
});

const msg = (role: "user" | "assistant", content: string, id = `${role}-1`): AssistantMessage =>
  ({ id, role, content, ts: 1 } as AssistantMessage);

const session = (id: string, messages: AssistantMessage[], title = "محادثة") => ({
  id,
  title,
  createdAt: 1,
  updatedAt: 1,
  messages,
});

describe("سجل المحادثات", () => {
  it("بيحفظ ويرجّع المحادثات الأحدث الأول", () => {
    saveSession(session("a", [msg("user", "أول")]));
    saveSession(session("b", [msg("user", "تاني")]));
    const all = listSessions();
    expect(all).toHaveLength(2);
    expect(all[0].id).toBe("b");
  });

  it("العنوان من أول رسالة للمستخدم ومقطوع عند 48 حرف", () => {
    expect(titleFrom([msg("assistant", "أهلاً"), msg("user", "  إيه   هو JIT؟ ")])).toBe("إيه هو JIT؟");
    expect(titleFrom([msg("user", "x".repeat(80))])).toHaveLength(49);
    expect(titleFrom([msg("assistant", "بس")])).toBe("محادثة");
  });

  it("تغيير الاسم ومسح محادثة", () => {
    saveSession(session("a", [msg("user", "سؤال")]));
    renameSession("a", "  اسم جديد  ");
    expect(getSession("a")?.title).toBe("اسم جديد");
    deleteSession("a");
    expect(getSession("a")).toBeUndefined();
  });

  it("مسح الكل", () => {
    saveSession(session("a", [msg("user", "س")]));
    clearSessions();
    expect(listSessions()).toEqual([]);
  });

  it("الحد الأقصى بينزل الأقدم", () => {
    for (let i = 0; i < MAX_SESSIONS + 5; i++) {
      saveSession(session(`s${i}`, [msg("user", `سؤال ${i}`)]));
    }
    expect(listSessions()).toHaveLength(MAX_SESSIONS);
  });

  it("تنبيه القرب من الحد", () => {
    const many = Array.from({ length: WARN_AT }, (_, i) => session(`s${i}`, [msg("user", "س")]));
    expect(nearLimit(many)).toBe(true);
    expect(nearLimit(many.slice(0, 3))).toBe(false);
  });

  it("بيانات تالفة ما تكسرش التطبيق", () => {
    store.set("erp-vocab:chat-sessions", "{not json");
    expect(listSessions()).toEqual([]);
  });
});
