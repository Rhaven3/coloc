import { taskService } from "#/features/task/task-service.ts";
import type { TaskCardProps } from "#/features/task/types/task-props.ts";
import { Avatar } from "#/shared/components/ui/Avatar.tsx";
import { dueFromLabel, dueStatus, recurrenceLabels, upcomingFrom } from "#/features/task/types/task.ts";
import { TaskRotationButton } from "#/features/task/components/task-rotation-button.tsx";

/**
 * Carte d'une tâche : un bouton pour la cocher ou la décocher et, une fois faite, un bouton pour la passer au suivant
 * (deux boutons côte à côte : un bouton ne peut pas en contenir un autre).
 */
export function TaskCard({ task, setTasks, roommate, next, skin }: TaskCardProps) {
  const upcoming = upcomingFrom(task);
  const due = dueStatus(task);
  return (
    <div
      className={`flex items-center rounded-xl border border-line bg-panel transition-colors duration-200 ${skin.hover}`}
    >
      <button
        type="button"
        onClick={() => taskService.toggleTask(task, setTasks)}
        className="group flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left"
      >
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg ${skin.soft} ${upcoming ? "opacity-50" : ""}`}
        >
          <span
            className={
              task.done
                ? `size-4 rounded-full ${skin.bg}`
                : `size-4 rounded border-2 border-current ${skin.text} transition-opacity duration-200 group-hover:opacity-60`
            }
          />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`block truncate text-[15px] max-md:font-bold lg:text-[13px] font-medium max-md:text-center ${task.done ? "text-sub line-through" : ""}`}
          >
            {task.name}
          </span>
          <span className="block truncate text-[12px] max-md:text-center  text-sub lg:hidden">{task.description}</span>

          <span className="block truncate text-[11px] max-md:text-center text-sub">
            <span className={"max-md:hidden"}>{task.description} ·</span> {recurrenceLabels[task.recurrence]}
            {/* La date (à venir, à faire, retard) ressort sur la récurrence et la description */}
            {upcoming && (
              <>
                {" · "}
                <span className="font-medium text-ink">{dueFromLabel(upcoming)}</span>
              </>
            )}
            {due && (
              <>
                {" · "}
                <span className={`font-medium ${due.late ? "text-destructive" : "text-ink"}`}>{due.label}</span>
              </>
            )}
          </span>
        </span>
        <span className="flex items-center gap-1.5">
          <Avatar roommate={roommate} />
          <span className={`text-[11px]  font-medium ${skin.text}`}>{roommate?.name ?? ""}</span>
        </span>
      </button>
      {task.done && next && <TaskRotationButton task={task} next={next} setTasks={setTasks} />}
    </div>
  );
}
