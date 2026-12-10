import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { isInstalled, isIos } from "#/features/install/install-prompt.ts";
import IosInstallInstructions from "#/features/install/ios-install-instructions.tsx";
import {
  isNotSubscribed,
  isUnknownRoommate,
  notificationService,
} from "#/features/notification/notification-service.ts";
import {
  clearNotifications,
  readNotifications,
  saveNotifications,
} from "#/features/notification/notification-storage.ts";
import {
  getDeviceSubscription,
  isPushSupported,
  notificationPermission,
  requestNotificationPermission,
  subscribeDevice,
  toDeviceSubscription,
} from "#/features/notification/push-device.ts";
import { waitForPushSync } from "#/features/notification/sync-push-subscription.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";
import { Avatar } from "#/shared/components/ui/Avatar.tsx";
import { Button } from "#/shared/components/ui/button.tsx";

type Status = "loading" | "ios-install" | "unsupported" | "unavailable" | "unreachable" | "denied" | "off" | "on";

const UNKNOWN_ROOMMATE = "Ce colocataire n'existe plus : choisissez-en un autre.";

/**
 * Contenu de la fenêtre « Notifications » : « Je suis … », activer, tester, désactiver les notifications de cet
 * appareil, ou expliquer pourquoi ce n'est pas possible.
 */
