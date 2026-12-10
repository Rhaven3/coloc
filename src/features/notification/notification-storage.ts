import { useSyncExternalStore } from "react";
import type { DeviceSubscription } from "#/features/notification/notification-service.ts";

/**
 * Ce qui a été envoyé à l'API la dernière fois depuis cet appareil. Sa présence veut dire « notifications activées
 * sur cet appareil » ; la synchronisation à l'ouverture le compare à l'abonnement du navigateur.
 */
export type StoredNotifications = DeviceSubscription & {
  roommateId: number;
  /** Clé VAPID avec laquelle l'abonnement a été créé : sert à le recréer s'il disparaît. */
  publicKey: string;
};

const KEY = "coloc.notifications";
const listeners = new Set<() => void>();

/** `null` si absent, illisible ou stockage bloqué : l'appareil est alors considéré comme non abonné. */
export function readNotifications(): StoredNotifications | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return isStoredNotifications(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveNotifications(value: StoredNotifications): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Stockage bloqué : l'abonnement fonctionne, mais la cloche et la synchronisation ne le verront pas.
  }
  notify();
}

export function clearNotifications(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Stockage bloqué : rien à effacer.
  }
  notify();
}

/** Notifications activées sur cet appareil, mis à jour dès que la fenêtre ou la synchronisation change l'état. */
export function useNotificationsEnabled(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => readNotifications() !== null,
    () => false,
  );
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function isStoredNotifications(value: unknown): value is StoredNotifications {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { roommateId, publicKey, endpoint, keys } = value as Partial<StoredNotifications>;
  return (
    typeof roommateId === "number" &&
    typeof publicKey === "string" &&
    typeof endpoint === "string" &&
    typeof keys?.p256dh === "string" &&
    typeof keys.auth === "string"
  );
}
