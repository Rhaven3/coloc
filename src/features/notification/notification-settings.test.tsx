import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotificationSettings from "#/features/notification/notification-settings.tsx";
import { notificationService } from "#/features/notification/notification-service.ts";
import { readNotifications, saveNotifications } from "#/features/notification/notification-storage.ts";
import {
  getDeviceSubscription,
  isPushSupported,
  notificationPermission,
  requestNotificationPermission,
  subscribeDevice,
} from "#/features/notification/push-device.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";
import { waitForPushSync } from "#/features/notification/sync-push-subscription.ts";

vi.mock("#/features/notification/notification-service.ts", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  notificationService: { getVapidPublicKey: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn(), sendTest: vi.fn() },
}));
vi.mock("#/features/notification/sync-push-subscription.ts", () => ({ waitForPushSync: vi.fn() }));
vi.mock("#/features/notification/push-device.ts", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  isPushSupported: vi.fn(),
  notificationPermission: vi.fn(),
  requestNotificationPermission: vi.fn(),
  getDeviceSubscription: vi.fn(),
  subscribeDevice: vi.fn(),
}));

const roommates: Roommate[] = [
  { id: 1, name: "Milo", initial: "M", color: "joya" },
  { id: 2, name: "Nova", initial: "N", color: "nova" },
];
const iPhone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const ENDPOINT = "https://push.example/abc";

function browserSubscription(endpoint = ENDPOINT) {
  return {
    endpoint,
    unsubscribe: vi.fn(async () => true),
    toJSON: () => ({ endpoint, keys: { p256dh: "p256", auth: "auth" } }),
  } as unknown as PushSubscription;
}

