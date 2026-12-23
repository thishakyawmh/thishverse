import { NextResponse } from "next/server"
import { aiErrorResponse, authenticateAiRequest } from "@/lib/ai-auth"
import { getPostByIdOrSlug, updateAiPost, type UpdateAiPostInput } from "@/lib/ai-publishing"

interface RouteContext {
    params: Promise<{ id: string }>
}

export async function GET(request: Request, context: RouteContext) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    try {
        const { id } = await context.params
        const post = await getPostByIdOrSlug({ id })
        return NextResponse.json({ post })
    } catch (error) {
        return aiErrorResponse(error)
    }
}

export async function PATCH(request: Request, context: RouteContext) {
    const authError = authenticateAiRequest(request)
    if (authError) return authError

    try {
        const { id } = await context.params
        const body = (await request.json()) as UpdateAiPostInput
        const post = await updateAiPost(id, body)
        return NextResponse.json({ post })
    } catch (error) {
        return aiErrorResponse(error)
    }
}

