import type { DeviceSubscription } from "#/features/notification/notification-service.ts";
import { isUnknownRoommate, notificationService } from "#/features/notification/notification-service.ts";
import {
  clearNotifications,
  readNotifications,
  saveNotifications,
} from "#/features/notification/notification-storage.ts";
import {
  getDeviceSubscription,
  notificationPermission,
  subscribeDevice,
  toDeviceSubscription,
} from "#/features/notification/push-device.ts";

/**
 * À chaque ouverture de l'appli, si les notifications sont activées sur l'appareil : renvoie l'abonnement à l'API
 * seulement s'il a changé (le navigateur peut le renouveler) ou disparu (il est alors recréé). Remplace
 * l'événement `pushsubscriptionchange`, abandonné dans #43. Ne lève jamais : une erreur est loguée et la
 * synchronisation réessaiera à la prochaine ouverture.
 */
export async function syncPushSubscription(): Promise<void> {
  const stored = readNotifications();
  if (!stored) {
    return;
  }
  try {
    if (notificationPermission() !== "granted") {
      // Permission retirée dans les réglages : l'abonnement ne peut plus rien afficher.
      clearNotifications();
      await notificationService.unsubscribe(stored.endpoint);
      return;
    }
    const subscription = (await getDeviceSubscription()) ?? (await subscribeDevice(stored.publicKey));
    const device = toDeviceSubscription(subscription);
    if (sameSubscription(device, stored)) {
      return;
    }
    await notificationService.subscribe(stored.roommateId, device);
    saveNotifications({ ...stored, ...device });
  } catch (error) {
    if (isUnknownRoommate(error)) {
      // Colocataire supprimé : l'appareil est désabonné, la fenêtre proposera d'en choisir un autre.
      clearNotifications();
      await (await getDeviceSubscription())?.unsubscribe();
      return;
    }
    console.error("Push subscription sync failed", error);
  }
}

function sameSubscription(device: DeviceSubscription, stored: DeviceSubscription): boolean {
  return (
    device.endpoint === stored.endpoint &&
    device.keys.p256dh === stored.keys.p256dh &&
    device.keys.auth === stored.keys.auth
  );
}
