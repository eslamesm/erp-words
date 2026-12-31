import { describe, expect, it } from "vitest";
import { WORDS } from "@/data/words";

const LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
const count = (lvl: string) => WORDS.filter((w) => w.level === lvl).length;

describe("توزيع المستويات بعد إعادة التوزيع", () => {
  it("المجموع ثابت ولا كلمة ضاعت", () => {
    expect(WORDS.length).toBe(433);
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(433);
  });

  it("كل مستوى فيه كلمات كفاية، والمسار يبدأ فعلاً من A1", () => {
    for (const lvl of LEVELS) expect(count(lvl), lvl).toBeGreaterThan(25);
    expect(count("A1")).toBeGreaterThanOrEqual(60);
  });

  const lowest = (en: string) =>
    WORDS.filter((w) => w.english.toLowerCase() === en)
      .map((w) => w.level)
      .sort((a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b))[0];

  it("كلمات اليوم الأول في A1/A2", () => {
    for (const en of ["invoice", "tax", "total", "save", "exchange rate", "batch"]) {
      expect(["A1", "A2"], en).toContain(lowest(en));
    }
    for (const en of ["vendor / supplier", "purchase order (po)", "master data"]) {
      expect(lowest(en), en).toBe("A2");
    }
  });

  it("مفاهيم المحاسبة الثقيلة في B2/C1", () => {
    for (const en of ["accrual", "depreciation", "general ledger", "accumulated depreciation", "reconciliation", "trial balance"]) {
      expect(["B2", "C1"], en).toContain(lowest(en));
    }
  });

  it("مفيش مصطلحات واجهة بسيطة محشورة في C1", () => {
    for (const w of WORDS) {
      if (w.level === "C1") expect(w.english.split(/\s+/).length, w.english).toBeLessThanOrEqual(4);
    }
  });
});
