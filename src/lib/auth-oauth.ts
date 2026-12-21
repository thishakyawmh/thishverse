export const GOOGLE_OAUTH_STATE_COOKIE = "thishverse_google_oauth"
export const GOOGLE_OAUTH_CALLBACK_PATH = "/auth/google/callback"

/**
 * Resolves the external request origin (handling reverse proxies such as Vercel).
 */
export function getRequestOrigin(request: Request): string {
    const url = new URL(request.url)
    const forwardedHost = request.headers.get("x-forwarded-host")
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https"

    if (forwardedHost) {
        const host = forwardedHost.split(",")[0].trim()
        const proto = forwardedProto.split(",")[0].trim()
        return `${proto}://${host}`
    }

    return url.origin
}

/**
 * Ensures post-login redirect targets stay strictly on local relative paths.
 */
export function sanitizeNextPath(rawNext: string | null | undefined, fallback = "/en"): string {
    if (rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")) {
        return rawNext
    }
    return fallback
}

