import { describe, expect, it, vi } from "vitest";
import { registerServiceWorker, serviceWorkerRegistration } from "#/lib/service-worker.ts";

const registration = { scope: "/" } as ServiceWorkerRegistration;

const fakeContainer = (register = vi.fn(async () => registration)) =>
  ({ register }) as unknown as ServiceWorkerContainer;

describe("registerServiceWorker", () => {
  it("registers the service worker on the whole site", async () => {
    const container = fakeContainer();

    await expect(registerServiceWorker({ demo: false, container })).resolves.toBe(registration);
    expect(container.register).toHaveBeenCalledWith("/sw.js", { scope: "/" });
  });

  it("does not register it in the demo, where MSW owns the service worker", async () => {
    const container = fakeContainer();

    await expect(registerServiceWorker({ demo: true, container })).resolves.toBeUndefined();
    expect(container.register).not.toHaveBeenCalled();
  });

  it("does nothing in a browser without service workers", async () => {
    await expect(registerServiceWorker({ demo: false, container: undefined })).resolves.toBeUndefined();
  });

  it("logs a failed registration instead of breaking the page", async () => {
    const error = new Error("blocked");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(
      registerServiceWorker({ demo: false, container: fakeContainer(vi.fn(async () => Promise.reject(error))) }),
    ).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith(expect.any(String), error);
  });

  it("exposes the last registration to later callers", async () => {
    void registerServiceWorker({ demo: false, container: fakeContainer() });

    await expect(serviceWorkerRegistration()).resolves.toBe(registration);
  });
});
