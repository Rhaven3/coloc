import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "#/api-client.ts";
import { TaskList } from "#/features/task/task-list.tsx";
import type { Task } from "#/features/task/types/task.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";

vi.mock("#/api-client.ts", () => ({
  apiClient: { get: vi.fn(), patch: vi.fn(), post: vi.fn() },
}));

const get = vi.mocked(apiClient.get);
const patch = vi.mocked(apiClient.patch);
const post = vi.mocked(apiClient.post);

const roommates: Roommate[] = [
  { id: 1, name: "Joya", initial: "J", color: "joya" },
  { id: 2, name: "Nova", initial: "N", color: "nova" },
];

/** Jour où faire les tâches des exemples : assez loin pour qu'elles ne soient jamais en retard. */
const FAR_AWAY = "2099-12-14";

const vaisselle: Task = {
  id: 1,
  name: "Vaisselle",
  description: "évier",
  recurrence: "DAILY",
  preferredDayOfWeek: null,
  assigneeId: 1,
  done: false,
  dueFrom: null,
  dueOn: FAR_AWAY,
};
const aspirateur: Task = {
  id: 2,
  name: "Aspirateur",
  description: "salon",
  recurrence: "WEEKLY",
  preferredDayOfWeek: 1,
  assigneeId: 2,
  done: false,
  dueFrom: null,
  dueOn: FAR_AWAY,
};

const card = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

/** Assez loin pour être toujours dans le futur, sans figer l'horloge. */
const NEXT_RESET = "2099-12-14T06:00:00Z";

describe("TaskList", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows each task with its recurrence, the day it is due and its assignee", async () => {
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
    expect(card("Aspirateur")).toHaveTextContent("hebdo · le lun. 14 déc.");
    expect(card("Aspirateur")).toHaveTextContent("Nova");
  });

  it("shows a task the API sends without dueOn, without crashing the list", async () => {
    // ancienne API, antérieure à dueOn
    const withoutDueOn = { ...aspirateur, dueOn: undefined } as unknown as Task;
    get.mockResolvedValue({ data: [withoutDueOn, vaisselle] });
    render(<TaskList roommates={roommates} />);

    expect(await screen.findByText("Aspirateur")).toBeInTheDocument();
    expect(card("Vaisselle")).toBeInTheDocument();
    expect(card("Aspirateur")).toHaveTextContent("hebdo");
    expect(card("Aspirateur")).not.toHaveTextContent("en retard");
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

  it("offers to hand a task over to the next roommate only once it is done", async () => {
    get.mockResolvedValue({ data: [vaisselle, { ...aspirateur, done: true }] });
    render(<TaskList roommates={roommates} />);

    await screen.findByText("Vaisselle");
    // Vaisselle (Joya, non faite) passerait à Nova ; Aspirateur (Nova, faite) passe à Joya
    expect(screen.queryByRole("button", { name: "Passer à Nova" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Passer à Joya" })).toBeInTheDocument();
  });

  it("hands a done task over after confirmation; it is due from the next reset", async () => {
    get.mockResolvedValue({ data: [{ ...aspirateur, done: true }] });
    post.mockResolvedValue({ data: { ...aspirateur, assigneeId: 1, done: false, dueFrom: NEXT_RESET } });
    render(<TaskList roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: "Passer à Joya" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Passer « Aspirateur » à Joya ?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirmer" }));

    expect(post).toHaveBeenCalledWith("/tasks/2/rotation");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(card("Aspirateur")).toHaveTextContent("Joya");
    expect(card("Aspirateur")).toHaveTextContent("à partir du");
    expect(within(card("Aspirateur")).getByText("Aspirateur")).not.toHaveClass("line-through");
  });

  it("does nothing when the confirmation is cancelled", async () => {
    get.mockResolvedValue({ data: [{ ...aspirateur, done: true }] });
    render(<TaskList roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: "Passer à Joya" }));
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Annuler" }));

    expect(post).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(card("Aspirateur")).toHaveTextContent("Nova");
  });

  it("reloads the tasks when the task was unchecked in the meantime (422)", async () => {
    get.mockResolvedValueOnce({ data: [{ ...aspirateur, done: true }] }).mockResolvedValueOnce({ data: [aspirateur] });
    post.mockRejectedValue({
      isAxiosError: true,
      response: { status: 422, data: { type: "urn:coloc:problem:task-not-done" } },
    });
    render(<TaskList roommates={roommates} />);

    await userEvent.click(await screen.findByRole("button", { name: "Passer à Joya" }));
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Confirmer" }));

    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Passer à Joya" })).not.toBeInTheDocument());
  });

  it("shows a task handed over early as upcoming", async () => {
    get.mockResolvedValue({ data: [{ ...aspirateur, dueFrom: NEXT_RESET }, vaisselle] });
    render(<TaskList roommates={roommates} />);

    expect(await screen.findByText("Vaisselle")).toBeInTheDocument();
    expect(card("Aspirateur")).toHaveTextContent("à partir du");
    expect(card("Vaisselle")).not.toHaveTextContent("à partir du");
  });

  it("makes the upcoming or due date stand out from the recurrence and description", async () => {
    get.mockResolvedValue({ data: [{ ...aspirateur, dueFrom: NEXT_RESET }, vaisselle] });
    render(<TaskList roommates={roommates} />);

    const upcoming = await screen.findByText(/^à partir du/);
    const due = screen.getByText(/^d'ici le/);
    expect(card("Aspirateur")).toContainElement(upcoming);
    expect(card("Vaisselle")).toContainElement(due);
    for (const status of [upcoming, due]) {
      expect(status).toHaveClass("text-ink", "font-medium");
    }
  });

  it("shows the preferred day only inside a date, never on its own", async () => {
    get.mockResolvedValue({
      data: [aspirateur, { ...vaisselle, recurrence: "WEEKLY", preferredDayOfWeek: 3, done: true }],
    });
    render(<TaskList roommates={roommates} />);

    expect(await screen.findByText("Aspirateur")).toBeInTheDocument();
    expect(card("Aspirateur")).toHaveTextContent("hebdo · le lun. 14 déc.");
    expect(card("Aspirateur")).not.toHaveTextContent("Lun");
    // Faite : ni date, ni jour suggéré
    expect(card("Vaisselle")).toHaveTextContent("hebdo");
    expect(card("Vaisselle")).not.toHaveTextContent(/Mer|mer\.|déc\./);
  });

  it("highlights how late an undone task is, and says nothing once it is done", async () => {
    const longAgo = "2000-01-03";
    get.mockResolvedValue({
      data: [
        { ...aspirateur, dueOn: longAgo },
        { ...vaisselle, dueOn: longAgo, done: true },
      ],
    });
    render(<TaskList roommates={roommates} />);

    const late = await screen.findByText(/en retard de/);
    expect(card("Aspirateur")).toContainElement(late);
    expect(late).toHaveClass("text-destructive");
    expect(card("Vaisselle")).not.toHaveTextContent("en retard");
  });
});
