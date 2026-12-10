import type { DeviceSubscription } from "#/features/notification/notification-service.ts";
import { serviceWorkerRegistration } from "#/lib/service-worker.ts";

/**
 * Notifications Web Push possibles dans ce navigateur. Faux dans un onglet Safari sur iPhone : là, seule l'appli
 * installée y a accès.
 */
export function isPushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function notificationPermission(): NotificationPermission {
  return "Notification" in window ? Notification.permission : "default";
}

/** À appeler directement dans un gestionnaire de clic, avant tout `await` : Safari exige le geste de l'utilisateur. */
export function requestNotificationPermission(): Promise<NotificationPermission> {
  return Notification.requestPermission();
}

/** Abonnement actuel du navigateur, ou `null` (pas abonné, ou service worker non enregistré). */
export async function getDeviceSubscription(): Promise<PushSubscription | null> {
  const registration = await activeRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
}

/**
 * Abonne le navigateur avec la clé VAPID du serveur. Un abonnement existant fait avec la même clé est réutilisé ;
 * fait avec une autre clé, il est remplacé (sinon `subscribe` lève `InvalidStateError`).
 */
export async function subscribeDevice(publicKey: string): Promise<PushSubscription> {
  const registration = await activeRegistration();
  if (!registration) {
    throw new Error("Service worker not registered");
  }
  const applicationServerKey = base64UrlToBytes(publicKey);
  const existing = await registration.pushManager.getSubscription();
  if (existing) {
    if (sameBytes(existing.options.applicationServerKey, applicationServerKey)) {
      return existing;
    }
    await existing.unsubscribe();
  }
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
}

export function toDeviceSubscription(subscription: PushSubscription): DeviceSubscription {
  const { endpoint, keys } = subscription.toJSON();
  return { endpoint: endpoint ?? subscription.endpoint, keys: { p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" } };
}

/** Clé VAPID en base64url (format de l'API) vers les octets attendus par `subscribe` : Safari refuse la chaîne. */
export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value
    .replaceAll("-", "+")
    .replaceAll("_", "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

/**
 * L'enregistrement une fois le service worker actif : `register()` se résout pendant l'installation, et
 * `pushManager.subscribe` échoue sans worker actif (premier lancement de l'appli installée sur iPhone).
 * `ready` ne se résout jamais si l'enregistrement a échoué : on ne l'attend que s'il a réussi.
 */
async function activeRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  const registration = await serviceWorkerRegistration();
  return registration ? navigator.serviceWorker.ready : undefined;
}

function sameBytes(key: ArrayBuffer | null, expected: Uint8Array): boolean {
  if (!key) {
    return false;
  }
  const bytes = new Uint8Array(key);
  return bytes.length === expected.length && bytes.every((byte, index) => byte === expected[index]);
}
