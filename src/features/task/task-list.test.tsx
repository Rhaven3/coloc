import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { apiClient } from "#/api-client.ts";
import { TaskList } from "#/features/task/task-list.tsx";
import type { Task } from "#/features/task/types/task.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";

vi.mock("#/api-client.ts", () => ({
  apiClient: { get: vi.fn(), patch: vi.fn() },
}));

const get = vi.mocked(apiClient.get);
const patch = vi.mocked(apiClient.patch);

const roommates: Roommate[] = [
  { id: 1, name: "Joya", initial: "J", color: "joya" },
  { id: 2, name: "Nova", initial: "N", color: "nova" },
];

const vaisselle: Task = {
  id: 1,
  name: "Vaisselle",
  description: "évier",
  recurrence: "DAILY",
  preferredDayOfWeek: null,
  assigneeId: 1,
  done: false,
};
const aspirateur: Task = {
  id: 2,
  name: "Aspirateur",
  description: "salon",
  recurrence: "WEEKLY",
  preferredDayOfWeek: 1,
  assigneeId: 2,
  done: false,
};

const card = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

describe("TaskList", () => {
  it("shows each task with its recurrence, its day if any, and its assignee", async () => {
    get.mockResolvedValue({ data: [aspirateur, vaisselle] });
    render(<TaskList roommates={roommates} />);

    expect(await screen.findByText("Vaisselle")).toBeInTheDocument();
    // Triées par récurrence : la tâche quotidienne d'abord
    const [first, second] = screen.getAllByRole("button");
    expect(first).toHaveTextContent("Vaisselle");
    expect(second).toHaveTextContent("Aspirateur");
    expect(card("Vaisselle")).toHaveTextContent("quotidien");
    expect(card("Vaisselle")).not.toHaveTextContent(/Lun|Mar|Mer|Jeu|Ven|Sam|Dim/);
    expect(card("Vaisselle")).toHaveTextContent("Joya");
    expect(card("Aspirateur")).toHaveTextContent("hebdo · Lun");
    expect(card("Aspirateur")).toHaveTextContent("Nova");
  });

  it("checks a task with PATCH /tasks/{id} and replaces only that task", async () => {
    get.mockResolvedValue({ data: [vaisselle, aspirateur] });
    patch.mockResolvedValue({ data: { ...aspirateur, done: true } });
    render(<TaskList roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: /Aspirateur/ }));

    expect(patch).toHaveBeenCalledWith("/tasks/2", { done: true });
    expect(await screen.findByText("1 faites")).toBeInTheDocument();
    expect(within(card("Aspirateur")).getByText("Aspirateur")).toHaveClass("line-through");
    expect(within(card("Vaisselle")).getByText("Vaisselle")).not.toHaveClass("line-through");
  });
});