export default function NotificationSettings({ roommates }: { roommates: Roommate[] }) {
  const [status, setStatus] = useState<Status>("loading");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [selected, setSelected] = useState<number | null>(() => readNotifications()?.roommateId ?? null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<Status> => {
      if (isIos(navigator) && !isInstalled(window)) {
        return "ios-install";
      }
      if (!isPushSupported()) {
        return "unsupported";
      }
      if (notificationPermission() === "denied") {
        return "denied";
      }
      // La synchronisation de l'ouverture d'abord : sa requête en retard ne doit pas écraser une action d'ici.
      await waitForPushSync();
      // Chargée dès l'ouverture : au clic, la permission doit être demandée avant tout appel réseau.
      const key = await notificationService.getVapidPublicKey();
      if (key === null) {
        return "unavailable";
      }
      const [current, stored] = [await getDeviceSubscription(), readNotifications()];
      if (cancelled) {
        return "loading";
      }
      setPublicKey(key);
      setSubscription(current);
      return current && stored?.endpoint === current.endpoint ? "on" : "off";
    };
    load()
      .then((next) => !cancelled && setStatus(next))
      .catch(() => !cancelled && setStatus("unreachable"));
    return () => {
      cancelled = true;
    };
  }, []);

  /** Une action à la fois : un double clic n'envoie qu'une requête. */
  const run = (action: () => Promise<void>) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setInfo(null);
    void action().finally(() => {
      busyRef.current = false;
      setBusy(false);
    });
  };

  const forgetUnknownRoommate = async (current: PushSubscription) => {
    clearNotifications();
    await current.unsubscribe().catch(() => false);
    setSubscription(null);
    setSelected(null);
    setStatus("off");
    setError(UNKNOWN_ROOMMATE);
  };

  /** Envoie l'abonnement à l'API pour ce colocataire, puis le retient. */
  const register = async (roommateId: number, current: PushSubscription, key: string) => {
    const device = toDeviceSubscription(current);
    await notificationService.subscribe(roommateId, device);
    saveNotifications({ roommateId, publicKey: key, ...device });
  };

  const activate = () => {
    if (busyRef.current || selected === null || publicKey === null) {
      return;
    }
    const roommateId = selected;
    const key = publicKey;
    // Avant tout await : Safari n'accepte la demande que pendant le geste de l'utilisateur.
    const permission = requestNotificationPermission();
    run(async () => {
      const answer = await permission;
      if (answer !== "granted") {
        // « default » : fenêtre de permission fermée sans choisir, on peut redemander plus tard.
        if (answer === "denied") {
          setStatus("denied");
        }
        return;
      }
      let current: PushSubscription;
      try {
        current = await subscribeDevice(key);
      } catch {
        setError("Impossible d'activer les notifications sur cet appareil.");
        return;
      }
      try {
        await register(roommateId, current, key);
        setSubscription(current);
        setStatus("on");
      } catch (cause) {
        if (isUnknownRoommate(cause)) {
          await forgetUnknownRoommate(current);
        } else {
          // Pas d'état à moitié fait : sans l'API, l'abonnement du navigateur ne servirait à rien.
          await current.unsubscribe().catch(() => false);
          setError("Impossible d'activer les notifications. Réessayez plus tard.");
        }
      }
    });
  };

  const changeRoommate = (roommateId: number) => {
    if (busyRef.current) {
      return;
    }
    const previous = selected;
    setSelected(roommateId);
    if (status !== "on" || !subscription || publicKey === null) {
      return;
    }
    const current = subscription;
    const key = publicKey;
    run(async () => {
      try {
        await register(roommateId, current, key);
      } catch (cause) {
        if (isUnknownRoommate(cause)) {
          await forgetUnknownRoommate(current);
        } else {
          setSelected(previous);
          setError("Impossible de changer de colocataire. Réessayez plus tard.");
        }
      }
    });
  };

  const sendTest = () => {
    if (!subscription || publicKey === null) {
      return;
    }
    const current = subscription;
    const key = publicKey;
    run(async () => {
      try {
        try {
          await notificationService.sendTest(current.endpoint);
        } catch (cause) {
          const roommateId = readNotifications()?.roommateId ?? selected;
          if (!isNotSubscribed(cause) || roommateId === null) {
            throw cause;
          }
          // L'API ne connaît plus l'appareil : on le réabonne, puis un seul nouvel essai.
          await register(roommateId, current, key);
          await notificationService.sendTest(current.endpoint);
        }
        setInfo("Envoyée : elle devrait arriver dans quelques secondes.");
      } catch (cause) {
        if (isUnknownRoommate(cause)) {
          await forgetUnknownRoommate(current);
        } else {
          setError("La notification de test n'a pas pu être envoyée. Réessayez plus tard.");
        }
      }
    });
  };

  const disable = () => {
    const current = subscription;
    run(async () => {
      if (current) {
        await current.unsubscribe().catch(() => false);
        // Si l'API ne répond pas, elle oubliera l'endpoint au prochain envoi refusé par le service de push.
        await notificationService.unsubscribe(current.endpoint).catch(() => undefined);
      }
      clearNotifications();
      setSubscription(null);
      setStatus("off");
    });
  };

  switch (status) {
    case "loading":
      return <Message>Chargement…</Message>;
    case "ios-install":
      return (
        <div className="space-y-1">
          <Message>Sur iPhone et iPad, les notifications demandent l'appli installée.</Message>
          <IosInstallInstructions />
          <Message>Ouvrez ensuite Coloc depuis son icône.</Message>
        </div>
      );
    case "unsupported":
      return <Message>Ce navigateur ne permet pas les notifications.</Message>;
    case "unavailable":
      return <Message>Notifications indisponibles sur ce serveur.</Message>;
    case "unreachable":
      return <Message>Impossible de joindre le serveur. Réessayez plus tard.</Message>;
    case "denied":
      return (
        <Message>
          Les notifications sont bloquées pour Coloc. Autorisez-les dans les réglages du site (icône à gauche de
          l'adresse → Notifications → Autoriser), puis rouvrez cette fenêtre.
        </Message>
      );
  }

  const selectable = roommates.some((roommate) => roommate.id === selected);

  return (
    <div className="space-y-4">
      <fieldset role="radiogroup" aria-label="Je suis" disabled={busy}>
        <legend className="mb-2 text-sm font-semibold">Je suis…</legend>
        <div className="flex flex-wrap gap-2">
          {roommates.map((roommate) => (
            <label
              key={roommate.id}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm has-checked:border-ink has-checked:bg-panel-soft has-focus-visible:ring-2 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="roommate"
                className="sr-only"
                checked={selected === roommate.id}
                onChange={() => changeRoommate(roommate.id)}
              />
              <Avatar roommate={roommate} />
              {roommate.name}
            </label>
          ))}
        </div>
      </fieldset>

      {status === "on" ? (
        <>
          <Message>Activées sur cet appareil.</Message>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={sendTest}>
              Envoyer une notification de test
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={disable}>
              Désactiver
            </Button>
          </div>
        </>
      ) : (
        <Button size="sm" disabled={busy || !selectable} onClick={activate}>
          Activer les notifications
        </Button>
      )}

      {info && <Message>{info}</Message>}
      {error && (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function Message({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-sub">{children}</p>;
}
