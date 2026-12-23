import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { getSiteUrl } from "@/lib/site-url"

const ALLOWED_REDIRECT_HOSTS = new Set([
    "chatgpt.com",
    "chat.openai.com",
    "platform.openai.com",
    "claude.ai",
])

interface BaseTokenPayload {
    typ: "cl" | "code" | "at" | "rt"
    exp: number
}

export interface DcrClientPayload extends BaseTokenPayload {
    typ: "cl"
    name: string
    uris: string[]
}

export interface AuthCodePayload extends BaseTokenPayload {
    typ: "code"
    cid: string
    uri: string
    ch: string
    scp: string
    uid: string
}

export interface AccessTokenPayload extends BaseTokenPayload {
    typ: "at"
    cid: string
    uid: string
    scp: string
}

export interface RefreshTokenPayload extends BaseTokenPayload {
    typ: "rt"
    cid: string
    uid: string
    scp: string
}

function getSigningSecret(): string | null {
    return process.env.THISHVERSE_AI_API_KEY?.trim() || null
}

function signToken<T extends BaseTokenPayload>(prefix: string, payload: T): string {
    const secret = getSigningSecret()
    if (!secret) {
        throw new Error("THISHVERSE_AI_API_KEY is not configured on the server.")
    }

    const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")
    const sig = createHmac("sha256", secret).update(`${prefix}.${body}`).digest("base64url")
    return `${prefix}.${body}.${sig}`
}

function verifyToken<T extends BaseTokenPayload>(
    token: string,
    expectedPrefix: string,
    expectedType: T["typ"]
): T | null {
    const secret = getSigningSecret()
    if (!secret) return null

    const parts = token.split(".")
    if (parts.length !== 3) return null

    const [prefix, body, sig] = parts
    if (prefix !== expectedPrefix) return null

    const expectedSig = createHmac("sha256", secret).update(`${prefix}.${body}`).digest("base64url")
    const a = Buffer.from(sig, "utf8")
    const b = Buffer.from(expectedSig, "utf8")
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return null
    }

    try {
        const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T
        if (parsed.typ !== expectedType) return null
        if (typeof parsed.exp !== "number" || Date.now() / 1000 > parsed.exp) return null
        return parsed
    } catch {
        return null
    }
}

