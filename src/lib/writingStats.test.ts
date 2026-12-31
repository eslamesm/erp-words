import { describe, expect, it } from "vitest";
import { summariseWriting, type WritingAttempt } from "./writingStats";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-31T20:00:00").getTime();

function a(ts: number, verdict: WritingAttempt["verdict"], kind: WritingAttempt["kind"] = "term", words = 0): WritingAttempt {
  return { ts, verdict, kind, words };
}

describe("إحصائيات الكتابة", () => {
  it("بتحسب الإجمالي والدقة", () => {
    const s = summariseWriting(
      [a(now, "correct"), a(now - 1000, "correct"), a(now - 2000, "close"), a(now - 3000, "wrong")],
      now
    );
    expect(s.total).toBe(4);
    expect(s.correct).toBe(2);
    expect(s.close).toBe(1);
    expect(s.wrong).toBe(1);
    expect(s.accuracy).toBe(50);
  });

  it("بتفصل الأنواع وتجمع الكلمات المكتوبة", () => {
    const s = summariseWriting(
      [a(now, "correct", "free", 25), a(now - 1, "close", "translate", 9), a(now - 2, "correct", "term")],
      now
    );
    expect(s.byKind.free).toBe(1);
    expect(s.byKind.translate).toBe(1);
    expect(s.byKind.term).toBe(1);
    expect(s.words).toBe(34);
  });

  it("بتحسب الستريك لما يكتب أيام ورا بعض", () => {
    const s = summariseWriting([a(now, "correct"), a(now - DAY, "correct"), a(now - 2 * DAY, "correct")], now);
    expect(s.streak).toBe(3);
    expect(s.days).toBe(3);
  });

  it("الستريك بيفضل شغال لو آخر كتابة إمبارح", () => {
    const s = summariseWriting([a(now - DAY, "correct"), a(now - 2 * DAY, "correct")], now);
    expect(s.streak).toBe(2);
  });

  it("الستريك بيقف عند اليوم الناقص", () => {
    const s = summariseWriting([a(now, "correct"), a(now - 3 * DAY, "correct")], now);
    expect(s.streak).toBe(1);
  });

  it("بترجع أصفار لو مفيش محاولات", () => {
    const s = summariseWriting([], now);
    expect(s.total).toBe(0);
    expect(s.accuracy).toBe(0);
    expect(s.streak).toBe(0);
    expect(s.words).toBe(0);
  });

  it("بتعد محاولات آخر ٧ أيام", () => {
    const s = summariseWriting([a(now, "correct"), a(now - 3 * DAY, "correct"), a(now - 10 * DAY, "correct")], now);
    expect(s.last7).toBe(2);
  });
});
