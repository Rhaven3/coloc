import type { Recurrence, Task } from "#/api/types.ts";
import { days } from "#/lib/utils.ts";
import type { Day } from "#/lib/utils.ts";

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
