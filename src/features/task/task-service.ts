import type { Dispatch, SetStateAction } from "react";
import { apiClient } from "#/api-client.ts";
import type { UpdateTask } from "#/api/types.ts";
import { sortTasks } from "#/features/task/types/task.ts";
import type { Task } from "#/features/task/types/task.ts";

export const taskService = {
  getTasks: async (setTasks: Dispatch<SetStateAction<Task[]>>) => {
    const response = await apiClient.get<Task[]>(`/tasks`);
    setTasks(sortTasks(response.data));
  },
  /** Coche ou décoche la tâche ; l'API ne renvoie que la tâche modifiée, qui remplace l'ancienne dans la liste. */
  toggleTask: async (task: Task, setTasks: Dispatch<SetStateAction<Task[]>>) => {
    const body: UpdateTask = { done: !task.done };
    const response = await apiClient.patch<Task>(`/tasks/${task.id}`, body);
    const updated = response.data;
    setTasks((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t)));
  },
};
