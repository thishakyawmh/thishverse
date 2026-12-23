import { NextResponse } from "next/server"
import { getSiteUrl } from "@/lib/site-url"

export async function GET(request: Request) {
    const incomingUrl = new URL(request.url)
    const targetUrl = new URL("/mcp/authorize", getSiteUrl())
    targetUrl.search = incomingUrl.search
    return NextResponse.redirect(targetUrl)
}

