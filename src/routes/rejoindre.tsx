import {createFileRoute} from "@tanstack/react-router";
import JoinPage from "#/features/access/join-page.tsx";

export const Route = createFileRoute("/rejoindre")({
    head: () => ({
        meta: [{title: "Rejoindre la coloc"}],
    }),
    component: JoinPage,
});
