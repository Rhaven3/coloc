/** « Plus tard » : l'invite d'installation ne revient pas avant ce nombre de jours. */
export const SNOOZE_DAYS = 7;

const SNOOZE_KEY = "coloc.installPrompt.snoozedAt";
const DAY = 24 * 60 * 60 * 1000;

/**
 * iPhone ou iPad : pas d'API d'installation, seulement Partager → Sur l'écran d'accueil (dans Safari, et dans les
 * autres navigateurs iOS depuis iOS 16.4). Un iPad se présente comme un Mac, mais avec un écran tactile.
 */
export function isIos({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

interface DisplayContext {
  matchMedia?: (query: string) => { matches: boolean };
  /** `standalone` : propriété de Safari iOS, vraie pour une appli ouverte depuis l'écran d'accueil. */
  navigator: Partial<Navigator> & { standalone?: boolean };
}

/** L'appli tourne déjà dans sa propre fenêtre (installée) plutôt que dans un onglet du navigateur. */
export function isInstalled(context: DisplayContext): boolean {
  // Appelé sur le contexte, pas détaché : window.matchMedia lève « Illegal invocation » sans son `this`.
  return context.matchMedia?.("(display-mode: standalone)").matches === true || context.navigator.standalone === true;
}

/** Vrai pendant {@link SNOOZE_DAYS} jours après « Plus tard ». Un stockage illisible ou bloqué n'empêche rien. */
export function isSnoozed(storage: Pick<Storage, "getItem">, now: number): boolean {
  try {
    const snoozedAt = Number(storage.getItem(SNOOZE_KEY));
    return snoozedAt > 0 && now - snoozedAt < SNOOZE_DAYS * DAY;
  } catch {
    return false;
  }
}

export function snooze(storage: Pick<Storage, "setItem">, now: number): void {
  try {
    storage.setItem(SNOOZE_KEY, String(now));
  } catch {
    // Stockage bloqué (navigation privée…) : l'invite reviendra à la prochaine visite, rien de plus.
  }
}

/**
 * `localStorage` lu seulement à l'appel : y accéder peut déjà lever une erreur (cookies bloqués), que
 * {@link isSnoozed} et {@link snooze} rattrapent.
 */
export const browserStorage: Pick<Storage, "getItem" | "setItem"> = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => {
    localStorage.setItem(key, value);
  },
};
