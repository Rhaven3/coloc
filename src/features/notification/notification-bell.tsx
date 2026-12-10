import { Bell, BellOff } from "lucide-react";
import NotificationSettings from "#/features/notification/notification-settings.tsx";
import { useNotificationsEnabled } from "#/features/notification/notification-storage.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";
import { Button } from "#/shared/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#/shared/components/ui/dialog.tsx";

/** Cloche de l'en-tête : montre si les notifications sont activées sur cet appareil et ouvre leurs réglages. */
export default function NotificationBell({ roommates }: { roommates: Roommate[] }) {
  const enabled = useNotificationsEnabled();

  return (
    <Dialog>
      <DialogTrigger asChild>
        {/* Plus grande sur téléphone : cible tactile de 44 px */}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Notifications"
          data-enabled={enabled}
          className="size-11 [&_svg:not([class*='size-'])]:size-6 md:size-8 md:[&_svg:not([class*='size-'])]:size-4"
        >
          {enabled ? <Bell aria-hidden /> : <BellOff aria-hidden className="text-sub" />}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>Sur cet appareil : tâches à faire, stock bas…</DialogDescription>
        </DialogHeader>
        {/* Monté à chaque ouverture : l'état de l'appareil est relu à jour. */}
        <NotificationSettings roommates={roommates} />
      </DialogContent>
    </Dialog>
  );
}
