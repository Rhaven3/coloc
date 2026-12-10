import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  base64UrlToBytes,
  getDeviceSubscription,
  isPushSupported,
  notificationPermission,
  requestNotificationPermission,
  subscribeDevice,
  toDeviceSubscription,
} from "#/features/notification/push-device.ts";
import { serviceWorkerRegistration } from "#/lib/service-worker.ts";

vi.mock("#/lib/service-worker.ts", () => ({ serviceWorkerRegistration: vi.fn() }));

const SERVER_KEY = "AQID"; // octets 1, 2, 3
const OTHER_KEY = "BAUG"; // octets 4, 5, 6

function fakeSubscription(key: string) {
  return {
    options: { applicationServerKey: base64UrlToBytes(key).buffer },
    unsubscribe: vi.fn(async () => true),
    toJSON: () => ({ endpoint: "https://push.example/abc", keys: { p256dh: "BDgJb8", auth: "d207Tu" } }),
  } as unknown as PushSubscription;
}

function withRegistration(existing: PushSubscription | null) {
  const created = fakeSubscription(SERVER_KEY);
  const pushManager = {
    getSubscription: vi.fn(async () => existing),
    subscribe: vi.fn(async () => created),
  };
  const registration = { pushManager } as unknown as ServiceWorkerRegistration;
  vi.mocked(serviceWorkerRegistration).mockResolvedValue(registration);
  Object.defineProperty(navigator, "serviceWorker", {
    value: { ready: Promise.resolve(registration) },
    configurable: true,
  });
  return { pushManager, created };
}

describe("waiting for an active service worker", () => {
  it("subscribes only once the service worker is active, not while it is still installing", async () => {
    const { pushManager, created } = withRegistration(null);
    // register() se résout avant l'activation : ce pushManager-là refuserait l'abonnement.
    const installing = {
      pushManager: {
        getSubscription: vi.fn(async () => null),
        subscribe: vi.fn(async () => Promise.reject(new Error("no active Service Worker"))),
      },
    } as unknown as ServiceWorkerRegistration;
    vi.mocked(serviceWorkerRegistration).mockResolvedValue(installing);

    await expect(subscribeDevice(SERVER_KEY)).resolves.toBe(created);
    expect(pushManager.subscribe).toHaveBeenCalled();
  });
});

describe("base64UrlToBytes", () => {
  it("decodes a base64url VAPID key, without padding", () => {
    expect([...base64UrlToBytes("AQID")]).toEqual([1, 2, 3]);
    expect([...base64UrlToBytes("-_8")]).toEqual([0xfb, 0xff]);
  });
});

describe("getDeviceSubscription", () => {
  it("returns the browser's current subscription", async () => {
    const existing = fakeSubscription(SERVER_KEY);
    withRegistration(existing);

    await expect(getDeviceSubscription()).resolves.toBe(existing);
  });

  it("returns nothing when the service worker could not be registered", async () => {
    vi.mocked(serviceWorkerRegistration).mockResolvedValue(undefined);

    await expect(getDeviceSubscription()).resolves.toBeNull();
  });
});

describe("subscribeDevice", () => {
  it("subscribes with the server key, for visible notifications only", async () => {
    const { pushManager, created } = withRegistration(null);

    await expect(subscribeDevice(SERVER_KEY)).resolves.toBe(created);
    expect(pushManager.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(SERVER_KEY),
    });
  });

  it("reuses a subscription made with the same server key", async () => {
    const existing = fakeSubscription(SERVER_KEY);
    const { pushManager } = withRegistration(existing);

    await expect(subscribeDevice(SERVER_KEY)).resolves.toBe(existing);
    expect(pushManager.subscribe).not.toHaveBeenCalled();
  });

  it("replaces a subscription made with another server key", async () => {
    const existing = fakeSubscription(OTHER_KEY);
    const { pushManager, created } = withRegistration(existing);

    await expect(subscribeDevice(SERVER_KEY)).resolves.toBe(created);
    expect(existing.unsubscribe).toHaveBeenCalled();
    expect(pushManager.subscribe).toHaveBeenCalled();
  });

  it("fails when the service worker could not be registered", async () => {
    vi.mocked(serviceWorkerRegistration).mockResolvedValue(undefined);

    await expect(subscribeDevice(SERVER_KEY)).rejects.toThrow();
  });
});

describe("toDeviceSubscription", () => {
  it("keeps the endpoint and the keys the API needs", () => {
    expect(toDeviceSubscription(fakeSubscription(SERVER_KEY))).toEqual({
      endpoint: "https://push.example/abc",
      keys: { p256dh: "BDgJb8", auth: "d207Tu" },
    });
  });
});

describe("browser support and permission", () => {
  beforeEach(() => {
    Object.defineProperty(navigator, "serviceWorker", { value: {}, configurable: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "serviceWorker");
  });

  it("is not supported without the Push API", () => {
    vi.stubGlobal("Notification", { permission: "default" });

    expect(isPushSupported()).toBe(false);
  });

  it("is supported with service workers, the Push API and notifications", () => {
    vi.stubGlobal("PushManager", class {});
    vi.stubGlobal("Notification", { permission: "default" });

    expect(isPushSupported()).toBe(true);
  });

  it("reads and asks for the notification permission", async () => {
    const requestPermission = vi.fn(async () => "granted");
    vi.stubGlobal("Notification", { permission: "denied", requestPermission });

    expect(notificationPermission()).toBe("denied");
    await expect(requestNotificationPermission()).resolves.toBe("granted");
  });
});
