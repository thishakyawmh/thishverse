import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
    // Save the original response — we'll only use the modified one if
    // getUser() succeeds. This prevents rapid-refresh race conditions from
    // clearing valid session cookies.
    const originalResponse = NextResponse.next({ request })

    let supabaseResponse = NextResponse.next({ request })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                get(name: string) {
                    return request.cookies.get(name)?.value
                },
                set(name: string, value: string, options: any) {
                    request.cookies.set(name, value)
                    supabaseResponse = NextResponse.next({ request })
                    supabaseResponse.cookies.set(name, value, options)
                },
                remove(name: string, options: any) {
                    request.cookies.set(name, '')
                    supabaseResponse = NextResponse.next({ request })
                    supabaseResponse.cookies.set(name, '', { ...options, maxAge: 0 })
                },
            },

        }
    )

    // IMPORTANT: Avoid writing any logic between createServerClient and
    // supabase.auth.getUser(). A simple mistake could make your application
    // vulnerable.

    try {
        const {
            data: { user },
            error,
        } = await supabase.auth.getUser()

        if (error) {
            // Token refresh failed (e.g. race condition during rapid refresh).
            // Return the ORIGINAL response without any cookie modifications
            // so we don't accidentally clear the session.
            if (error.message !== 'Auth session missing!') {
                console.warn('[Proxy] getUser failed, preserving original cookies:', error.message)
            }

            // Still check admin routes — redirect if not authenticated
            if (request.nextUrl.pathname.startsWith('/admin')) {
                const url = request.nextUrl.clone()
                url.pathname = '/'
                return NextResponse.redirect(url)
            }

            return originalResponse
        }

        // Check for admin routes
        if (request.nextUrl.pathname.startsWith('/admin')) {
            if (!user) {
                const url = request.nextUrl.clone()
                url.pathname = '/'
                return NextResponse.redirect(url)
            }

            // Check if user is admin
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .single()

            if (!profile || profile.role !== 'admin') {
                const url = request.nextUrl.clone()
                url.pathname = '/'
                return NextResponse.redirect(url)
            }
        }

        // Success — return the response with refreshed cookies
        return supabaseResponse
    } catch (err) {
        // Network error or unexpected failure — preserve original cookies
        console.error('[Proxy] Unexpected error in updateSession:', err)
        return originalResponse
    }
}
