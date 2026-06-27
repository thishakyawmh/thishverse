"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Loader2 } from "lucide-react"

export default function ConfirmPage() {
    const router = useRouter()
    const handled = useRef(false)

    useEffect(() => {
        if (handled.current) return
        handled.current = true

        // Uses the singleton client — same instance as auth-provider
        const supabase = createClient()

        const searchParams = new URLSearchParams(window.location.search)
        const code = searchParams.get('code')
        const next = searchParams.get('next') ?? '/en'

        if (code) {
            supabase.auth.exchangeCodeForSession(code)
                .then(({ data, error }) => {
                    if (!error && data.session) {
                        console.log("✅ Client-side exchange successful:", data.session.user.email)
                        router.replace(next)
                    } else {
                        console.error("❌ Client-side exchange failed:", error?.message)
                        router.replace(`/auth/error?error=${encodeURIComponent(error?.message || 'Exchange failed')}`)
                    }
                })
            return
        }

        // Check immediately for an existing session (implicit flow populates it from the URL hash)
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                console.log("✅ Session found:", session.user.email)
                router.replace("/en")
                return
            }

            // Wait for onAuthStateChange to fire (implicit flow processes hash async)
            const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
                console.log("🔐 Auth event on confirm:", event)
                if (event === "SIGNED_IN" && session) {
                    subscription.unsubscribe()
                    router.replace("/en")
                } else if (event === "SIGNED_OUT") {
                    subscription.unsubscribe()
                    router.replace("/auth/error?error=sign_in_failed")
                }
            })

            const timeout = setTimeout(() => {
                subscription.unsubscribe()
                supabase.auth.getSession().then(({ data: { session } }) => {
                    router.replace(session ? "/en" : "/auth/error?error=timeout")
                })
            }, 8000)

            return () => {
                subscription.unsubscribe()
                clearTimeout(timeout)
            }
        })
    }, [router])

    return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="text-center space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                <p className="text-lg font-semibold">Signing you in…</p>
                <p className="text-sm text-muted-foreground">Completing authentication</p>
            </div>
        </div>
    )
}
