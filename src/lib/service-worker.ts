interface RegisterOptions {
  /** Démo (#35) : MSW occupe déjà le service worker de la portée `/`. */
  demo?: boolean;
  container?: ServiceWorkerContainer;
}

let lastRegistration: Promise<ServiceWorkerRegistration | undefined> = Promise.resolve(undefined);

/**
 * Enregistre public/sw.js (notifications Web Push), dans le navigateur uniquement : à appeler depuis un effet,
 * jamais pendant le rendu serveur. Un échec est logué sans casser la page.
 *
 * @returns l'enregistrement, ou `undefined` en démo, sans service worker ou en cas d'échec
 */
export function registerServiceWorker({
  demo = import.meta.env.VITE_DEMO === "true",
  container = typeof navigator === "undefined" ? undefined : navigator.serviceWorker,
}: RegisterOptions = {}): Promise<ServiceWorkerRegistration | undefined> {
  if (demo || !container) {
    lastRegistration = Promise.resolve(undefined);
  } else {
    lastRegistration = container.register("/sw.js", { scope: "/" }).catch((error: unknown) => {
      console.error("Service worker registration failed", error);
      return undefined;
    });
  }
  return lastRegistration;
}

/**
 * L'enregistrement du dernier {@link registerServiceWorker}, pour le code des notifications. Contrairement à
 * `navigator.serviceWorker.ready`, se résout (à `undefined`) quand l'enregistrement a échoué.
 */
export function serviceWorkerRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  return lastRegistration;
}
