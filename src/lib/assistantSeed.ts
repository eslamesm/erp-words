// سؤال جاهز بيتسلّم للمساعد الذكي لما المستخدم يدوس «اشرحلي الغلط» من شاشة الكتابة.
// بنخزنه في sessionStorage (بيفضل في نفس التاب) والمساعد بياخده ويمسحه أول ما يفتح.
// مع السؤال بنبعت سياق التمرين (اللي كتبه، الصح، نوع التمرين) عشان الرد يبقى على الغلط نفسه.
import type { CoachContext } from "@/lib/writingCoach";

export const ASSISTANT_SEED_KEY = "erp-vocab:assistantSeed";

export interface AssistantSeed {
  q: string;
  ctx?: CoachContext;
}

export function seedAssistantQuestion(question: string, ctx?: CoachContext): void {
  if (typeof window === "undefined") return;
  try {
    const seed: AssistantSeed = ctx ? { q: question, ctx } : { q: question };
    window.sessionStorage.setItem(ASSISTANT_SEED_KEY, JSON.stringify(seed));
  } catch {
    // التخزين ممنوع — المساعد هيفتح عادي من غير سؤال جاهز.
  }
}

/** بيقرا السؤال الجاهز ويمسحه (عشان ما يتكررش كل مرة يفتح المساعد). */
export function takeAssistantSeed(): AssistantSeed | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ASSISTANT_SEED_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(ASSISTANT_SEED_KEY);
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("{")) {
      const parsed = JSON.parse(trimmed) as AssistantSeed;
      if (parsed && typeof parsed.q === "string" && parsed.q.trim()) {
        return { q: parsed.q.trim(), ctx: parsed.ctx };
      }
      return null;
    }
    return { q: trimmed };
  } catch {
    return null;
  }
}
