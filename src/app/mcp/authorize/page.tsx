import Link from "next/link"
import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { ShieldCheck, AlertTriangle, Lock } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { validateOAuthClient } from "@/lib/mcp-oauth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
    title: "Authorize AI Access",
    robots: { index: false, follow: false },
}

interface AuthorizePageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>
}

function getParam(params: Record<string, string | string[] | undefined>, key: string): string {
    const val = params[key]
    return typeof val === "string" ? val : Array.isArray(val) ? val[0] || "" : ""
}

export default async function McpAuthorizePage({ searchParams }: AuthorizePageProps) {
    const params = await searchParams
    const clientId = getParam(params, "client_id")
    const redirectUri = getParam(params, "redirect_uri")
    const responseType = getParam(params, "response_type")
    const codeChallenge = getParam(params, "code_challenge")
    const codeChallengeMethod = getParam(params, "code_challenge_method") || "S256"
    const state = getParam(params, "state")
    const scope = getParam(params, "scope") || "posts:read posts:write"

    const clientCheck = validateOAuthClient(clientId, redirectUri)

    if (!clientCheck.valid || responseType !== "code" || !codeChallenge || codeChallengeMethod !== "S256") {
        const errorReason = !clientCheck.valid
            ? clientCheck.reason
            : responseType !== "code"
                ? "Unsupported response_type (expected 'code')."
                : "PKCE with S256 code_challenge is required."

        return (
            <main className="min-h-screen flex items-center justify-center p-6 bg-background">
                <Card className="w-full max-w-md border-destructive/40">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-destructive">
                            <AlertTriangle className="h-5 w-5" />
                            Invalid OAuth Request
                        </CardTitle>
                        <CardDescription>{errorReason}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild variant="outline" className="w-full">
                            <Link href="/en">Return to ThishVerse</Link>
                        </Button>
                    </CardContent>
                </Card>
            </main>
        )
    }

    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    const queryPairs = new URLSearchParams()
    for (const [key, rawValue] of Object.entries(params)) {
        const val = typeof rawValue === "string" ? rawValue : Array.isArray(rawValue) ? rawValue[0] : undefined
        if (val !== undefined) queryPairs.set(key, val)
    }
    const currentAuthorizeUrl = `/mcp/authorize?${queryPairs.toString()}`

    if (!user) {
        redirect(`/auth/signin?next=${encodeURIComponent(currentAuthorizeUrl)}`)
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("role, email, full_name")
        .eq("id", user.id)
        .maybeSingle()

    if (!profile || profile.role !== "admin") {
        return (
            <main className="min-h-screen flex items-center justify-center p-6 bg-background">
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Lock className="h-5 w-5 text-amber-500" />
                            Admin Access Required
                        </CardTitle>
                        <CardDescription>
                            Signed in as {user.email}. Only a ThishVerse administrator can authorize external AI publishing tools.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex gap-3">
                        <Button asChild variant="outline" className="flex-1">
                            <Link href="/en">Back to Home</Link>
                        </Button>
                    </CardContent>
                </Card>
            </main>
        )
    }

    const callbackHost = new URL(redirectUri).hostname
    const denyUrl = new URL(redirectUri)
    denyUrl.searchParams.set("error", "access_denied")
    if (state) denyUrl.searchParams.set("state", state)

    return (
        <main className="min-h-screen flex items-center justify-center p-6 bg-background">
            <Card className="w-full max-w-md shadow-xl">
                <CardHeader className="space-y-2">
                    <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <ShieldCheck className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-xl">Connect {clientCheck.clientName} to ThishVerse</CardTitle>
                    <CardDescription>
                        Signed in as <strong>{profile.email || user.email}</strong>. Approving allows{" "}
                        <strong>{callbackHost}</strong> to access your ThishVerse MCP server.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    <div className="rounded-lg border bg-muted/30 p-3.5 text-sm space-y-1.5">
                        <p className="font-semibold text-foreground">Permissions requested:</p>
                        <ul className="list-disc pl-5 text-muted-foreground space-y-1 text-xs">
                            <li>List categories and existing posts</li>
                            <li>Read post drafts and published Markdown</li>
                            <li>Create new posts (saved as draft by default) and update posts</li>
                        </ul>
                    </div>

                    <form method="POST" action="/api/mcp/oauth/approve" className="flex gap-3">
                        <input type="hidden" name="client_id" value={clientId} />
                        <input type="hidden" name="redirect_uri" value={redirectUri} />
                        <input type="hidden" name="code_challenge" value={codeChallenge} />
                        <input type="hidden" name="state" value={state} />
                        <input type="hidden" name="scope" value={scope} />

                        <Button asChild type="button" variant="outline" className="flex-1">
                            <a href={denyUrl.toString()}>Deny</a>
                        </Button>
                        <Button type="submit" className="flex-1">
                            Approve &amp; Connect
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </main>
    )
}

