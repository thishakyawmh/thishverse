import { createClient } from '@/lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'
import {
    getRequestOrigin,
    GOOGLE_OAUTH_CALLBACK_PATH,
    GOOGLE_OAUTH_STATE_COOKIE,
    sanitizeNextPath,
} from '@/lib/auth-oauth'

interface OAuthStatePayload {
    state: string
    rawNonce: string
    next: string
}

function redirectWithError(origin: string, message: string) {
    const response = NextResponse.redirect(
        `${origin}/auth/error?error=${encodeURIComponent(message)}`
    )
    response.cookies.delete({
        name: GOOGLE_OAUTH_STATE_COOKIE,
        path: GOOGLE_OAUTH_CALLBACK_PATH,
    })
    return response
}

export async function GET(request: NextRequest) {
    const origin = getRequestOrigin(request)
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const errorParam = searchParams.get('error')
    const errorDescription = searchParams.get('error_description')

    if (errorParam) {
        return redirectWithError(origin, errorDescription || errorParam)
    }

    if (!code || !state) {
        return redirectWithError(origin, 'missing_oauth_code_or_state')
    }

    const rawCookie = request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value
    if (!rawCookie) {
        return redirectWithError(origin, 'oauth_session_expired_please_try_again')
    }

    let cookiePayload: OAuthStatePayload
    try {
        cookiePayload = JSON.parse(rawCookie) as OAuthStatePayload
    } catch {
        return redirectWithError(origin, 'invalid_oauth_state')
    }

    if (!cookiePayload.state || cookiePayload.state !== state || !cookiePayload.rawNonce) {
        return redirectWithError(origin, 'oauth_state_mismatch')
    }

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()

    if (!clientId || !clientSecret) {
        return redirectWithError(origin, 'google_oauth_not_configured_on_server')
    }

    try {
        const redirectUri = `${origin}${GOOGLE_OAUTH_CALLBACK_PATH}`
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
            }),
        })

        const tokenData = await tokenResponse.json() as {
            id_token?: string
            error?: string
            error_description?: string
        }

        if (!tokenResponse.ok || !tokenData.id_token) {
            const msg = tokenData.error_description || tokenData.error || 'failed_to_exchange_google_token'
            console.error('❌ Google token exchange failed:', msg)
            return redirectWithError(origin, msg)
        }

        const supabase = await createClient()
        const { error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: tokenData.id_token,
            nonce: cookiePayload.rawNonce,
        })

        if (error) {
            console.error('❌ Supabase signInWithIdToken failed:', error.message)
            return redirectWithError(origin, error.message)
        }

        const next = sanitizeNextPath(cookiePayload.next)
        const response = NextResponse.redirect(`${origin}${next}`)
        response.cookies.delete({
            name: GOOGLE_OAUTH_STATE_COOKIE,
            path: GOOGLE_OAUTH_CALLBACK_PATH,
        })
        return response
    } catch (err) {
        console.error('❌ Unexpected Google OAuth callback error:', err)
        return redirectWithError(origin, 'unexpected_oauth_callback_error')
    }
}
