import type {Roommate} from "#/features/roommate/types/roommate.ts";
import {skin} from "#/shared/components/ui.tsx";

export function Avatar({roommate, size = "md"}: {
    roommate: Roommate | undefined;
    size?: "sm" | "md";
}) {
    const s = size === "sm" ? "size-4 text-[9px]" : "size-6 text-[10px]";
    // skin() renvoie undefined (malgré son type `Skin`) si la couleur du colocataire n'a pas de skin.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    const bg = skin(roommate)?.bg ?? "";
    return (
        <span
            className={`${s} ${bg} grid place-items-center rounded-full font-bold text-white`}
            aria-hidden="true"
        >
      {roommate?.initial}
    </span>
    );
}
