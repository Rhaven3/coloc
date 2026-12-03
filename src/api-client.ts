import * as axios from "axios"

export const JOIN_PATH = "/rejoindre"

export const apiClient = axios.create({
    baseURL: "/api",
    headers: {"Content-Type": "application/json"},
    withCredentials: true
})

/**
 * Sans cookie d'accès, l'API répond 401 `urn:coloc:problem:unauthorized` sur toutes les routes : on envoie alors
 * le colocataire sur la page d'invitation. Les 401 des routes d'administration (HTTP Basic, avec un en-tête
 * `WWW-Authenticate`) et celui d'un code d'accès incorrect (`invalid-access-code`) ne sont pas concernés.
 */
apiClient.interceptors.response.use(undefined, (error: unknown) => {
    if (isMissingAccess(error) && window.location.pathname !== JOIN_PATH) {
        window.location.assign(JOIN_PATH)
    }
    return Promise.reject(error)
})

function isMissingAccess(error: unknown): boolean {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
        return false
    }
    const data: unknown = error.response.data
    const type = typeof data === "object" && data !== null && "type" in data ? data.type : undefined
    return type === "urn:coloc:problem:unauthorized" && !error.response.headers["www-authenticate"]
}
