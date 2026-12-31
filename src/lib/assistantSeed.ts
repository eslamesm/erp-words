// سؤال جاهز بيتسلّم للمساعد الذكي لما المستخدم يدوس «اشرحلي الغلط» من شاشة الكتابة.
// بنخزنه في sessionStorage (بيفضل في نفس التاب) والمساعد بياخده ويمسحه أول ما يفتح.
export const ASSISTANT_SEED_KEY = "erp-vocab:assistantSeed";

export function seedAssistantQuestion(question: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ASSISTANT_SEED_KEY, question);
  } catch {
    // التخزين ممنوع — المساعد هيفتح عادي من غير سؤال جاهز.
  }
}

/** بيقرا السؤال الجاهز ويمسحه (عشان ما يتكررش كل مرة يفتح المساعد). */
export function takeAssistantSeed(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.sessionStorage.getItem(ASSISTANT_SEED_KEY);
    if (value) window.sessionStorage.removeItem(ASSISTANT_SEED_KEY);
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}
