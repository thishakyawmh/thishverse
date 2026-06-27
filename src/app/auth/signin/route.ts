import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
    const { origin } = new URL(request.url)
    const supabase = await createClient()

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
        console.log('✅ Redirecting to Google OAuth URL')
        return NextResponse.redirect(data.url)
    }

    return NextResponse.redirect(`${origin}/auth/error?error=no_oauth_url`)
}

