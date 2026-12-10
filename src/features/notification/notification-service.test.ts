import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it, vi } from "vitest";
import { apiClient } from "#/api-client.ts";
import {
  isNotSubscribed,
  isUnknownRoommate,
  notificationService,
} from "#/features/notification/notification-service.ts";

const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "BDgJb8", auth: "d207Tu" },
};

function httpError(status: number) {
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, {
    status,
    statusText: "",
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

describe("notificationService", () => {
  it("gets the server's VAPID public key", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { publicKey: "BK7fmC" } });

    await expect(notificationService.getVapidPublicKey()).resolves.toBe("BK7fmC");
    expect(get).toHaveBeenCalledWith("/notifications/vapid-public-key");
  });

  it("returns no key when the server has no VAPID keys (503)", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue(httpError(503));

    await expect(notificationService.getVapidPublicKey()).resolves.toBeNull();
  });

  it("lets other errors through", async () => {
    const error = httpError(500);
    vi.spyOn(apiClient, "get").mockRejectedValue(error);

    await expect(notificationService.getVapidPublicKey()).rejects.toBe(error);
  });

  it("subscribes the device for a roommate", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: {} });

    await notificationService.subscribe(2, subscription);

    expect(post).toHaveBeenCalledWith("/push-subscriptions", { roommateId: 2, ...subscription });
  });

  it("unsubscribes the device by its endpoint", async () => {
    const remove = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: undefined });

    await notificationService.unsubscribe(subscription.endpoint);

    expect(remove).toHaveBeenCalledWith("/push-subscriptions", { params: { endpoint: subscription.endpoint } });
  });

  it("sends a test notification to the device", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: undefined });

    await notificationService.sendTest(subscription.endpoint);

    expect(post).toHaveBeenCalledWith("/push-subscriptions/test", { endpoint: subscription.endpoint });
  });
});

describe("API errors", () => {
  it("recognises an unknown roommate (422)", () => {
    expect(isUnknownRoommate(httpError(422))).toBe(true);
    expect(isUnknownRoommate(httpError(404))).toBe(false);
    expect(isUnknownRoommate(new Error("network"))).toBe(false);
  });

  it("recognises a device the API does not know (404)", () => {
    expect(isNotSubscribed(httpError(404))).toBe(true);
    expect(isNotSubscribed(httpError(422))).toBe(false);
    expect(isNotSubscribed(new Error("network"))).toBe(false);
  });
});
