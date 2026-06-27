import { createClient } from '@supabase/supabase-js'
import { loadEnvConfig } from '@next/env'

// Load environment variables exactly like Next.js does
loadEnvConfig(process.cwd())

async function keepAlive() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
        console.error('❌ Missing Supabase credentials in environment variables.')
        process.exit(1)
    }

    console.log('🔗 Connecting to Supabase instance...')
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false
        }
    })

    console.log('📡 Querying database to verify activity...')
    // Querying categories since it is a small lookup table
    const { data, error } = await supabase
        .from('categories')
        .select('id, name')
        .limit(1)

    if (error) {
        console.error('❌ Keep-alive query failed:', error.message)
        process.exit(1)
    }

    console.log(`✅ Success! Database is active. (Found: ${data?.[0]?.name || 'no categories defined yet'})`)
}

keepAlive()
