import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { AiPublishingError } from "@/lib/ai-publishing"
import { verifyOAuthAccessToken } from "@/lib/mcp-oauth"
import { getSiteUrl } from "@/lib/site-url"

function sha256Buffer(value: string): Buffer {
    return createHash("sha256").update(value, "utf8").digest()
}

function extractToken(request: Request): string | null {
    const authHeader = request.headers.get("authorization")
    if (authHeader) {
        const match = authHeader.match(/^Bearer\s+(.+)$/i)
        if (match?.[1]) return match[1].trim()
    }

    const apiKeyHeader = request.headers.get("x-api-key")
    if (apiKeyHeader?.trim()) {
        return apiKeyHeader.trim()
    }

    return null
}

/**
 * Verifies either the static THISHVERSE_AI_API_KEY bearer token or a signed MCP OAuth access token.
 * Includes RFC 9728 WWW-Authenticate discovery headers on 401 responses for ChatGPT OAuth discovery.
 */
export function authenticateAiRequest(request: Request): NextResponse | null {
    const expectedKey = process.env.THISHVERSE_AI_API_KEY?.trim()
    if (!expectedKey) {
        return NextResponse.json(
            { error: "AI publishing API is not configured (missing THISHVERSE_AI_API_KEY)." },
            { status: 503 }
        )
    }

    const wwwAuthHeader = `Bearer resource_metadata="${getSiteUrl()}/.well-known/oauth-protected-resource"`
    const providedKey = extractToken(request)
    if (!providedKey) {
        return NextResponse.json(
            { error: "Unauthorized. Provide Authorization: Bearer token." },
            { status: 401, headers: { "WWW-Authenticate": wwwAuthHeader } }
        )
    }

    if (verifyOAuthAccessToken(providedKey)) {
        return null
    }

    const expectedHash = sha256Buffer(expectedKey)
    const providedHash = sha256Buffer(providedKey)

    if (!timingSafeEqual(expectedHash, providedHash)) {
        return NextResponse.json(
            { error: "Unauthorized. Invalid or expired token." },
            { status: 401, headers: { "WWW-Authenticate": wwwAuthHeader } }
        )
    }

    return null
}

export function aiErrorResponse(error: unknown): NextResponse {
    if (error instanceof AiPublishingError) {
        return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    const message = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json({ error: message }, { status: 500 })
}