export function isAllowedRedirectUri(rawUri: string): boolean {
    try {
        const parsed = new URL(rawUri)
        if (parsed.protocol === "https:" && ALLOWED_REDIRECT_HOSTS.has(parsed.hostname)) {
            return true
        }
        if (
            (parsed.protocol === "http:" || parsed.protocol === "https:") &&
            (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
        ) {
            return true
        }

        const extraOrigins = (process.env.MCP_ALLOWED_REDIRECT_ORIGINS || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        if (extraOrigins.includes(parsed.origin)) {
            return true
        }

        return false
    } catch {
        return false
    }
}

export function registerDcrClient(input: {
    client_name?: string
    redirect_uris?: string[]
    token_endpoint_auth_method?: string
}) {
    const redirectUris = Array.isArray(input.redirect_uris)
        ? input.redirect_uris.filter((u): u is string => typeof u === "string" && isAllowedRedirectUri(u))
        : []

    if (redirectUris.length === 0) {
        throw new Error("At least one valid HTTPS redirect_uri (e.g. https://chatgpt.com/...) is required.")
    }

    const clientName = (input.client_name || "MCP Client").trim().slice(0, 100)
    const now = Math.floor(Date.now() / 1000)

    const clientId = signToken<DcrClientPayload>("tv_cl", {
        typ: "cl",
        name: clientName,
        uris: redirectUris,
        exp: now + 60 * 60 * 24 * 365, // 1 year
    })

    const authMethod = input.token_endpoint_auth_method || "none"
    const secret = getSigningSecret()
    const clientSecret =
        authMethod !== "none" && secret
            ? createHmac("sha256", secret).update(`secret:${clientId}`).digest("base64url")
            : undefined

    return {
        client_id: clientId,
        ...(clientSecret ? { client_secret: clientSecret, client_secret_expires_at: 0 } : {}),
        client_id_issued_at: now,
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: authMethod,
    }
}

export function validateOAuthClient(
    clientId: string,
    redirectUri: string
): { valid: boolean; clientName: string; reason?: string } {
    if (!clientId || !redirectUri) {
        return { valid: false, clientName: "Unknown", reason: "Missing client_id or redirect_uri." }
    }

    if (!isAllowedRedirectUri(redirectUri)) {
        return { valid: false, clientName: "Unknown", reason: "redirect_uri is not on the allowed callback domain list." }
    }

    if (clientId.startsWith("tv_cl.")) {
        const payload = verifyToken<DcrClientPayload>(clientId, "tv_cl", "cl")
        if (!payload) {
            return { valid: false, clientName: "Unknown", reason: "Invalid or expired DCR client_id." }
        }
        if (!payload.uris.includes(redirectUri)) {
            return { valid: false, clientName: payload.name, reason: "redirect_uri does not match registered client." }
        }
        return { valid: true, clientName: payload.name }
    }

    const configuredClientId = process.env.MCP_OAUTH_CLIENT_ID?.trim()
    if (configuredClientId && clientId === configuredClientId) {
        return { valid: true, clientName: "ThishVerse Custom Client" }
    }

    // Support CIMD URL-based client identifiers hosted on OpenAI / Anthropic domains
    try {
        const parsed = new URL(clientId)
        if (parsed.protocol === "https:" && ALLOWED_REDIRECT_HOSTS.has(parsed.hostname)) {
            return { valid: true, clientName: parsed.hostname }
        }
    } catch {
        // Not a URL client_id
    }

    return {
        valid: false,
        clientName: "Unknown",
        reason: "Unrecognized client_id. Use Dynamic Client Registration (Retry discovery) or configure MCP_OAUTH_CLIENT_ID.",
    }
}

export function issueAuthorizationCode(params: {
    clientId: string
    redirectUri: string
    codeChallenge: string
    scope: string
    userId: string
}): string {
    const now = Math.floor(Date.now() / 1000)
    return signToken<AuthCodePayload>("tv_code", {
        typ: "code",
        cid: params.clientId,
        uri: params.redirectUri,
        ch: params.codeChallenge,
        scp: params.scope || "posts:read posts:write",
        uid: params.userId,
        exp: now + 300, // 5 minutes
    })
}

export function exchangeAuthorizationCode(params: {
    code: string
    clientId: string
    redirectUri: string
    codeVerifier: string
}) {
    const payload = verifyToken<AuthCodePayload>(params.code, "tv_code", "code")
    if (!payload) {
        throw new Error("Invalid or expired authorization code.")
    }
    if (payload.cid !== params.clientId) {
        throw new Error("client_id mismatch.")
    }
    if (payload.uri !== params.redirectUri) {
        throw new Error("redirect_uri mismatch.")
    }

    const computedChallenge = createHash("sha256").update(params.codeVerifier, "utf8").digest("base64url")
    const a = Buffer.from(computedChallenge, "utf8")
    const b = Buffer.from(payload.ch, "utf8")
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
        throw new Error("Invalid PKCE code_verifier.")
    }

    return issueTokenPair(payload.cid, payload.uid, payload.scp)
}

export function refreshOAuthToken(params: { refreshToken: string; clientId?: string }) {
    const payload = verifyToken<RefreshTokenPayload>(params.refreshToken, "tv_rt", "rt")
    if (!payload) {
        throw new Error("Invalid or expired refresh token.")
    }
    if (params.clientId && payload.cid !== params.clientId) {
        throw new Error("client_id mismatch.")
    }

    return issueTokenPair(payload.cid, payload.uid, payload.scp)
}

function issueTokenPair(clientId: string, userId: string, scope: string) {
    const now = Math.floor(Date.now() / 1000)
    const accessTtl = 60 * 60 * 24 // 24 hours
    const refreshTtl = 60 * 60 * 24 * 30 // 30 days

    const access_token = signToken<AccessTokenPayload>("tv_at", {
        typ: "at",
        cid: clientId,
        uid: userId,
        scp: scope,
        exp: now + accessTtl,
    })

    const refresh_token = signToken<RefreshTokenPayload>("tv_rt", {
        typ: "rt",
        cid: clientId,
        uid: userId,
        scp: scope,
        exp: now + refreshTtl,
    })

    return {
        access_token,
        token_type: "Bearer",
        expires_in: accessTtl,
        refresh_token,
        scope,
    }
}

export function verifyOAuthAccessToken(token: string): AccessTokenPayload | null {
    if (!token.startsWith("tv_at.")) return null
    return verifyToken<AccessTokenPayload>(token, "tv_at", "at")
}

export function protectedResourceMetadataResponse() {
    const siteUrl = getSiteUrl()
    return NextResponse.json(
        {
            resource: `${siteUrl}/api/mcp`,
            authorization_servers: [siteUrl],
            bearer_methods_supported: ["header"],
            scopes_supported: ["posts:read", "posts:write"],
        },
        {
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Cache-Control": "public, s-maxage=3600",
            },
        }
    )
}

