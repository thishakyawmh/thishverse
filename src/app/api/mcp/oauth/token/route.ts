import { NextResponse } from "next/server"
import { exchangeAuthorizationCode, refreshOAuthToken } from "@/lib/mcp-oauth"

async function parseTokenBody(request: Request): Promise<Record<string, string>> {
    const contentType = request.headers.get("content-type") || ""
    const params: Record<string, string> = {}

    if (contentType.includes("application/json")) {
        const json = (await request.json()) as Record<string, unknown>
        for (const [key, val] of Object.entries(json)) {
            if (typeof val === "string") params[key] = val
        }
    } else {
        const text = await request.text()
        const form = new URLSearchParams(text)
        form.forEach((value, key) => {
            params[key] = value
        })
    }

    // Extract Basic Auth client credentials if provided via Authorization header
    const auth = request.headers.get("authorization")
    if (auth?.toLowerCase().startsWith("basic ")) {
        try {
            const decoded = Buffer.from(auth.slice(6).trim(), "base64").toString("utf8")
            const idx = decoded.indexOf(":")
            if (idx > 0 && !params.client_id) {
                params.client_id = decodeURIComponent(decoded.slice(0, idx))
            }
        } catch {
            // Ignore malformed Basic header
        }
    }

    return params
}

export async function POST(request: Request) {
    try {
        const params = await parseTokenBody(request)
        const grantType = params.grant_type

        if (grantType === "authorization_code") {
            const tokenResponse = exchangeAuthorizationCode({
                code: params.code || "",
                clientId: params.client_id || "",
                redirectUri: params.redirect_uri || "",
                codeVerifier: params.code_verifier || "",
            })
            return NextResponse.json(tokenResponse, {
                headers: { "Cache-Control": "no-store" },
            })
        }

        if (grantType === "refresh_token") {
            const tokenResponse = refreshOAuthToken({
                refreshToken: params.refresh_token || "",
                clientId: params.client_id,
            })
            return NextResponse.json(tokenResponse, {
                headers: { "Cache-Control": "no-store" },
            })
        }

        return NextResponse.json(
            { error: "unsupported_grant_type", error_description: "Use authorization_code or refresh_token." },
            { status: 400 }
        )
    } catch (error) {
        const message = error instanceof Error ? error.message : "Invalid token request"
        return NextResponse.json(
            { error: "invalid_grant", error_description: message },
            { status: 400 }
        )
    }
}

