"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"

function AuthErrorContent() {
    const searchParams = useSearchParams()
    const error = searchParams.get("error")

    return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="max-w-md w-full p-8 text-center">
                <div className="mb-6 flex justify-center">
                    <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
                        <AlertCircle className="h-8 w-8 text-destructive" />
                    </div>
                </div>
                <h1 className="text-2xl font-bold mb-2">Authentication Error</h1>
                <p className="text-muted-foreground mb-4">
                    There was a problem signing you in.
                </p>

                {error && (
                    <div className="mb-6 px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/20 text-left">
                        <p className="text-xs font-mono text-destructive break-all">
                            Error: {decodeURIComponent(error)}
                        </p>
                    </div>
                )}

                {/* Checklist */}
                <div className="mb-6 text-left text-sm text-muted-foreground space-y-2 bg-muted/50 rounded-lg p-4">
                    <p className="font-semibold text-foreground">Common fixes:</p>
                    <ul className="list-disc list-inside space-y-1">
                        <li>Check Supabase Google Provider is enabled with your Google Client ID</li>
                        <li>Verify <code className="text-xs">GOOGLE_CLIENT_SECRET</code> is set on the server</li>
                        <li>Ensure <code className="text-xs">/auth/google/callback</code> is in Authorised redirect URIs in Google Console</li>
                        <li>Add your email as a Test User if the OAuth app is in Testing mode</li>
                    </ul>
                </div>

                <Button asChild>
                    <Link href="/">Go Back Home</Link>
                </Button>
            </div>
        </div>
    )
}

export default function AuthErrorPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
            <AuthErrorContent />
        </Suspense>
    )
}
