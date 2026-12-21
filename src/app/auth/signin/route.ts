import crypto from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import {
    getRequestOrigin,
    GOOGLE_OAUTH_CALLBACK_PATH,
    GOOGLE_OAUTH_STATE_COOKIE,
    sanitizeNextPath,
} from '@/lib/auth-oauth'

export async function GET(request: Request) {
    const origin = getRequestOrigin(request)
    const { searchParams } = new URL(request.url)
    const next = sanitizeNextPath(searchParams.get('next'))

    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
    const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()

    // Use direct Google OAuth -> Supabase signInWithIdToken so Google displays
    // ThishVerse (www.thishverse.com) instead of *.supabase.co on the consent screen.
    if (googleClientId && googleClientSecret) {
        const state = crypto.randomBytes(32).toString('hex')
        const rawNonce = crypto.randomBytes(32).toString('base64url')
        const hashedNonce = crypto.createHash('sha256').update(rawNonce).digest('hex')
        const redirectUri = `${origin}${GOOGLE_OAUTH_CALLBACK_PATH}`

        const params = new URLSearchParams({
            client_id: googleClientId,
            redirect_uri: redirectUri,
            response_type: 'code',
            scope: 'openid email profile',
            state,
            nonce: hashedNonce,
            prompt: 'select_account',
        })

        const response = NextResponse.redirect(
            `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
        )

        response.cookies.set(
            GOOGLE_OAUTH_STATE_COOKIE,
            JSON.stringify({ state, rawNonce, next }),
            {
                httpOnly: true,
                sameSite: 'lax',
                secure: origin.startsWith('https://'),
                path: GOOGLE_OAUTH_CALLBACK_PATH,
                maxAge: 600,
            }
        )

        return response
    }

    // Fallback to Supabase-managed OAuth if GOOGLE_CLIENT_SECRET is not configured yet
    const supabase = await createClient()

    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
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
        console.log('✅ Redirecting to Google OAuth URL')
        return NextResponse.redirect(data.url)
    }

    return NextResponse.redirect(`${origin}/auth/error?error=no_oauth_url`)
}
