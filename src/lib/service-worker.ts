interface RegisterOptions {
  /** Démo (#35) : MSW occupe déjà le service worker de la portée `/`. */
  demo?: boolean;
  container?: ServiceWorkerContainer;
}

/**
 * Enregistre public/sw.js (notifications Web Push), dans le navigateur uniquement : à appeler depuis un effet,
 * jamais pendant le rendu serveur. Un échec est logué sans casser la page.
 */
export function registerServiceWorker({
  demo = import.meta.env.VITE_DEMO === "true",
  container = typeof navigator === "undefined" ? undefined : navigator.serviceWorker,
}: RegisterOptions = {}): void {
  if (demo || !container) {
    return;
  }
  container.register("/sw.js", { scope: "/" }).catch((error: unknown) => {
    console.error("Service worker registration failed", error);
  });
}
