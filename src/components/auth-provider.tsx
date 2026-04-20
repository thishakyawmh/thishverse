"use client"

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react"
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

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [profile, setProfile] = useState<Profile | null>(null)
    const [loading, setLoading] = useState(true)

    // Memoize fetchProfile so it can be called safely from everywhere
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

                // Sync data if missing in DB but present in Metadata
                if ((!data.avatar_url && avatar) || (!data.full_name && name)) {
                    await supabase.from("profiles").update({ avatar_url: avatar, full_name: name }).eq("id", userId)
                }
                return updatedProfile
            } else if (error) {
                console.warn("Profile fetch error (might not exist yet):", error.message)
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
        if (!supabase) return

        let mounted = true

        // 1. Initial manual check to ensure profile loads on refresh
        const checkInitialSession = async () => {
            if (!supabase) return
            const { data: { session } } = await supabase.auth.getSession()
            if (mounted && session?.user && !user) {
                setUser(session.user)
                await fetchProfile(session.user.id, session.user.user_metadata as Record<string, string>)
                setLoading(false)
            } else if (mounted && !session) {
                setLoading(false)
            }
        }

        checkInitialSession()

        // 2. Listen for auth state changes (handles logins, logouts, and token refreshes)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                const currentUser = session?.user ?? null
                
                if (mounted) {
                    // Only flip loading for real transitions to prevent flicker
                    if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
                        setLoading(true)
                    }

                    setUser(currentUser)
                    
                    if (currentUser) {
                        await fetchProfile(currentUser.id, currentUser.user_metadata as Record<string, string>)
                    } else {
                        setProfile(null)
                    }

                    setLoading(false)
                }
            }
        )

        return () => {
            mounted = false
            subscription.unsubscribe()
        }
    }, [fetchProfile])

    const signInWithGoogle = async () => {
        if (!supabase) return
        await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: `${window.location.origin}/auth/confirm`,
            },
        })
    }

    const signOut = async () => {
        if (!supabase) return
        await supabase.auth.signOut()
        setUser(null)
        setProfile(null)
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
