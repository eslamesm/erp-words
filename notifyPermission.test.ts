import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyState, requestNotifyPermission, systemNotificationAvailable } from "./notifyPermission";

function mock(permission: NotificationPermission, request?: () => Promise<NotificationPermission>) {
  vi.stubGlobal("window", {
    Notification: { permission, requestPermission: request ?? (async () => permission) },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("حالة إذن الإشعارات", () => {
  it("بترجّع unsupported لو المتصفح مش فيه Notification", () => {
    vi.stubGlobal("window", {});
    expect(notifyState()).toBe("unsupported");
    expect(systemNotificationAvailable("unsupported")).toBe(false);
  });

  it("بتقرأ الحالة الحالية زي ما هي", () => {
    mock("granted");
    expect(notifyState()).toBe("granted");
    expect(systemNotificationAvailable("granted")).toBe(true);
    mock("denied");
    expect(notifyState()).toBe("denied");
    expect(systemNotificationAvailable("denied")).toBe(false);
  });

  it("بتطلب الإذن لما يكون default وبترجّع النتيجة", async () => {
    mock("default", async () => "granted");
    await expect(requestNotifyPermission()).resolves.toBe("granted");
  });

  it("مش بتطلب تاني لو الإذن اتحسم", async () => {
    const request = vi.fn(async () => "granted" as NotificationPermission);
    mock("denied", request);
    await expect(requestNotifyPermission()).resolves.toBe("denied");
    expect(request).not.toHaveBeenCalled();
  });

  it("لو المستخدم رفض في الطلب بترجّع denied", async () => {
    mock("default", async () => "denied");
    await expect(requestNotifyPermission()).resolves.toBe("denied");
  });
});
