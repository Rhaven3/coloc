import { describe, expect, it } from "vitest";
import { preferredDay, sortTasks } from "#/features/task/types/task.ts";
import type { Task } from "#/features/task/types/task.ts";

const task = (overrides: Partial<Task>): Task => ({
  id: 1,
  name: "Aspirateur",
  description: "salles communes",
  recurrence: "WEEKLY",
  preferredDayOfWeek: null,
  assigneeId: 1,
  done: false,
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
