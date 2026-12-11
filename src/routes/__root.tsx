import { createRootRoute, HeadContent, Outlet, Scripts, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import appCss from "../styles.css?url";
import NotFoundComponent from "#/shared/components/not-found.tsx";
import CustomErrorComponent from "#/shared/components/error.tsx";
import HeaderApp from "#/shared/components/layout/header-app.tsx";
import { registerServiceWorker } from "#/lib/service-worker.ts";
import InstallPromptBanner from "#/features/install/install-prompt-banner.tsx";
import { syncPushSubscription } from "#/features/notification/sync-push-subscription.ts";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#dee8ef" },
      {
        name: "description",
        content: "Planning du ménage, rappels de vie commune, produits partagés et budget de colocation.",
      },
      { property: "og:title", content: "Coloc" },
      {
        property: "og:description",
        content: "Planning du ménage, rappels de vie commune, produits partagés et budget de colocation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      // Générés par `npm run icons` à partir de assets/logo/ ; le SVG passe en variante sombre avec le navigateur.
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: CustomErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <title>Coloc</title>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  // Sur /join, le cookie d'accès n'est pas encore posé : l'en-tête n'aurait que des 401 (GET /roommates) à afficher.
  const showHeader = useLocation({ select: (location) => location.pathname !== "/join" });

  // Une fois par ouverture, à la première page hors /join (l'API demande le cookie d'accès) ; pas en démo.
  const pushSynced = useRef(false);
  useEffect(() => {
    if (showHeader && !pushSynced.current && import.meta.env.VITE_DEMO !== "true") {
      pushSynced.current = true;
      void syncPushSubscription();
    }
  }, [showHeader]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-canvas font-body text-ink">
      <div className="ambient-light pointer-events-none fixed inset-0" />
      <div className="relative mx-auto max-w-360 px-4 py-4 md:px-6 md:py-6">
        {showHeader && <HeaderApp />}
        {/* Monté aussi sur /join, masqué : il intercepte toujours le bandeau d'installation de Chrome Android */}
        <InstallPromptBanner hidden={!showHeader} />

        <div className={`grid grid-cols-1 gap-4 lg:grid-cols-12 ${showHeader ? "mt-4" : ""}`}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
