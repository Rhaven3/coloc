import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearNotifications,
  readNotifications,
  saveNotifications,
  useNotificationsEnabled,
} from "#/features/notification/notification-storage.ts";

const stored = {
  roommateId: 2,
  publicKey: "BK7fmC",
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "BDgJb8", auth: "d207Tu" },
};

describe("notification storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("remembers what was sent to the API", () => {
    saveNotifications(stored);

    expect(readNotifications()).toEqual(stored);
  });

  it("forgets it when notifications are disabled", () => {
    saveNotifications(stored);
    clearNotifications();

    expect(readNotifications()).toBeNull();
  });

  it("ignores an unreadable value", () => {
    localStorage.setItem("coloc.notifications", "{pas du json");

    expect(readNotifications()).toBeNull();
  });

  it("ignores a value with the wrong shape", () => {
    localStorage.setItem("coloc.notifications", JSON.stringify({ roommateId: 2 }));

    expect(readNotifications()).toBeNull();
  });

  it("does not break when the storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(readNotifications()).toBeNull();
    expect(() => saveNotifications(stored)).not.toThrow();
    expect(() => clearNotifications()).not.toThrow();
  });

  it("tells the header whether notifications are on, as soon as it changes", () => {
    const { result } = renderHook(() => useNotificationsEnabled());
    expect(result.current).toBe(false);

    act(() => saveNotifications(stored));
    expect(result.current).toBe(true);

    act(() => clearNotifications());
    expect(result.current).toBe(false);
  });
});
