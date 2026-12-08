import type { Recurrence, Task } from "#/api/types.ts";
import { days } from "#/lib/utils.ts";
import type { Day } from "#/lib/utils.ts";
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
 * Jour suggéré d'une tâche. L'API compte de 1 = lundi à 7 = dimanche, `days` suit `Date.getDay()` (0 = dimanche) :
 * d'où le modulo. `undefined` si la tâche n'a pas de jour.
 */
export function preferredDay(task: Task): Day | undefined {
  return task.preferredDayOfWeek === null ? undefined : days[task.preferredDayOfWeek % 7];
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

const dueFromFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" });

/** « à partir du lun. 14 déc. » */
export function dueFromLabel(date: Date): string {
  return `à partir du ${dueFromFormat.format(date)}`;
}

const dueDateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

const DAY_MS = 24 * 60 * 60 * 1000;

export interface DueStatus {
  label: string;
  late: boolean;
}

/**
 * Où en est une tâche à faire, d'après `dueOn` (jour où la faire, donné par l'API) : en retard, aujourd'hui, demain
 * ou plus tard. `undefined` pour une tâche faite ou qui n'est pas encore à faire (voir {@link upcomingFrom}).
 */
export function dueStatus(task: Task, now: Date = new Date()): DueStatus | undefined {
  if (task.done || upcomingFrom(task, now)) {
    return undefined;
  }
  const [year, month, day] = task.dueOn.split("-").map(Number);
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
    ? { label: `d'ici le ${dueFromFormat.format(dueOn)}`, late: false }
    : { label: `le ${dueDateFormat.format(dueOn)}`, late: false };
}
