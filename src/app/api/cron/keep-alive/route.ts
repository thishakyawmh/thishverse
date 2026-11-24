import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: Request) {
    const cronSecret = process.env.CRON_SECRET
    if (!cronSecret || cronSecret.length < 32) {
        return NextResponse.json({ error: 'Cron authentication is not configured' }, { status: 503 })
    }

    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${cronSecret}`) {
        return new Response('Unauthorized', { status: 401 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
        return NextResponse.json({ error: 'Supabase credentials missing' }, { status: 500 })
    }

    // Initialize client without session storage to run purely server-side
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false
        }
    })

    // Perform a quick lookup query to activate the database instance
    const { data, error } = await supabase
        .from('categories')
        .select('id')
        .limit(1)

    if (error) {
        console.error('Keep-alive database query failed:', error.message)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ 
        success: true, 
        message: 'Supabase kept alive successfully!' 
    })
}
