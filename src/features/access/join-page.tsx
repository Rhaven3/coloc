import {useEffect, useState} from "react";
import type {FormEvent} from "react";
import {Panel} from "#/shared/components/ui/Panel.tsx";
import {Button} from "#/shared/components/ui/button.tsx";
import {Input} from "#/shared/components/ui/input.tsx";
import {accessService} from "#/features/access/access-service.ts";
import type {JoinResult} from "#/features/access/access-service.ts";

type Status = "idle" | "pending" | Exclude<JoinResult, "ok">;

const messages: Record<Exclude<Status, "idle" | "pending">, string> = {
    "invalid-code": "Ce code n'est pas celui de la coloc : vérifie le lien d'invitation.",
    "error": "Impossible de joindre le serveur, réessaie dans un instant.",
};

/**
 * Page du lien d'invitation `/rejoindre#<code>`. Le code est placé après `#` : il n'est jamais envoyé au serveur
 * dans l'URL (ni journalisé, ni transmis dans l'en-tête Referer). Il est retiré de la barre d'adresse dès la lecture.
 */
export default function JoinPage() {
    const [status, setStatus] = useState<Status>("idle");
    const [code, setCode] = useState("");

    const join = async (candidate: string) => {
        setStatus("pending");
        const result = await accessService.join(candidate);
        if (result === "ok") {
            // Rechargement complet : les composants déjà montés (en-tête…) refont leurs appels avec le cookie.
            window.location.replace("/");
        } else {
            setStatus(result);
        }
    };

    useEffect(() => {
        const joinFromLink = () => {
            const fromLink = codeFrom(window.location.hash);
            if (fromLink) {
                window.history.replaceState(null, "", window.location.pathname);
                void join(fromLink);
            }
        };
        joinFromLink();
        // Lien d'invitation ouvert alors que la page est déjà affichée : seul le fragment change, sans rechargement.
        window.addEventListener("hashchange", joinFromLink);
        return () => window.removeEventListener("hashchange", joinFromLink);
    }, []);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        const candidate = codeFrom(code);
        if (candidate) {
            void join(candidate);
        }
    };

    return (
        <Panel title="Rejoindre la coloc" className="lg:col-span-6 lg:col-start-4">
            <p className="text-[13px] text-sub">
                L'accès est réservé aux colocataires : ouvre le lien d'invitation de la coloc, ou colle-le ici.
            </p>
            <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Input
                    aria-label="Lien d'invitation ou code d'accès"
                    placeholder="Lien d'invitation ou code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    aria-invalid={status === "invalid-code"}
                    autoComplete="off"
                />
                <Button type="submit" disabled={status === "pending" || codeFrom(code) === ""}>
                    {status === "pending" ? "Connexion…" : "Rejoindre"}
                </Button>
            </form>
            {status === "invalid-code" || status === "error" ? (
                <p role="alert" className="mt-2 text-[12px] text-red-600">{messages[status]}</p>
            ) : null}
        </Panel>
    );
}

/** Code d'accès tiré d'un lien d'invitation complet, d'un fragment `#code` ou du code seul. */
function codeFrom(input: string): string {
    const hash = input.lastIndexOf("#");
    const raw = (hash >= 0 ? input.slice(hash + 1) : input).trim();
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
}
