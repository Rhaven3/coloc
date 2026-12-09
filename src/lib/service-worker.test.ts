import { describe, expect, it, vi } from "vitest";
import { registerServiceWorker } from "#/lib/service-worker.ts";

const fakeContainer = (register = vi.fn(async () => ({}))) => ({ register }) as unknown as ServiceWorkerContainer;

describe("registerServiceWorker", () => {
  it("registers the service worker on the whole site", () => {
    const container = fakeContainer();
    registerServiceWorker({ demo: false, container });

    expect(container.register).toHaveBeenCalledWith("/sw.js", { scope: "/" });
  });

  it("does not register it in the demo, where MSW owns the service worker", () => {
    const container = fakeContainer();
    registerServiceWorker({ demo: true, container });

    expect(container.register).not.toHaveBeenCalled();
  });

  it("does nothing in a browser without service workers", () => {
    expect(() => registerServiceWorker({ demo: false, container: undefined })).not.toThrow();
  });

  it("logs a failed registration instead of breaking the page", async () => {
    const error = new Error("blocked");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    registerServiceWorker({ demo: false, container: fakeContainer(vi.fn(async () => Promise.reject(error))) });

    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(expect.any(String), error));
  });
});
