import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { AiPublishingError } from "@/lib/ai-publishing"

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
 * Verifies the private THISHVERSE_AI_API_KEY bearer token using constant-time digest comparison.
 * Returns null when authorized, or a NextResponse error when unconfigured or unauthorized.
 */
export function authenticateAiRequest(request: Request): NextResponse | null {
    const expectedKey = process.env.THISHVERSE_AI_API_KEY?.trim()
    if (!expectedKey) {
        return NextResponse.json(
            { error: "AI publishing API is not configured (missing THISHVERSE_AI_API_KEY)." },
            { status: 503 }
        )
    }

    const providedKey = extractToken(request)
    if (!providedKey) {
        return NextResponse.json(
            { error: "Unauthorized. Provide Authorization: Bearer <THISHVERSE_AI_API_KEY>." },
            { status: 401 }
        )
    }

    const expectedHash = sha256Buffer(expectedKey)
    const providedHash = sha256Buffer(providedKey)

    if (!timingSafeEqual(expectedHash, providedHash)) {
        return NextResponse.json({ error: "Unauthorized. Invalid API key." }, { status: 401 })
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
