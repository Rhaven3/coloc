import type { Recurrence, Task } from "#/api/types.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";

export type { Recurrence, Task };

/** Ordre d'affichage : des tâches les plus fréquentes aux plus rares. */
export const recurrenceOrder: Record<Recurrence, number> = {
  DAILY: 1,
  WEEKLY: 2,
  BIWEEKLY: 3,
  MONTHLY: 4,
  QUARTERLY: 5,
};

export const recurrenceLabels: Record<Recurrence, string> = {
  DAILY: "quotidien",
  WEEKLY: "hebdo",
  BIWEEKLY: "bi-hebdo",
  MONTHLY: "mensuel",
  QUARTERLY: "trimestriel",
};

/** Trie une copie de la liste par récurrence ; à récurrence égale, l'ordre de l'API est conservé. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => recurrenceOrder[a.recurrence] - recurrenceOrder[b.recurrence]);
}

/**
 * Colocataire à qui la tâche passera, dans l'ordre de rotation de l'API (identifiants croissants, retour au premier
 * après le dernier). Si l'assigné est parti, la rotation repart du premier. `undefined` sans colocataire.
 */
export function nextAssignee(task: Task, roommates: Roommate[]): Roommate | undefined {
  const sorted = [...roommates].sort((a, b) => a.id - b.id);
  const index = sorted.findIndex((roommate) => roommate.id === task.assigneeId);
  return sorted.at(index < 0 ? 0 : (index + 1) % sorted.length);
}

/**
 * Date à partir de laquelle une tâche passée au suivant en avance sera à faire, si elle est dans le futur.
 * `undefined` : la tâche est à faire dès maintenant.
 */
export function upcomingFrom(task: Task, now: Date = new Date()): Date | undefined {
  if (task.dueFrom === null) {
    return undefined;
  }
  const dueFrom = new Date(task.dueFrom);
  return dueFrom > now ? dueFrom : undefined;
}

const dateFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" });

/** « à partir du lun. 14 déc. » */
export function dueFromLabel(date: Date): string {
  return `à partir du ${dateFormat.format(date)}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export interface DueStatus {
  label: string;
  late: boolean;
}

/**
 * Où en est une tâche à faire, d'après `dueOn` (jour où la faire, donné par l'API) : en retard, aujourd'hui, demain
 * ou plus tard. `undefined` pour une tâche faite ou qui n'est pas encore à faire (voir {@link upcomingFrom}), ou
 * sans `dueOn` valide (API plus ancienne que le front, par exemple pendant un déploiement) : la carte s'affiche
 * sans jour prévu.
 */
export function dueStatus(task: Task, now: Date = new Date()): DueStatus | undefined {
  if (task.done || upcomingFrom(task, now)) {
    return undefined;
  }
  const parsed = parseDay(task.dueOn);
  if (!parsed) {
    return undefined;
  }
  const { year, month, day } = parsed;
  // Jours calendaires, comptés en UTC pour ne pas être faussés par les changements d'heure
  const daysLate = Math.round(
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year, month - 1, day)) / DAY_MS,
  );
  if (daysLate > 14) {
    return { label: `en retard de ${Math.floor(daysLate / 7)} sem.`, late: true };
  }
  if (daysLate > 0) {
    return { label: `en retard de ${daysLate} j`, late: true };
  }
  if (daysLate === 0) {
    return { label: "aujourd'hui", late: false };
  }
  if (daysLate === -1) {
    return { label: "demain", late: false };
  }
  const dueOn = new Date(year, month - 1, day);
  return task.preferredDayOfWeek === null
    ? { label: `d'ici le ${dateFormat.format(dueOn)}`, late: false }
    : { label: `le ${dateFormat.format(dueOn)}`, late: false };
}

/** Jour `AAAA-MM-JJ` (mois de 1 à 12) ; `undefined` si la valeur manque ou n'est pas une date valide. */
function parseDay(value: unknown): { year: number; month: number; day: number } | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return valid ? { year, month, day } : undefined;
}
