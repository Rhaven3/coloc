// Service worker de Coloc : affiche les notifications Web Push et ouvre la bonne page au clic.
// Pas de cache hors ligne (pas de gestionnaire `fetch`) : l'appli reste en ligne.
// Servi tel quel (sans bundling) et sans cache long par server.mjs, pour que les mises à jour passent.

/** Page de l'appli à ouvrir : un chemin de la même origine, sinon l'accueil. */
function samePath(url) {
  if (typeof url !== "string") return "/";
  try {
    // Analyse complète : « /\site » ou une tabulation après « / » mèneraient sinon vers un autre site.
    const target = new URL(url, self.location.origin);
    return target.origin === self.location.origin ? target.pathname + target.search + target.hash : "/";
  } catch {
    return "/";
  }
}

// Pas de cache à versionner : une nouvelle version s'active tout de suite et prend la main sur les onglets ouverts.
self.addEventListener("install", () => {
  void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Contenu envoyé par l'API (colocapi-v2) : { title, body, url, tag }.
function readPayload(data) {
  try {
    return (data && data.json()) || {};
  } catch {
    return {};
  }
}

/** Le texte reçu, ou `undefined` : le navigateur convertirait sinon `null` (champ vide côté API) en texte « null ». */
function text(value) {
  return typeof value === "string" ? value : undefined;
}

self.addEventListener("push", (event) => {
  const { title, body, url, tag } = readPayload(event.data);
  const notificationTag = text(tag);
  // Toujours afficher une notification : un push sans notification visible peut faire retirer la permission.
  event.waitUntil(
    self.registration.showNotification(text(title) || "Coloc", {
      body: text(body),
      tag: notificationTag,
      // Sans renotify, remplacer une notification de même tag encore affichée se fait sans pop-up ni son.
      // Pas de renotify sans tag : showNotification lèverait une TypeError.
      renotify: notificationTag !== undefined,
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      data: { url: samePath(url) },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = samePath(event.notification.data && event.notification.data.url);

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((client) => client.url.startsWith(self.location.origin));
      if (open) {
        // navigate() d'abord : le clic n'autorise qu'un seul focus() ou openWindow() (Chromium), gardé pour la suite.
        const navigated = await open.navigate(url).catch(() => null);
        if (navigated) {
          await navigated.focus();
          return;
        }
        // Onglet que le service worker ne contrôle pas : il ne peut pas le diriger, on ouvre une fenêtre.
      }
      await self.clients.openWindow(url);
    })().catch(() => undefined),
  );
});
