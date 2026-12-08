import type { Roommate } from "#/features/roommate/types/roommate.ts";
import type { Task } from "#/features/task/types/task.ts";
import type { Dispatch, SetStateAction } from "react";
import type { Skin } from "#/shared/components/ui.tsx";

export interface TaskListProps {
  roommates: Roommate[];
}

export interface TaskCardProps {
  task: Task;
  setTasks: Dispatch<SetStateAction<Task[]>>;
  roommate?: Roommate;
  /** Colocataire à qui la tâche passera à la prochaine rotation. */
  next?: Roommate;
  skin: Skin;
}

export interface TaskRotationButtonProps {
  task: Task;
  next: Roommate;
  setTasks: Dispatch<SetStateAction<Task[]>>;
}
