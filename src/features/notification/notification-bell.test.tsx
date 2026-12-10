import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotificationBell from "#/features/notification/notification-bell.tsx";
import { saveNotifications } from "#/features/notification/notification-storage.ts";

vi.mock("#/features/notification/notification-settings.tsx", () => ({
  default: ({ roommates }: { roommates: unknown[] }) => <p>Réglages pour {roommates.length} colocataires</p>,
}));

const roommates = [{ id: 1, name: "Milo", initial: "M", color: "joya" }];

describe("NotificationBell", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows notifications as off on a device that never enabled them", () => {
    render(<NotificationBell roommates={roommates} />);

    expect(screen.getByRole("button", { name: "Notifications" })).toHaveAttribute("data-enabled", "false");
  });

  it("follows the device's state as soon as it changes", () => {
    render(<NotificationBell roommates={roommates} />);

    act(() =>
      saveNotifications({
        roommateId: 1,
        publicKey: "KEY",
        endpoint: "https://push.example/abc",
        keys: { p256dh: "p256", auth: "auth" },
      }),
    );

    expect(screen.getByRole("button", { name: "Notifications" })).toHaveAttribute("data-enabled", "true");
  });

  it("opens the notification settings", async () => {
    render(<NotificationBell roommates={roommates} />);

    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));

    expect(screen.getByRole("dialog", { name: "Notifications" })).toHaveTextContent("Réglages pour 1 colocataires");
  });
});
