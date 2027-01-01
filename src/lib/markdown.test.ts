import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown } from "@/lib/markdown";

describe("parseInline", () => {
  it("يفصل العريض عن النص", () => {
    expect(parseInline("قبل **JIT** بعد")).toEqual([
      { kind: "text", value: "قبل " },
      { kind: "bold", value: "JIT" },
      { kind: "text", value: " بعد" },
    ]);
  });

  it("الكود المائل والكود السطري", () => {
    expect(parseInline("`npm ci` و *ملاحظة*")).toEqual([
      { kind: "code", value: "npm ci" },
      { kind: "text", value: " و " },
      { kind: "italic", value: "ملاحظة" },
    ]);
  });

  it("علامة مش مكتملة تفضل نص عادي", () => {
    expect(parseInline("سعر 5 * 3 = 15")).toEqual([{ kind: "text", value: "سعر 5 * 3 = 15" }]);
    expect(parseInline("**مفتوح")).toEqual([{ kind: "text", value: "**مفتوح" }]);
  });
});

describe("parseMarkdown", () => {
  it("عناوين بثلاث مستويات", () => {
    const b = parseMarkdown("# عنوان\n## فرعي\n### أصغر");
    expect(b.map((x) => x.kind)).toEqual(["heading", "heading", "heading"]);
    expect(b.map((x) => (x.kind === "heading" ? x.level : 0))).toEqual([1, 2, 3]);
  });

  it("قوايم نقط ومرقّمة منفصلة", () => {
    const b = parseMarkdown("- أول\n- تاني\n\n1. واحد\n2. اتنين");
    expect(b).toHaveLength(2);
    expect(b[0]).toMatchObject({ kind: "list", ordered: false });
    expect(b[1]).toMatchObject({ kind: "list", ordered: true });
  });

  it("سطور متتالية فقرة واحدة، والسطر الفاضي يفصل", () => {
    const b = parseMarkdown("سطر أول\nسطر تاني\n\nفقرة تانية");
    expect(b).toHaveLength(2);
    expect(b[0]).toMatchObject({ kind: "paragraph" });
  });

  it("نص مختلط عربي/إنجليزي بيفضل زي ما هو", () => {
    const b = parseMarkdown("الـ **JIT** معناه Just-In-Time");
    expect(b[0].kind).toBe("paragraph");
    if (b[0].kind === "paragraph") {
      expect(b[0].inline.some((i) => i.kind === "bold" && i.value === "JIT")).toBe(true);
    }
  });

  it("نص فاضي مايكسرش", () => {
    expect(parseMarkdown("")).toEqual([]);
  });
});
