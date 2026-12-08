import { isAxiosError } from "axios";
import type { Dispatch, SetStateAction } from "react";
import { apiClient } from "#/api-client.ts";
import type { Problem, UpdateTask } from "#/api/types.ts";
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
  /**
   * Passe une tâche faite au colocataire suivant, sans attendre la réinitialisation : elle n'est à faire qu'à partir
   * de la prochaine (`dueFrom`). Si elle a été décochée entre-temps (422), la liste est rechargée.
   */
  rotateTask: async (task: Task, setTasks: Dispatch<SetStateAction<Task[]>>) => {
    try {
      const response = await apiClient.post<Task>(`/tasks/${task.id}/rotation`);
      const updated = response.data;
      setTasks((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t)));
    } catch (error) {
      if (isAxiosError<Problem>(error) && error.response?.data.type === "urn:coloc:problem:task-not-done") {
        await taskService.getTasks(setTasks);
        return;
      }
      throw error;
    }
  },
};
