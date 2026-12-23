import { NextResponse } from "next/server"
import { getSiteUrl } from "@/lib/site-url"

export async function GET() {
    const siteUrl = getSiteUrl()

    return NextResponse.json(
        {
            issuer: siteUrl,
            authorization_endpoint: `${siteUrl}/api/mcp/oauth/authorize`,
            token_endpoint: `${siteUrl}/api/mcp/oauth/token`,
            registration_endpoint: `${siteUrl}/api/mcp/oauth/register`,
            response_types_supported: ["code"],
            response_modes_supported: ["query"],
            grant_types_supported: ["authorization_code", "refresh_token"],
            token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
            code_challenge_methods_supported: ["S256"],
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

