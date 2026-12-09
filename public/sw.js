// Service worker de Coloc : affiche les notifications Web Push et ouvre la bonne page au clic.
// Pas de cache hors ligne (pas de gestionnaire `fetch`) : l'appli reste en ligne.
// Servi tel quel (sans bundling) et sans cache long par server.mjs, pour que les mises à jour passent.

/** Page de l'appli à ouvrir : un chemin de la même origine, sinon l'accueil. */
function samePath(url) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

// Contenu envoyé par l'API (colocapi-v2) : { title, body, url, tag }.
function readPayload(data) {
  try {
    return (data && data.json()) || {};
  } catch {
    return {};
  }
}

self.addEventListener("push", (event) => {
  const { title, body, url, tag } = readPayload(event.data);
  // Toujours afficher une notification : un push sans notification visible peut faire retirer la permission.
  event.waitUntil(
    self.registration.showNotification(typeof title === "string" && title ? title : "Coloc", {
      body,
      tag,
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
        try {
          await open.focus();
          await open.navigate(url);
          return;
        } catch {
          // Onglet ouvert avant l'installation du service worker : il ne peut pas le diriger, on ouvre une fenêtre.
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