function httpError(status: number) {
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, {
    status,
    statusText: "",
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

const service = vi.mocked(notificationService);

/** L'appareil est déjà abonné pour Nova. */
function alreadyEnabled(subscription = browserSubscription()) {
  saveNotifications({ roommateId: 2, publicKey: "KEY", endpoint: ENDPOINT, keys: { p256dh: "p256", auth: "auth" } });
  vi.mocked(getDeviceSubscription).mockResolvedValue(subscription);
  return subscription;
}

const activateButton = () => screen.findByRole("button", { name: "Activer les notifications" });

describe("NotificationSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(isPushSupported).mockReturnValue(true);
    vi.mocked(notificationPermission).mockReturnValue("default");
    vi.mocked(requestNotificationPermission).mockResolvedValue("granted");
    vi.mocked(getDeviceSubscription).mockResolvedValue(null);
    vi.mocked(subscribeDevice).mockResolvedValue(browserSubscription());
    service.getVapidPublicKey.mockResolvedValue("KEY");
    service.subscribe.mockResolvedValue(undefined);
    service.unsubscribe.mockResolvedValue(undefined);
    service.sendTest.mockResolvedValue(undefined);
    vi.mocked(waitForPushSync).mockResolvedValue(undefined);
  });

  it("waits for the sync started at opening before reading the device's state", async () => {
    let finishSync = () => {};
    vi.mocked(waitForPushSync).mockReturnValue(new Promise<void>((resolve) => (finishSync = resolve)));
    render(<NotificationSettings roommates={roommates} />);

    expect(screen.getByText("Chargement…")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(service.getVapidPublicKey).not.toHaveBeenCalled();
    expect(getDeviceSubscription).not.toHaveBeenCalled();

    finishSync();
    expect(await activateButton()).toBeInTheDocument();
  });

  it("explains that the browser cannot receive notifications, without buttons", async () => {
    vi.mocked(isPushSupported).mockReturnValue(false);
    render(<NotificationSettings roommates={roommates} />);

    expect(await screen.findByText("Ce navigateur ne permet pas les notifications.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("asks iPhone users to install the app first, without buttons", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iPhone);
    render(<NotificationSettings roommates={roommates} />);

    expect(
      await screen.findByText("Sur iPhone et iPad, les notifications demandent l'appli installée."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Touchez Partager/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("says notifications are unavailable when the server has no VAPID keys", async () => {
    service.getVapidPublicKey.mockResolvedValue(null);
    render(<NotificationSettings roommates={roommates} />);

    expect(await screen.findByText("Notifications indisponibles sur ce serveur.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("says the server cannot be reached instead of loading forever", async () => {
    service.getVapidPublicKey.mockRejectedValue(new Error("Network Error"));
    render(<NotificationSettings roommates={roommates} />);

    expect(await screen.findByText("Impossible de joindre le serveur. Réessayez plus tard.")).toBeInTheDocument();
  });

  it("explains how to unblock notifications already refused, without calling the API", async () => {
    vi.mocked(notificationPermission).mockReturnValue("denied");
    render(<NotificationSettings roommates={roommates} />);

    expect(await screen.findByText(/Les notifications sont bloquées pour Coloc/)).toBeInTheDocument();
    expect(service.getVapidPublicKey).not.toHaveBeenCalled();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("enables notifications for the chosen roommate", async () => {
    render(<NotificationSettings roommates={roommates} />);
    expect(await activateButton()).toBeDisabled();

    await userEvent.click(screen.getByRole("radio", { name: "Nova" }));
    await userEvent.click(await activateButton());

    expect(requestNotificationPermission).toHaveBeenCalledOnce();
    expect(service.getVapidPublicKey).toHaveBeenCalledOnce(); // à l'ouverture, pas pendant le clic
    expect(subscribeDevice).toHaveBeenCalledWith("KEY");
    expect(service.subscribe).toHaveBeenCalledWith(2, { endpoint: ENDPOINT, keys: { p256dh: "p256", auth: "auth" } });
    expect(await screen.findByText("Activées sur cet appareil.")).toBeInTheDocument();
    expect(readNotifications()).toMatchObject({ roommateId: 2, publicKey: "KEY", endpoint: ENDPOINT });
  });

  it("asks for the permission before any network call of the click", async () => {
    const order: string[] = [];
    vi.mocked(requestNotificationPermission).mockImplementation(async () => {
      order.push("permission");
      return "granted";
    });
    vi.mocked(subscribeDevice).mockImplementation(async () => {
      order.push("subscribeDevice");
      return browserSubscription();
    });
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("radio", { name: "Milo" }));
    await userEvent.click(await activateButton());

    await waitFor(() => expect(order).toEqual(["permission", "subscribeDevice"]));
  });

  it("does not call the API when the permission is refused at the click", async () => {
    vi.mocked(requestNotificationPermission).mockResolvedValue("denied");
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("radio", { name: "Milo" }));
    await userEvent.click(await activateButton());

    expect(await screen.findByText(/Les notifications sont bloquées pour Coloc/)).toBeInTheDocument();
    expect(subscribeDevice).not.toHaveBeenCalled();
    expect(service.subscribe).not.toHaveBeenCalled();
  });

  it("shows an error and calls no API when the browser cannot subscribe", async () => {
    vi.mocked(subscribeDevice).mockRejectedValue(new Error("AbortError"));
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("radio", { name: "Milo" }));
    await userEvent.click(await activateButton());

    expect(await screen.findByRole("alert")).toHaveTextContent("Impossible d'activer les notifications");
    expect(service.subscribe).not.toHaveBeenCalled();
  });

  it("subscribes only once on a double click", async () => {
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("radio", { name: "Milo" }));
    await userEvent.dblClick(await activateButton());

    await screen.findByText("Activées sur cet appareil.");
    expect(service.subscribe).toHaveBeenCalledOnce();
  });

  it("asks for another roommate when the chosen one no longer exists", async () => {
    const created = browserSubscription();
    vi.mocked(subscribeDevice).mockResolvedValue(created);
    service.subscribe.mockRejectedValue(httpError(422));
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("radio", { name: "Milo" }));
    await userEvent.click(await activateButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ce colocataire n'existe plus : choisissez-en un autre.",
    );
    expect(created.unsubscribe).toHaveBeenCalled();
    expect(readNotifications()).toBeNull();
    expect(screen.getByRole("button", { name: "Activer les notifications" })).toBeInTheDocument();
  });

  it("shows the device as enabled, with the stored roommate", async () => {
    alreadyEnabled();
    render(<NotificationSettings roommates={roommates} />);

    expect(await screen.findByText("Activées sur cet appareil.")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Nova" })).toBeChecked();
  });

  it("sends the subscription again when the roommate changes", async () => {
    alreadyEnabled();
    render(<NotificationSettings roommates={roommates} />);

    await screen.findByText("Activées sur cet appareil.");
    await userEvent.click(screen.getByRole("radio", { name: "Milo" }));

    await waitFor(() =>
      expect(service.subscribe).toHaveBeenCalledWith(1, { endpoint: ENDPOINT, keys: { p256dh: "p256", auth: "auth" } }),
    );
    await waitFor(() => expect(readNotifications()?.roommateId).toBe(1));
  });

  it("sends a test notification", async () => {
    alreadyEnabled();
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: "Envoyer une notification de test" }));

    expect(service.sendTest).toHaveBeenCalledWith(ENDPOINT);
    expect(await screen.findByText("Envoyée : elle devrait arriver dans quelques secondes.")).toBeInTheDocument();
  });

  it("subscribes again and retries the test once when the API no longer knows the device", async () => {
    alreadyEnabled();
    service.sendTest.mockRejectedValueOnce(httpError(404)).mockResolvedValueOnce(undefined);
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: "Envoyer une notification de test" }));

    expect(await screen.findByText("Envoyée : elle devrait arriver dans quelques secondes.")).toBeInTheDocument();
    expect(service.subscribe).toHaveBeenCalledWith(2, expect.objectContaining({ endpoint: ENDPOINT }));
    expect(service.sendTest).toHaveBeenCalledTimes(2);
  });

  it("disables notifications on the device and in the API", async () => {
    const subscription = alreadyEnabled();
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: "Désactiver" }));

    expect(await activateButton()).toBeInTheDocument();
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(service.unsubscribe).toHaveBeenCalledWith(ENDPOINT);
    expect(readNotifications()).toBeNull();
  });

  it("forgets the subscription even when the API cannot be reached to disable it", async () => {
    alreadyEnabled();
    service.unsubscribe.mockRejectedValue(new Error("Network Error"));
    render(<NotificationSettings roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: "Désactiver" }));

    expect(await activateButton()).toBeInTheDocument();
    expect(readNotifications()).toBeNull();
  });

  it("selects nobody when the stored roommate is no longer in the list", async () => {
    saveNotifications({ roommateId: 9, publicKey: "KEY", endpoint: ENDPOINT, keys: { p256dh: "p256", auth: "auth" } });
    render(<NotificationSettings roommates={roommates} />);

    expect(await activateButton()).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Milo" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Nova" })).not.toBeChecked();
  });

  it("cannot be enabled before the roommates are loaded", async () => {
    render(<NotificationSettings roommates={[]} />);

    expect(await activateButton()).toBeDisabled();
  });
});
