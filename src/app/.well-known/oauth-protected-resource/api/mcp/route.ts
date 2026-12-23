import { protectedResourceMetadataResponse } from "@/lib/mcp-oauth"

export async function GET() {
    return protectedResourceMetadataResponse()
}

