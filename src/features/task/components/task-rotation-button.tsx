import { ArrowRightLeft } from "lucide-react";
import { useState } from "react";
import { taskService } from "#/features/task/task-service.ts";
import type { TaskRotationButtonProps } from "#/features/task/types/task-props.ts";
import { Button } from "#/shared/components/ui/button.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#/shared/components/ui/dialog.tsx";

/** Passe une tâche faite au colocataire suivant, après confirmation (l'action ne s'annule pas en un clic). */
export function TaskRotationButton({ task, next, setTasks }: TaskRotationButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const label = `Passer à ${next.name}`;

  const confirm = async () => {
    setPending(true);
    try {
      await taskService.rotateTask(task, setTasks);
      setOpen(false);
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} title={label} className="mr-2 text-sub">
          <ArrowRightLeft />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Passer « {task.name} » à {next.name} ?
          </DialogTitle>
          <DialogDescription>
            La tâche sera remise à faire pour {next.name}, à partir de la prochaine réinitialisation : pas besoin de la
            refaire avant.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Annuler</Button>
          </DialogClose>
          <Button onClick={confirm} disabled={pending}>
            Confirmer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
