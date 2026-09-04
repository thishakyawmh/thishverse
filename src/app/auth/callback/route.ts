import { createClient } from '@/lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const errorParam = searchParams.get('error')
    const errorDescription = searchParams.get('error_description')
    const rawNext = searchParams.get('next') ?? '/en'
    const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/en'

    const allCookies = request.cookies.getAll()
    console.log('🔐 Auth Callback hit - cookies present:', allCookies.map(c => c.name))

    if (errorParam) {
        return NextResponse.redirect(
            `${origin}/auth/error?error=${encodeURIComponent(errorDescription || errorParam)}`
        )
    }

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)

        if (!error) {
            console.log('✅ Auth successful!')
            return NextResponse.redirect(`${origin}${next}`)
        }

        console.error('❌ Exchange error:', error.message)

        // If PKCE verifier is missing, fall back to client-side handling
        if (error.message.includes('PKCE')) {
            return NextResponse.redirect(`${origin}/auth/confirm?code=${code}&next=${encodeURIComponent(next)}`)
        }

        return NextResponse.redirect(
            `${origin}/auth/error?error=${encodeURIComponent(error.message)}`
        )
    }

    return NextResponse.redirect(`${origin}/auth/error?error=no_code_received`)
}
