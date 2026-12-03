import * as axios from "axios"
import {apiClient} from "#/api-client.ts"

export type JoinResult = "ok" | "invalid-code" | "error"

export const accessService = {
    /** Échange le code du lien d'invitation contre le cookie d'accès (posé par l'API, HttpOnly). */
    join: async (code: string): Promise<JoinResult> => {
        try {
            await apiClient.post("/access", {code})
            return "ok"
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                return "invalid-code"
            }
            return "error"
        }
    },
}
