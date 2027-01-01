import { describe, it, expect } from "vitest";
import { assistantRespond, assistantReply } from "@/lib/assistantEngine";

describe("assistantRespond", () => {
  it("returns empty text for blank input", () => {
    expect(assistantRespond("").text).toBe("");
  });

  it("explains a known word and offers it for SRS rating", () => {
    const r = assistantRespond("Explain invoice");
    expect(r.text.toLowerCase()).toContain("invoice");
    expect(r.wordIds).toHaveLength(1);
  });

  it("says the AI assistant is off instead of 'word not found' when AI is not configured", () => {
    const r = assistantRespond("اشرح xyzzyterm", { aiEnabled: false });
    expect(r.text).toContain("المساعد الذكي مش مفعّل");
    expect(r.text).not.toContain("لم أجد هذه الكلمة");
    expect(r.options?.[0]?.value).toBe("settings:open");
  });

  it("keeps the plain not-found wording when AI is configured", () => {
    const r = assistantRespond("اشرح xyzzyterm", { aiEnabled: true });
    expect(r.text).toContain("لم أجد هذه الكلمة");
  });

  it("uses the AI-off reply for unmatched general questions too", () => {
    const en = assistantRespond("zzz qqq unrelated", { aiEnabled: false });
    expect(en.text).toContain("isn't activated");
  });

  it("corrects a sentence with a common mistake", () => {
    const r = assistantRespond("Correct: I have informations");
    expect(r.text).toContain("information");
  });

  it("returns a professional email template for a matching topic", () => {
    const r = assistantRespond("Write an approval email");
    expect(r.text.toLowerCase()).toContain("subject");
    expect(r.text.toLowerCase()).toContain("approval");
  });

  it("offers interview practice", () => {
    const r = assistantRespond("Interview practice");
    expect(r.text.toLowerCase()).toContain("interview");
  });

  it("returns a random word for practice", () => {
    const r = assistantRespond("Random word");
    expect(r.wordIds).toHaveLength(1);
  });

  it("always suggests follow-up chips", () => {
    const r = assistantRespond("hello there");
    expect(r.chips && r.chips.length).toBeGreaterThan(0);
  });

  it("greets back in Arabic", () => {
    expect(assistantRespond("مرحبا").text).toContain("مرحبًا");
  });

  it("responds to the Islamic greeting", () => {
    expect(assistantRespond("السلام عليكم").text).toContain("وعليكم السلام");
  });

  it("greets back in English", () => {
    expect(assistantRespond("hello").text.toLowerCase()).toContain("hello");
  });

  it("assistantReply returns the plain text", () => {
    expect(assistantReply("Explain invoice")).toBe(assistantRespond("Explain invoice").text);
  });

  it("asks for the user's role on a client-conversation request (Arabic)", () => {
    const r = assistantRespond("طريقة اجراء محادثة مع عميل");
    expect(r.options && r.options.length).toBeGreaterThan(0);
    expect(r.options!.some((o) => o.value === "role:accountant")).toBe(true);
    expect(r.text).toContain("دورك");
  });

  it("asks for the role in English too", () => {
    const r = assistantRespond("conversation with a client");
    expect(r.text.toLowerCase()).toContain("role");
    expect(r.options!.some((o) => o.value === "role:sales")).toBe(true);
  });

  it("tailors a client conversation to a role detected in the message", () => {
    const r = assistantRespond("محادثة مع عميل شكاوى");
    expect(r.text.length).toBeGreaterThan(0);
    expect(r.options && r.options.length).toBeGreaterThan(0);
  });

  it("confirms a role selection", () => {
    const r = assistantRespond("role:accountant");
    expect(r.text.toLowerCase()).toContain("accountant");
  });

  it("asks for a career path before interview practice when none is set", () => {
    const r = assistantRespond("Interview practice");
    expect(r.options?.some((o) => o.value === "path:implementer")).toBe(true);
  });

  it("uses the selected career path for interview practice", () => {
    const r = assistantRespond("Interview practice", { pathId: "technical-support" });
    expect(r.text).toContain("Technical Support");
  });

  it("sets the career path from a path: option", () => {
    const r = assistantRespond("path:implementer");
    expect(r.text).toContain("Implementer");
  });

  it("falls back to a local app-data answer when nothing else matches", () => {
    const r = assistantRespond("المطابقة الثلاثية");
    expect(r.text).toContain("بيانات التطبيق");
  });
});
