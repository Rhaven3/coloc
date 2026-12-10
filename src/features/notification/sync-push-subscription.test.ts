import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { notificationService } from "#/features/notification/notification-service.ts";
import {
  clearNotifications,
  readNotifications,
  saveNotifications,
} from "#/features/notification/notification-storage.ts";
import { getDeviceSubscription, notificationPermission, subscribeDevice } from "#/features/notification/push-device.ts";
import { syncPushSubscription, waitForPushSync } from "#/features/notification/sync-push-subscription.ts";

vi.mock("#/features/notification/notification-service.ts", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  notificationService: { subscribe: vi.fn(), unsubscribe: vi.fn(), getVapidPublicKey: vi.fn(), sendTest: vi.fn() },
}));
vi.mock("#/features/notification/push-device.ts", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getDeviceSubscription: vi.fn(),
  subscribeDevice: vi.fn(),
  notificationPermission: vi.fn(),
}));

const stored = {
  roommateId: 2,
  publicKey: "BK7fmC",
  endpoint: "https://push.example/old",
  keys: { p256dh: "p256-old", auth: "auth-old" },
};

function browserSubscription(endpoint: string, p256dh = "p256-old", auth = "auth-old") {
  return {
    endpoint,
    unsubscribe: vi.fn(async () => true),
    toJSON: () => ({ endpoint, keys: { p256dh, auth } }),
  } as unknown as PushSubscription;
}

const subscribe = vi.mocked(notificationService.subscribe);
const unsubscribe = vi.mocked(notificationService.unsubscribe);

describe("syncPushSubscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(notificationPermission).mockReturnValue("granted");
    subscribe.mockResolvedValue(undefined);
    unsubscribe.mockResolvedValue(undefined);
  });

  it("does nothing when notifications were never enabled on this device", async () => {
    await syncPushSubscription();

    expect(getDeviceSubscription).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
  });

  it("makes no API call when the subscription has not changed", async () => {
    saveNotifications(stored);
    vi.mocked(getDeviceSubscription).mockResolvedValue(browserSubscription(stored.endpoint));

    await syncPushSubscription();

    expect(subscribe).not.toHaveBeenCalled();
    expect(unsubscribe).not.toHaveBeenCalled();
  });

  it("sends a subscription whose endpoint changed", async () => {
    saveNotifications(stored);
    vi.mocked(getDeviceSubscription).mockResolvedValue(browserSubscription("https://push.example/new"));

    await syncPushSubscription();

    expect(subscribe).toHaveBeenCalledWith(2, {
      endpoint: "https://push.example/new",
      keys: { p256dh: "p256-old", auth: "auth-old" },
    });
    expect(readNotifications()?.endpoint).toBe("https://push.example/new");
  });

  it("sends a subscription whose keys changed", async () => {
    saveNotifications(stored);
    vi.mocked(getDeviceSubscription).mockResolvedValue(browserSubscription(stored.endpoint, "p256-new", "auth-new"));

    await syncPushSubscription();

    expect(subscribe).toHaveBeenCalledWith(2, {
      endpoint: stored.endpoint,
      keys: { p256dh: "p256-new", auth: "auth-new" },
    });
    expect(readNotifications()?.keys).toEqual({ p256dh: "p256-new", auth: "auth-new" });
  });

  it("subscribes again with the stored key when the subscription disappeared", async () => {
    saveNotifications(stored);
    vi.mocked(getDeviceSubscription).mockResolvedValue(null);
    vi.mocked(subscribeDevice).mockResolvedValue(browserSubscription("https://push.example/again"));

    await syncPushSubscription();

    expect(subscribeDevice).toHaveBeenCalledWith("BK7fmC");
    expect(subscribe).toHaveBeenCalledWith(2, expect.objectContaining({ endpoint: "https://push.example/again" }));
    expect(readNotifications()?.endpoint).toBe("https://push.example/again");
  });

  it("unsubscribes the device from the API when the permission was taken back", async () => {
    saveNotifications(stored);
    vi.mocked(notificationPermission).mockReturnValue("denied");

    await syncPushSubscription();

    expect(unsubscribe).toHaveBeenCalledWith(stored.endpoint);
    expect(readNotifications()).toBeNull();
  });

  it("forgets the subscription when the roommate no longer exists", async () => {
    saveNotifications(stored);
    const current = browserSubscription("https://push.example/new");
    vi.mocked(getDeviceSubscription).mockResolvedValue(current);
    subscribe.mockRejectedValue(
      new AxiosError("Unprocessable", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 422,
        statusText: "",
        data: {},
        headers: {},
        config: { headers: new AxiosHeaders() },
      }),
    );

    await syncPushSubscription();

    expect(current.unsubscribe).toHaveBeenCalled();
    expect(readNotifications()).toBeNull();
  });

  it("does not bring back notifications disabled while its request was in flight", async () => {
    saveNotifications(stored);
    vi.mocked(getDeviceSubscription).mockResolvedValue(browserSubscription("https://push.example/new"));
    subscribe.mockImplementation(async () => {
      clearNotifications(); // « Désactiver » dans la fenêtre pendant la requête
    });

    await syncPushSubscription();

    expect(readNotifications()).toBeNull();
  });

  it("lets the dialog wait for a sync in progress", async () => {
    saveNotifications(stored);
    vi.mocked(getDeviceSubscription).mockResolvedValue(browserSubscription("https://push.example/new"));
    let finishRequest = () => {};
    subscribe.mockImplementation(() => new Promise<void>((resolve) => (finishRequest = resolve)));
    let waited = false;

    const sync = syncPushSubscription();
    const waiting = waitForPushSync().then(() => (waited = true));
    await vi.waitFor(() => expect(subscribe).toHaveBeenCalled());
    expect(waited).toBe(false);

    finishRequest();
    await Promise.all([sync, waiting]);
    expect(waited).toBe(true);
  });

  it("logs a network error and keeps the subscription for the next opening", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    saveNotifications(stored);
    vi.mocked(getDeviceSubscription).mockResolvedValue(browserSubscription("https://push.example/new"));
    subscribe.mockRejectedValue(new Error("Network Error"));

    await expect(syncPushSubscription()).resolves.toBeUndefined();

    expect(log).toHaveBeenCalled();
    expect(readNotifications()).toEqual(stored);
  });
});
