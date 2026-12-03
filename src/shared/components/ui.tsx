import type {Roommate} from "#/features/roommate/types/roommate.ts";

export type Skin = {
    bg: string;
    text: string;
    soft: string;
    hover: string;
    badge: string;
};

// Classes écrites en toutes lettres pour rester détectables par Tailwind.
export const skins = {
    default: {
        bg: "bg-sub",
        text: "text-sub",
        soft: "bg-sub/10",
        hover: "hover:border-sub/40 hover:bg-sub/5",
        badge: "bg-sub/10 text-sub",
    },
    error: {
        bg: "bg-destructive",
        text: "text-destructive",
        soft: "bg-destructive/10",
        hover: "hover:border-destructive/40 hover:bg-destructive/5",
        badge: "bg-destructive/10 text-destructive",
    },
    joya: {
        bg: "bg-joya",
        text: "text-joya",
        soft: "bg-joya/10",
        hover: "hover:border-joya/40 hover:bg-joya/5",
        badge: "bg-joya/10 text-joya",
    },
    nova: {
        bg: "bg-nova",
        text: "text-nova",
        soft: "bg-nova/10",
        hover: "hover:border-nova/40 hover:bg-nova/5",
        badge: "bg-nova/10 text-nova",
    },
    lila: {
        bg: "bg-lila",
        text: "text-lila",
        soft: "bg-lila/10",
        hover: "hover:border-lila/40 hover:bg-lila/5",
        badge: "bg-lila/10 text-lila",
    },
    sola: {
        bg: "bg-sola",
        text: "text-sola",
        soft: "bg-sola/10",
        hover: "hover:border-sola/40 hover:bg-sola/5",
        badge: "bg-sola/10 text-sola",
    },
} satisfies Record<string, Skin>;

// La couleur d'un colocataire vient de l'API : elle peut ne correspondre à aucune skin (colocataire ajouté avec une
// nouvelle couleur). Le type Partial le rappelle à la lecture.
const skinsByColor: Partial<Record<string, Skin>> = skins;

/** Skin du colocataire, ou la skin par défaut s'il n'y en a pas (ou si sa couleur n'a pas de skin). */
export const skin = (r: Roommate | undefined | null): Skin => {
    if (r === undefined || r === null) {
        return skins.default
    }
    return skinsByColor[r.color] ?? skins.default
};
