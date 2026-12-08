import { describe, expect, it } from "vitest";
import {
  dueFromLabel,
  dueStatus,
  nextAssignee,
  preferredDay,
  sortTasks,
  upcomingFrom,
} from "#/features/task/types/task.ts";
import type { Task } from "#/features/task/types/task.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";

const task = (overrides: Partial<Task>): Task => ({
  id: 1,
  name: "Aspirateur",
  description: "salles communes",
  recurrence: "WEEKLY",
  preferredDayOfWeek: null,
  assigneeId: 1,
  done: false,
  dueFrom: null,
  dueOn: "2026-12-13",
  ...overrides,
});

describe("preferredDay", () => {
  it("maps the API's days (1 = Monday … 7 = Sunday)", () => {
    expect(preferredDay(task({ preferredDayOfWeek: 1 }))?.long).toBe("Lundi");
    expect(preferredDay(task({ preferredDayOfWeek: 6 }))?.long).toBe("Samedi");
    expect(preferredDay(task({ preferredDayOfWeek: 7 }))?.long).toBe("Dimanche");
  });

  it("returns undefined for a task without day", () => {
    expect(preferredDay(task({ preferredDayOfWeek: null }))).toBeUndefined();
  });
});

describe("sortTasks", () => {
  it("sorts from the most to the least frequent, without changing the given list", () => {
    const tasks = [
      task({ id: 1, recurrence: "QUARTERLY" }),
      task({ id: 2, recurrence: "WEEKLY" }),
      task({ id: 3, recurrence: "DAILY" }),
      task({ id: 4, recurrence: "WEEKLY" }),
      task({ id: 5, recurrence: "MONTHLY" }),
      task({ id: 6, recurrence: "BIWEEKLY" }),
    ];

    expect(sortTasks(tasks).map((t) => t.id)).toEqual([3, 2, 4, 6, 5, 1]);
    expect(tasks.map((t) => t.id)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("nextAssignee", () => {
  const roommate = (id: number): Roommate => ({ id, name: `R${id}`, initial: "R", color: "joya" });
  // Désordonnés et non contigus : la rotation suit l'ordre des identifiants (comme l'API)
  const roommates = [roommate(5), roommate(2), roommate(9)];

  it("follows the id order and wraps around, like the API", () => {
    expect(nextAssignee(task({ assigneeId: 2 }), roommates)?.id).toBe(5);
    expect(nextAssignee(task({ assigneeId: 5 }), roommates)?.id).toBe(9);
    expect(nextAssignee(task({ assigneeId: 9 }), roommates)?.id).toBe(2);
  });

  it("starts from the first roommate when the assignee has left", () => {
    expect(nextAssignee(task({ assigneeId: 4 }), roommates)?.id).toBe(2);
  });

  it("returns undefined without roommates", () => {
    expect(nextAssignee(task({ assigneeId: 1 }), [])).toBeUndefined();
  });
});

describe("upcomingFrom", () => {
  const now = new Date("2026-12-08T10:00:00Z");

  it("returns the date a task handed over early becomes due", () => {
    expect(upcomingFrom(task({ dueFrom: "2026-12-14T06:00:00Z" }), now)).toEqual(new Date("2026-12-14T06:00:00Z"));
  });

  it("returns undefined for a task due now", () => {
    expect(upcomingFrom(task({ dueFrom: null }), now)).toBeUndefined();
    expect(upcomingFrom(task({ dueFrom: "2026-12-07T06:00:00Z" }), now)).toBeUndefined();
  });
});

describe("dueFromLabel", () => {
  it("shows the short day and date in French", () => {
    expect(dueFromLabel(new Date(2026, 11, 14, 7))).toBe("à partir du lun. 14 déc.");
  });
});

describe("dueStatus", () => {
  /** Mardi 8 décembre 2026, 10h (heure locale). */
  const now = new Date(2026, 11, 8, 10);

  it("counts the days late after the day the task was due", () => {
    expect(dueStatus(task({ dueOn: "2026-12-05" }), now)).toEqual({ label: "en retard de 3 j", late: true });
    expect(dueStatus(task({ dueOn: "2026-12-07" }), now)).toEqual({ label: "en retard de 1 j", late: true });
  });

  it("counts in weeks beyond two weeks late", () => {
    expect(dueStatus(task({ dueOn: "2026-11-24" }), now)).toEqual({ label: "en retard de 14 j", late: true });
    expect(dueStatus(task({ dueOn: "2026-11-23" }), now)).toEqual({ label: "en retard de 2 sem.", late: true });
    expect(dueStatus(task({ dueOn: "2026-11-10" }), now)).toEqual({ label: "en retard de 4 sem.", late: true });
  });

  it("says today or tomorrow", () => {
    expect(dueStatus(task({ dueOn: "2026-12-08" }), now)).toEqual({ label: "aujourd'hui", late: false });
    expect(dueStatus(task({ dueOn: "2026-12-09" }), now)).toEqual({ label: "demain", late: false });
  });

  it("shows the date: the day itself with a preferred day, a deadline without", () => {
    expect(dueStatus(task({ dueOn: "2026-12-16", preferredDayOfWeek: 3 }), now)).toEqual({
      label: "le 16 déc.",
      late: false,
    });
    expect(dueStatus(task({ dueOn: "2026-12-13", preferredDayOfWeek: null }), now)).toEqual({
      label: "d'ici le dim. 13 déc.",
      late: false,
    });
  });

  it("returns undefined for a done task or a task handed over early", () => {
    expect(dueStatus(task({ dueOn: "2026-12-05", done: true }), now)).toBeUndefined();
    expect(dueStatus(task({ dueOn: "2026-12-19", dueFrom: "2026-12-14T06:00:00Z" }), now)).toBeUndefined();
  });
});
