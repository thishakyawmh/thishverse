import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const postId = typeof body?.postId === "string" ? body.postId.trim() : ""
        const visitorId = typeof body?.visitorId === "string" ? body.visitorId.trim() : ""

        if (!UUID_REGEX.test(postId) || !UUID_REGEX.test(visitorId)) {
            return NextResponse.json({ error: "Invalid postId or visitorId" }, { status: 400 })
        }

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (!supabaseUrl || !serviceRoleKey) {
            return NextResponse.json({ error: "Supabase service credentials missing" }, { status: 500 })
        }

        const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false },
        })

        // Match Postgres CURRENT_DATE (UTC) and unique_post_visitor_date constraint
        const viewDate = new Date().toISOString().slice(0, 10)
        const { error } = await supabaseAdmin
            .from("post_views")
            .upsert(
                { post_id: postId, visitor_id: visitorId, view_date: viewDate },
                { onConflict: "post_id,visitor_id,view_date", ignoreDuplicates: true }
            )

        if (error) {
            console.error("Failed to insert post view:", error.message)
            return NextResponse.json({ error: error.message }, { status: 500 })
        }

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: "Invalid request payload" }, { status: 400 })
    }
}

