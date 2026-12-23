import { NextResponse } from "next/server"
import { aiErrorResponse, authenticateAiRequest } from "@/lib/ai-auth"
import { listCategories } from "@/lib/ai-publishing"

export async function GET(request: Request) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    try {
        const categories = await listCategories()
        return NextResponse.json({ categories })
    } catch (error) {
        return aiErrorResponse(error)
    }
}

