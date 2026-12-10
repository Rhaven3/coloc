import { roommateService } from "#/features/roommate/roommate-service.ts";
import { getCurrentWeekNumber } from "#/shared/utils.ts";
import { useEffect, useState } from "react";
import type { Roommate } from "#/features/roommate/types/roommate.ts";
import { days } from "#/lib/utils.ts";
import Logo from "#/shared/components/logo.tsx";
import NotificationBell from "#/features/notification/notification-bell.tsx";

export default function HeaderApp() {
  const date = new Date();
  const jourActif = date.getDay();

  const [roommates, setRoommates] = useState<Roommate[]>([]);
  useEffect(() => {
    roommateService.getRoommates(setRoommates);
  }, []);

  return (
    <header className="rise flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-3 backdrop-blur-xl md:items-end md:p-4">
      <div className="flex items-center gap-3">
        <Logo />
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-lg font-extrabold tracking-tight">Coloc</h1>
            <span className="font-mono text-[11px] text-sub">· {roommates.length} colocataires</span>
          </div>
          <p className="text-[11px] text-sub">Tableau de bord · semaine {getCurrentWeekNumber()}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden gap-1 md:flex">
          {days.map((j, index) => (
            <span
              key={j.short}
              className={
                index == jourActif
                  ? "rounded-md bg-joya/10 px-2 py-1 text-[11px] font-semibold text-joya"
                  : "rounded-md px-2 py-1 text-[11px] font-medium text-sub"
              }
            >
              {j.short}
            </span>
          ))}
        </div>
        {/* En démo, les notifications ne sont pas encore simulées (#35) */}
        {import.meta.env.VITE_DEMO !== "true" && <NotificationBell roommates={roommates} />}
      </div>
    </header>
  );
}
