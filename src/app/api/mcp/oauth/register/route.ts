import { NextResponse } from "next/server"
import { registerDcrClient } from "@/lib/mcp-oauth"

export async function POST(request: Request) {
    if (!process.env.THISHVERSE_AI_API_KEY?.trim()) {
        return NextResponse.json(
            { error: "server_error", error_description: "THISHVERSE_AI_API_KEY is not configured." },
            { status: 503 }
        )
    }

    try {
        const body = (await request.json()) as {
            client_name?: string
            redirect_uris?: string[]
            token_endpoint_auth_method?: string
        }
        const registered = registerDcrClient(body)
        return NextResponse.json(registered, { status: 201 })
    } catch (error) {
        const message = error instanceof Error ? error.message : "Invalid client registration request"
        return NextResponse.json(
            { error: "invalid_client_metadata", error_description: message },
            { status: 400 }
        )
    }
}

