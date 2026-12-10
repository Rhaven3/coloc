import { isAxiosError } from "axios";
import { apiClient } from "#/api-client.ts";
import type { CreatePushSubscription, TestPushSubscription, VapidPublicKey } from "#/api/types.ts";

/** Abonnement push de l'appareil, tel que l'API l'attend (`PushSubscription.toJSON()`). */
export type DeviceSubscription = Omit<CreatePushSubscription, "roommateId">;

export const notificationService = {
  /** Clé publique VAPID du serveur, ou `null` quand il n'a pas de clés (503 : notifications indisponibles). */
  getVapidPublicKey: async (): Promise<string | null> => {
    try {
      const response = await apiClient.get<VapidPublicKey>("/notifications/vapid-public-key");
      return response.data.publicKey;
    } catch (error) {
      if (hasStatus(error, 503)) {
        return null;
      }
      throw error;
    }
  },

  /** Abonne l'appareil aux notifications d'un colocataire ; l'API met à jour un endpoint déjà abonné. */
  subscribe: async (roommateId: number, subscription: DeviceSubscription): Promise<void> => {
    const body: CreatePushSubscription = { roommateId, ...subscription };
    await apiClient.post("/push-subscriptions", body);
  },

  unsubscribe: async (endpoint: string): Promise<void> => {
    await apiClient.delete("/push-subscriptions", { params: { endpoint } });
  },

  sendTest: async (endpoint: string): Promise<void> => {
    const body: TestPushSubscription = { endpoint };
    await apiClient.post("/push-subscriptions/test", body);
  },
};

/** 422 : le colocataire choisi n'existe plus. */
export function isUnknownRoommate(error: unknown): boolean {
  return hasStatus(error, 422);
}

/** 404 sur la notification de test : l'API ne connaît plus cet appareil. */
export function isNotSubscribed(error: unknown): boolean {
  return hasStatus(error, 404);
}

function hasStatus(error: unknown, status: number): boolean {
  return isAxiosError(error) && error.response?.status === status;
}
