"use client";

// سجل محادثات المساعد: تخزين محلي على الجهاز فقط، بنفس نمط باقي بيانات التطبيق.
// كل محادثة بتحتفظ برسايلها وسياقها، والفتح بيكمّل من نفس النقطة.

import type { AssistantMessage } from "@/lib/assistant";

const KEY = "erp-vocab:chat-sessions";
export const MAX_SESSIONS = 30;
export const WARN_AT = 25;

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: AssistantMessage[];
}

function safeParse(raw: string | null): ChatSession[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is ChatSession =>
        Boolean(s) && typeof s.id === "string" && Array.isArray(s.messages) && typeof s.updatedAt === "number"
    );
  } catch {
    return [];
  }
}

/** كل المحادثات، الأحدث تعديلًا فوق. */
export function listSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  return safeParse(window.localStorage.getItem(KEY)).sort((a, b) => b.updatedAt - a.updatedAt);
}

function write(sessions: ChatSession[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, MAX_SESSIONS)));
  } catch {
    // التخزين ممتلئ أو غير متاح
  }
}

/** عنوان قصير من أول رسالة للمستخدم. */
export function titleFrom(messages: AssistantMessage[]): string {
  const first = messages.find((m) => m.role === "user" && m.content.trim());
  const text = (first?.content ?? "").trim().replace(/\s+/g, " ");
  if (!text) return "محادثة";
  return text.length > 48 ? `${text.slice(0, 48)}…` : text;
}

export function newSessionId(): string {
  return `cs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** حفظ/تحديث محادثة (بتتحفظ تلقائيًا لما تتغيّر). */
export function saveSession(session: ChatSession): ChatSession[] {
  const all = listSessions().filter((s) => s.id !== session.id);
  const next = [{ ...session, updatedAt: Date.now() }, ...all].slice(0, MAX_SESSIONS);
  write(next);
  return next;
}

export function getSession(id: string): ChatSession | undefined {
  return listSessions().find((s) => s.id === id);
}

export function renameSession(id: string, title: string): ChatSession[] {
  const clean = title.trim().slice(0, 60);
  const all = listSessions().map((s) => (s.id === id ? { ...s, title: clean || s.title } : s));
  write(all);
  return all;
}

export function deleteSession(id: string): ChatSession[] {
  const all = listSessions().filter((s) => s.id !== id);
  write(all);
  return all;
}

export function clearSessions(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // التخزين غير متاح
  }
}

/** هل قرّبنا من الحد الأقصى؟ */
export function nearLimit(sessions: ChatSession[]): boolean {
  return sessions.length >= WARN_AT;
}
