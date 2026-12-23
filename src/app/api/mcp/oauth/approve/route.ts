import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { issueAuthorizationCode, validateOAuthClient } from "@/lib/mcp-oauth"

export async function POST(request: Request) {
    const formData = await request.formData()
    const clientId = String(formData.get("client_id") || "")
    const redirectUri = String(formData.get("redirect_uri") || "")
    const codeChallenge = String(formData.get("code_challenge") || "")
    const state = String(formData.get("state") || "")
    const scope = String(formData.get("scope") || "posts:read posts:write")

    const clientCheck = validateOAuthClient(clientId, redirectUri)
    if (!clientCheck.valid || !codeChallenge) {
        return NextResponse.json({ error: "Invalid OAuth approval request." }, { status: 400 })
    }

    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 })
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle()

    if (!profile || profile.role !== "admin") {
        return NextResponse.json({ error: "Admin role required." }, { status: 403 })
    }

    const code = issueAuthorizationCode({
        clientId,
        redirectUri,
        codeChallenge,
        scope,
        userId: user.id,
    })

    const callbackUrl = new URL(redirectUri)
    callbackUrl.searchParams.set("code", code)
    if (state) {
        callbackUrl.searchParams.set("state", state)
    }

    return NextResponse.redirect(callbackUrl.toString(), 303)
}

