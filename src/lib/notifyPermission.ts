// حالة إذن الإشعارات الحقيقية في المتصفح — عشان الإعدادات ما توعدش بإشعار مش هيتنفّذ.
export type NotifyState = "unsupported" | "granted" | "denied" | "default";

type NotifyLike = { permission: NotificationPermission; requestPermission: () => Promise<NotificationPermission> };

function api(): NotifyLike | null {
  if (typeof window === "undefined") return null;
  const n = (window as unknown as { Notification?: NotifyLike }).Notification;
  return n && typeof n.permission === "string" ? n : null;
}

export function notifyState(): NotifyState {
  const n = api();
  if (!n) return "unsupported";
  if (n.permission === "granted" || n.permission === "denied" || n.permission === "default") return n.permission;
  return "default";
}

/** بيطلب الإذن لو لسه ما اتطلبش، وبيرجّع الحالة النهائية (مش الحالة المبدئية). */
export async function requestNotifyPermission(): Promise<NotifyState> {
  const n = api();
  if (!n) return "unsupported";
  if (n.permission !== "default") return notifyState();
  try {
    const result = await n.requestPermission();
    if (result === "granted" || result === "denied") return result;
    return "default";
  } catch {
    return notifyState();
  }
}

/** التنبيه جوه التطبيق شغال في كل الحالات؛ ده اللي بيتأثر بالإذن. */
export function systemNotificationAvailable(state: NotifyState): boolean {
  return state === "granted";
}
