import { Download } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { browserStorage, isInstalled, isIos, isSnoozed, snooze } from "#/features/install/install-prompt.ts";
import IosInstallInstructions from "#/features/install/ios-install-instructions.tsx";
import { Button } from "#/shared/components/ui/button.tsx";

/** Envoyé par Chrome et Edge quand l'appli peut être installée ; absent des types du DOM. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Offer = { kind: "button"; event: BeforeInstallPromptEvent } | { kind: "ios" } | null;

/**
 * Invite à installer Coloc sur l'écran d'accueil : bouton qui ouvre la fenêtre d'installation du navigateur
 * (Chrome, Edge), explication du menu Partager sur iPhone et iPad, rien ailleurs ni quand l'appli est installée.
 *
 * À monter sur toutes les pages, même là où l'invite est masquée (`hidden`, /join) : l'événement
 * `beforeinstallprompt` est toujours intercepté, sinon Chrome Android afficherait son propre bandeau à la place.
 * Rien au rendu serveur : tout se décide dans le navigateur.
 */
export default function InstallPromptBanner({ hidden = false }: { hidden?: boolean }) {
  const [offer, setOffer] = useState<Offer>(null);
  // Jamais plus d'une fois par visite, même si le stockage est bloqué et que le navigateur renvoie l'événement.
  const closedThisVisit = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const canOffer = () => !closedThisVisit.current && !isInstalled(window) && !isSnoozed(browserStorage, Date.now());

    if (canOffer() && isIos(navigator)) {
      setOffer({ kind: "ios" });
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (canOffer()) {
        setOffer({ kind: "button", event: event as BeforeInstallPromptEvent });
      }
    };
    const onInstalled = () => {
      closedThisVisit.current = true;
      setOffer(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (hidden || !offer) {
    return null;
  }

  const close = () => {
    closedThisVisit.current = true;
    setOffer(null);
  };

  const later = () => {
    snooze(browserStorage, Date.now());
    close();
  };

  // Le navigateur n'accepte qu'un prompt() par événement : l'invite se ferme dans tous les cas.
  const install = async (event: BeforeInstallPromptEvent) => {
    close();
    try {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === "dismissed") {
        snooze(browserStorage, Date.now());
      }
    } catch (error) {
      console.error("Install prompt failed", error);
    }
  };

  return (
    <section
      aria-labelledby={titleId}
      className="rise mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-panel p-3 backdrop-blur-xl md:p-4"
    >
      <div className="min-w-0">
        <h2 id={titleId} className="font-display text-sm font-bold tracking-tight">
          Installer Coloc sur l'écran d'accueil
        </h2>
        {offer.kind === "ios" ? (
          <>
            {/* Ailleurs, un onglet du navigateur reçoit les notifications : l'installation n'y est pas nécessaire. */}
            <p className="mt-0.5 text-[13px] text-sub">
              Sur iPhone et iPad, c'est nécessaire pour recevoir les notifications.
            </p>
            <IosInstallInstructions className="mt-0.5" />
          </>
        ) : (
          <p className="mt-0.5 text-[13px] text-sub">L'appli s'ouvre en un geste, en plein écran.</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {offer.kind === "button" && (
          <Button size="sm" onClick={() => void install(offer.event)}>
            <Download aria-hidden />
            Installer
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={later}>
          Plus tard
        </Button>
      </div>
    </section>
  );
}
