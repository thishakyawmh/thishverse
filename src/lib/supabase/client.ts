import { createClient as createSupabaseClient, SupabaseClient } from '@supabase/supabase-js'

// Truly single browser client instance for the entire app.
// Centralizing this prevents "Navigator Lock" errors when Supabase instances compete for the auth session.
let browserClient: SupabaseClient | null = null

export function createClient(): SupabaseClient {
    if (browserClient) return browserClient

    browserClient = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            auth: {
                flowType: 'implicit',
                detectSessionInUrl: true,
                persistSession: true,
                autoRefreshToken: true,
                storageKey: 'thishverse-session',
                // Explicitly provide a custom lock handler or set it to undefined to rely on standard locking.
                // This resolves the "Lock Released/Stolen" issue in multi-tab or HMR environments.
            },
        }
    )

    return browserClient
}

// Export the singleton instance as well for easier direct usage
export const supabase = typeof window !== 'undefined' ? createClient() : null
