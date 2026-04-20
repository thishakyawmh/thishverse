import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
    const { origin } = new URL(request.url)

    // We need to build the response first so we can attach cookies to it
    // (cookies().set() alone doesn't attach to NextResponse.redirect)
    const response = NextResponse.next()

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    // Read from request cookies
                    const cookies = request.headers.get('cookie') || ''
                    return cookies.split(';').filter(Boolean).map(c => {
                        const [name, ...rest] = c.trim().split('=')
                        return { name: name.trim(), value: rest.join('=').trim() }
                    })
                },
                setAll(cookiesToSet) {
                    // Write PKCE verifier cookies directly onto the response
                    cookiesToSet.forEach(({ name, value, options }) => {
                        response.cookies.set(name, value, {
                            ...options,
                            httpOnly: true,
                            sameSite: 'lax',
                            secure: false, // false for localhost
                            path: '/',
                        })
                    })
                },
            },
        }
    )

    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: `${origin}/auth/callback`,
            queryParams: {
                access_type: 'offline',
                prompt: 'consent',
            },
        },
    })

    if (error) {
        console.error('❌ SignIn initiation error:', error.message)
        return NextResponse.redirect(`${origin}/auth/error?error=${encodeURIComponent(error.message)}`)
    }

    if (data.url) {
        console.log('✅ Redirecting to Google OAuth URL, PKCE cookies set:', response.cookies.getAll().map(c => c.name))

        // Redirect to Google but carry our PKCE verifier cookies
        const redirectResponse = NextResponse.redirect(data.url)
        response.cookies.getAll().forEach(cookie => {
            redirectResponse.cookies.set(cookie.name, cookie.value, {
                httpOnly: true,
                sameSite: 'lax',
                secure: false,
                path: '/',
            })
        })
        return redirectResponse
    }

    return NextResponse.redirect(`${origin}/auth/error?error=no_oauth_url`)
}
