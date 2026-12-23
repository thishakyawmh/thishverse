import { NextResponse } from "next/server"
import { aiErrorResponse, authenticateAiRequest } from "@/lib/ai-auth"
import { createAiPost, listPosts, type CreateAiPostInput } from "@/lib/ai-publishing"

export async function GET(request: Request) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    try {
        const { searchParams } = new URL(request.url)
        const posts = await listPosts({
            language: searchParams.get("language") || undefined,
            status: searchParams.get("status") || undefined,
            search: searchParams.get("search") || undefined,
            limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined,
        })
        return NextResponse.json({ posts })
    } catch (error) {
        return aiErrorResponse(error)
    }
}

export async function POST(request: Request) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    try {
        const body = (await request.json()) as CreateAiPostInput
        const post = await createAiPost(body)
        return NextResponse.json({ post }, { status: 201 })
    } catch (error) {
        return aiErrorResponse(error)
    }
}

