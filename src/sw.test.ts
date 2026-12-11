// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// public/sw.js est servi tel quel, sans bundling : on l'évalue avec un `self` factice pour tester ses gestionnaires.
const source = readFileSync(resolve("public/sw.js"), "utf8");
const origin = "https://coloc.example";

type Handler = (event: FakeEvent) => void;
interface FakeEvent {
  waitUntil: (promise: Promise<unknown>) => void;
  [key: string]: unknown;
}

function loadServiceWorker(windows: { url: string }[] = []) {
  const handlers = new Map<string, Handler>();
  const clientWindows = windows.map((window) => ({
    ...window,
    focus: vi.fn(async function (this: unknown) {
      return this;
    }),
    navigate: vi.fn(async function (this: unknown) {
      return this;
    }),
  }));
  const self = {
    location: { origin },
    skipWaiting: vi.fn(async () => undefined),
    addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
    registration: { showNotification: vi.fn(async () => undefined) },
    clients: {
      matchAll: vi.fn(async () => clientWindows),
      openWindow: vi.fn(async () => null),
      claim: vi.fn(async () => undefined),
    },
  };
  new Function("self", source)(self);

  async function dispatch(type: string, fields: Record<string, unknown>) {
    const pending: Promise<unknown>[] = [];
    handlers.get(type)?.({ ...fields, waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
  }

  return { self, clientWindows, dispatch };
}

const pushData = (payload: unknown) => ({
  json: () => (typeof payload === "string" ? JSON.parse(payload) : payload),
});

describe("push", () => {
  let sw: ReturnType<typeof loadServiceWorker>;
  beforeEach(() => {
    sw = loadServiceWorker();
  });

  it("shows the notification sent by the API", async () => {
    await sw.dispatch("push", {
      data: pushData({ title: "Tâches assignées", body: "Poubelles", url: "/tasks", tag: "tasks-assigned" }),
    });

    expect(sw.self.registration.showNotification).toHaveBeenCalledWith("Tâches assignées", {
      body: "Poubelles",
      tag: "tasks-assigned",
      renotify: true,
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      data: { url: "/tasks" },
    });
  });

  // Le navigateur convertirait null en texte « null » : affiché comme texte, ou tag commun à toutes ces notifications.
  it.each([null, 42, { text: "Poubelles" }])("leaves out a body or a tag that is not text (%o)", async (value) => {
    await sw.dispatch("push", { data: pushData({ title: "Test", body: value, tag: value }) });

    const [, options] = sw.self.registration.showNotification.mock.calls[0] as unknown as [
      string,
      Record<string, unknown>,
    ];
    expect(options.body).toBeUndefined();
    expect(options.tag).toBeUndefined();
  });

  // Sans renotify, une notification qui remplace celle de même tag encore affichée arrive sans pop-up ni son.
  it("alerts again when it replaces a notification with the same tag", async () => {
    await sw.dispatch("push", { data: pushData({ title: "Test", tag: "test" }) });

    expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
      "Test",
      expect.objectContaining({ tag: "test", renotify: true }),
    );
  });

  // renotify sans tag fait échouer showNotification (TypeError) : la notification ne s'afficherait pas.
  it.each([undefined, null, 42])("does not ask to alert again without a tag (%o)", async (tag) => {
    await sw.dispatch("push", { data: pushData({ title: "Test", tag }) });

    const [, options] = sw.self.registration.showNotification.mock.calls[0] as unknown as [
      string,
      Record<string, unknown>,
    ];
    expect(options.renotify).toBe(false);
  });

  it("still shows a notification without payload", async () => {
    await sw.dispatch("push", { data: null });

    expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
      "Coloc",
      expect.objectContaining({ data: { url: "/" } }),
    );
  });

  it("still shows a notification when the payload is not JSON", async () => {
    await sw.dispatch("push", { data: pushData("not json") });

    expect(sw.self.registration.showNotification).toHaveBeenCalledWith("Coloc", expect.anything());
  });

  it.each([
    "https://evil.example/",
    "//evil.example/",
    "/\\evil.example/x",
    "/\t/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    42,
  ])("opens the home page instead of %s", async (url) => {
    await sw.dispatch("push", { data: pushData({ title: "Coloc", url }) });

    expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
      "Coloc",
      expect.objectContaining({ data: { url: "/" } }),
    );
  });
});

describe("updates", () => {
  it("activates a new version without waiting for every window to close", async () => {
    const sw = loadServiceWorker();
    await sw.dispatch("install", {});
    expect(sw.self.skipWaiting).toHaveBeenCalled();
  });

  it("takes control of the open windows once active", async () => {
    const sw = loadServiceWorker();
    await sw.dispatch("activate", {});
    expect(sw.self.clients.claim).toHaveBeenCalled();
  });
});

describe("push page", () => {
  it("keeps the query and hash of an app page", async () => {
    const sw = loadServiceWorker();
    await sw.dispatch("push", { data: pushData({ title: "Coloc", url: "/tasks?id=3#done" }) });
    expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
      "Coloc",
      expect.objectContaining({ data: { url: "/tasks?id=3#done" } }),
    );
  });
});

describe("notificationclick", () => {
  const click = (url: string) => ({ notification: { close: vi.fn(), data: { url } } });

  it("closes the notification", async () => {
    const sw = loadServiceWorker();
    const event = click("/tasks");
    await sw.dispatch("notificationclick", event);

    expect(event.notification.close).toHaveBeenCalled();
  });

  it("brings an open window to the page instead of opening a new one", async () => {
    const sw = loadServiceWorker([{ url: `${origin}/` }]);
    await sw.dispatch("notificationclick", click("/tasks"));

    expect(sw.clientWindows[0].navigate).toHaveBeenCalledWith("/tasks");
    expect(sw.clientWindows[0].focus).toHaveBeenCalled();
    expect(sw.clientWindows[0].navigate.mock.invocationCallOrder[0]).toBeLessThan(
      sw.clientWindows[0].focus.mock.invocationCallOrder[0],
    );
    expect(sw.self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("opens a window when the open tab cannot be redirected", async () => {
    const sw = loadServiceWorker([{ url: `${origin}/` }]);
    sw.clientWindows[0].navigate.mockRejectedValue(new TypeError("not controlled"));
    await sw.dispatch("notificationclick", click("/tasks"));

    // focus() aurait consommé la seule ouverture de fenêtre permise par le clic (Chromium)
    expect(sw.clientWindows[0].focus).not.toHaveBeenCalled();
    expect(sw.self.clients.openWindow).toHaveBeenCalledWith("/tasks");
  });

  it("ignores windows of other origins", async () => {
    const sw = loadServiceWorker([{ url: "https://other.example/" }]);
    await sw.dispatch("notificationclick", click("/tasks"));

    expect(sw.clientWindows[0].navigate).not.toHaveBeenCalled();
    expect(sw.self.clients.openWindow).toHaveBeenCalledWith("/tasks");
  });

  it("opens a window when the app is not open", async () => {
    const sw = loadServiceWorker();
    await sw.dispatch("notificationclick", click("/tasks"));

    expect(sw.self.clients.openWindow).toHaveBeenCalledWith("/tasks");
  });

  it("opens the home page when the notification has no page", async () => {
    const sw = loadServiceWorker();
    await sw.dispatch("notificationclick", { notification: { close: vi.fn(), data: null } });

    expect(sw.self.clients.openWindow).toHaveBeenCalledWith("/");
  });
});
