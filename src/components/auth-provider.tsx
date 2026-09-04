"use client"

import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useRef } from "react"
import { supabase } from "@/lib/supabase/client"
import type { User } from "@supabase/supabase-js"
import type { Profile } from "@/lib/types"

interface AuthContextType {
    user: User | null
    profile: Profile | null
    loading: boolean
    signInWithGoogle: () => Promise<void>
    signOut: () => Promise<void>
    refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Cache profile in sessionStorage to prevent flicker on refresh
const PROFILE_CACHE_KEY = "thishverse_cached_profile"
const USER_CACHE_KEY = "thishverse_cached_user"

function getCachedProfile(): Profile | null {
    if (typeof window === "undefined") return null
    try {
        const cached = sessionStorage.getItem(PROFILE_CACHE_KEY)
        return cached ? JSON.parse(cached) : null
    } catch {
        return null
    }
}

function setCachedProfile(profile: Profile | null) {
    if (typeof window === "undefined") return
    try {
        if (profile) {
            sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile))
        } else {
            sessionStorage.removeItem(PROFILE_CACHE_KEY)
        }
    } catch {
        // Ignore storage errors
    }
}

function getCachedUserId(): string | null {
    if (typeof window === "undefined") return null
    try {
        return sessionStorage.getItem(USER_CACHE_KEY)
    } catch {
        return null
    }
}

function setCachedUserId(userId: string | null) {
    if (typeof window === "undefined") return
    try {
        if (userId) {
            sessionStorage.setItem(USER_CACHE_KEY, userId)
        } else {
            sessionStorage.removeItem(USER_CACHE_KEY)
        }
    } catch {
        // Ignore
    }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    // Initialize profile from cache immediately to prevent UI flicker
    const [user, setUser] = useState<User | null>(null)
    const [profile, setProfile] = useState<Profile | null>(() => getCachedProfile())
    const [loading, setLoading] = useState(true)
    const isSigningOutRef = useRef(false)

    // Memoize fetchProfile
    const fetchProfile = useCallback(async (userId: string, userMeta?: Record<string, string>) => {
        if (!supabase) return null

        try {
            const { data, error } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", userId)
                .single()

            if (!error && data) {
                const avatar = data.avatar_url || userMeta?.['picture'] || userMeta?.['avatar_url'] || null
                const name = data.full_name || userMeta?.['full_name'] || userMeta?.['name'] || null
                const updatedProfile = { ...data, avatar_url: avatar, full_name: name }
                
                setProfile(updatedProfile)
                setCachedProfile(updatedProfile)

                // Sync data if missing in DB but present in metadata
                if ((!data.avatar_url && avatar) || (!data.full_name && name)) {
                    await supabase.from("profiles").update({ avatar_url: avatar, full_name: name }).eq("id", userId)
                }
                return updatedProfile
            } else if (error) {
                console.warn("Profile fetch error:", error.message)
                return null
            }
        } catch (err) {
            console.error("Critical Profile Fetch Error:", err)
            return null
        }
        return null
    }, [])

    const refreshProfile = useCallback(async () => {
        if (!user) return
        await fetchProfile(user.id, user.user_metadata as Record<string, string>)
    }, [user, fetchProfile])

    useEffect(() => {
        const client = supabase
        if (!client) {
            setLoading(false)
            return
        }

        let mounted = true

        // Listen for auth state changes — this is the SINGLE SOURCE OF TRUTH.
        // We rely on onAuthStateChange for everything, and only use getSession()
        // as a fast initial check (no network call).
        const { data: { subscription } } = client.auth.onAuthStateChange(
            async (event, session) => {
                if (!mounted) return

                // Ignore events while we're intentionally signing out
                if (isSigningOutRef.current) return

                const currentUser = session?.user ?? null

                if (currentUser) {
                    setUser(currentUser)
                    setCachedUserId(currentUser.id)
                    // Fetch profile in background — don't block UI
                    fetchProfile(currentUser.id, currentUser.user_metadata as Record<string, string>)
                        .finally(() => {
                            if (mounted) setLoading(false)
                        })
                } else if (event === "SIGNED_OUT") {
                    // Only clear state on an explicit SIGNED_OUT event
                    setUser(null)
                    setProfile(null)
                    setCachedProfile(null)
                    setCachedUserId(null)
                    if (mounted) setLoading(false)
                } else if (event === "INITIAL_SESSION" && !currentUser) {
                    // No session on initial load — user genuinely not logged in.
                    // But check if we had a cached session — if so, this might be
                    // a rapid-refresh race condition. In that case, don't clear immediately.
                    const cachedId = getCachedUserId()
                    if (!cachedId) {
                        // Genuinely not logged in
                        setUser(null)
                        setProfile(null)
                        setCachedProfile(null)
                        if (mounted) setLoading(false)
                    } else {
                        // We had a session before — try getSession() to see if cookies
                        // are actually present (race condition recovery)
                        const { data: { session: retrySession } } = await client.auth.getSession()
                        if (!mounted) return
                        
                        if (retrySession?.user) {
                            setUser(retrySession.user)
                            fetchProfile(retrySession.user.id, retrySession.user.user_metadata as Record<string, string>)
                                .finally(() => { if (mounted) setLoading(false) })
                        } else {
                            // Session is truly gone
                            setUser(null)
                            setProfile(null)
                            setCachedProfile(null)
                            setCachedUserId(null)
                            if (mounted) setLoading(false)
                        }
                    }
                } else {
                    // TOKEN_REFRESHED or other events with no user — don't clear state
                    if (mounted) setLoading(false)
                }
            }
        )

        // Fallback: if onAuthStateChange hasn't fired within 3 seconds, stop loading
        const fallbackTimeout = setTimeout(() => {
            if (mounted) setLoading(false)
        }, 3000)

        return () => {
            mounted = false
            clearTimeout(fallbackTimeout)
            subscription.unsubscribe()
        }
    }, [fetchProfile])

    const signInWithGoogle = async () => {
        const next = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/en"
        window.location.href = `/auth/signin?next=${encodeURIComponent(next)}`
    }

    const signOut = async () => {
        if (!supabase) return
        isSigningOutRef.current = true
        setUser(null)
        setProfile(null)
        setCachedProfile(null)
        setCachedUserId(null)
        await supabase.auth.signOut()
        window.location.href = "/" 
    }

    return (
        <AuthContext.Provider value={{ user, profile, loading, signInWithGoogle, signOut, refreshProfile }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}
