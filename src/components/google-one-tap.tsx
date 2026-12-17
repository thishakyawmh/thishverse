"use client"

import { useEffect, useState } from "react"
import Script from "next/script"
import { usePathname, useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase/client"
import { useAuth } from "@/components/auth-provider"
import { toast } from "sonner"

interface GoogleCredentialResponse {
    credential: string
    select_by?: string
}

interface PromptMomentNotification {
    isNotDisplayed: () => boolean
    isSkippedMoment: () => boolean
    getNotDisplayedReason: () => string
    getSkippedReason: () => string
}

interface GoogleIdConfiguration {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    nonce?: string
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
    use_fedcm_for_prompt?: boolean
    itp_support?: boolean
}

declare global {
    interface Window {
        google?: {
            accounts?: {
                id?: {
                    initialize: (config: GoogleIdConfiguration) => void
                    prompt: (momentListener?: (notification: PromptMomentNotification) => void) => void
                    cancel: () => void
                }
            }
        }
    }
}

// Module-level guard prevents React Strict Mode double-initialization in dev
let hasPromptedThisPageLoad = false

/**
 * Generates a cryptographic nonce and its SHA-256 hex digest.
 * Supabase verifies the raw nonce against the hashed nonce embedded in Google's ID token.
 */
async function generateNonce(): Promise<[string, string]> {
    const randomBytes = crypto.getRandomValues(new Uint8Array(32))
    const nonce = btoa(String.fromCharCode(...randomBytes))
    const encoder = new TextEncoder()
    const encodedNonce = encoder.encode(nonce)
    const hashBuffer = await crypto.subtle.digest("SHA-256", encodedNonce)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hashedNonce = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
    return [nonce, hashedNonce]
}

export function GoogleOneTap() {
    const router = useRouter()
    const pathname = usePathname()
    const { user, loading } = useAuth()
    const [scriptReady, setScriptReady] = useState(
        () => typeof window !== "undefined" && Boolean(window.google?.accounts?.id)
    )

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    useEffect(() => {
        if (!clientId || !supabase || loading) return

        // Avoid prompting on "/" which immediately redirects to "/en"
        if (pathname === "/") return

        // Cancel any active One Tap prompt once authenticated
        if (user) {
            window.google?.accounts?.id?.cancel()
            hasPromptedThisPageLoad = false
            return
        }

        if (!scriptReady || hasPromptedThisPageLoad) return
        if (typeof window === "undefined" || !window.google?.accounts?.id || !window.crypto?.subtle) {
            return
        }

        let cancelled = false

        // Short delay ensures React Strict Mode's initial mount/unmount cycle settles
        // before calling Google One Tap, preventing aborted FedCM / prompt calls.
        const timer = setTimeout(async () => {
            try {
                const { data: { session } } = await supabase!.auth.getSession()
                if (cancelled || session?.user || hasPromptedThisPageLoad) return

                const [nonce, hashedNonce] = await generateNonce()
                if (cancelled || !window.google?.accounts?.id) return

                hasPromptedThisPageLoad = true

                window.google.accounts.id.initialize({
                    client_id: clientId,
                    nonce: hashedNonce,
                    auto_select: false,
                    cancel_on_tap_outside: true,
                    // Use Chrome/Edge FedCM mode as required by Google Identity Services
                    use_fedcm_for_prompt: true,
                    itp_support: true,
                    callback: async (response: GoogleCredentialResponse) => {
                        try {
                            if (!response.credential || !supabase) return

                            const { error } = await supabase.auth.signInWithIdToken({
                                provider: "google",
                                token: response.credential,
                                nonce,
                            })

                            if (error) {
                                console.error("Google One Tap sign-in error:", error.message)
                                toast.error("Failed to sign in with Google. Please try again.")
                                return
                            }

                            toast.success("Signed in successfully!")
                            router.refresh()
                        } catch (err) {
                            console.error("Unexpected Google One Tap error:", err)
                            toast.error("Failed to sign in with Google. Please try again.")
                        }
                    },
                })

                window.google.accounts.id.prompt((notification) => {
                    if (notification.isNotDisplayed()) {
                        console.debug("Google One Tap not displayed:", notification.getNotDisplayedReason())
                    } else if (notification.isSkippedMoment()) {
                        console.debug("Google One Tap skipped:", notification.getSkippedReason())
                    }
                })
            } catch (err) {
                console.debug("Google One Tap initialization skipped:", err)
            }
        }, 400)

        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [clientId, loading, pathname, router, scriptReady, user])

    // Don't load script if Client ID isn't configured or user is already signed in
    if (!clientId || user) {
        return null
    }

    return (
        <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onLoad={() => setScriptReady(true)}
        />
    )
}
