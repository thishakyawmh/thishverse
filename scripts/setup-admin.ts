/**
 * Admin Setup Script
 * 
 * This script promotes a user to admin role based on their email.
 * Run with: npx ts-node scripts/setup-admin.ts
 * 
 * Make sure to set the ADMIN_EMAIL env var or pass it as an argument.
 */

import { createClient } from '@supabase/supabase-js'

async function setupAdmin() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const adminEmail = process.env.ADMIN_EMAIL || process.argv[2]

    if (!supabaseUrl || !supabaseServiceKey) {
        console.error('❌ Missing Supabase credentials.')
        console.error('   Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
        process.exit(1)
    }

    if (!adminEmail) {
        console.error('❌ Missing admin email.')
        console.error('   Set ADMIN_EMAIL env var or pass email as argument:')
        console.error('   npx ts-node scripts/setup-admin.ts admin@example.com')
        process.exit(1)
    }

    console.log(`🔧 Setting up admin for: ${adminEmail}`)

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    })

    // Check if user exists
    const { data: profile, error: fetchError } = await supabase
        .from('profiles')
        .select('id, email, role')
        .eq('email', adminEmail)
        .single()

    if (fetchError) {
        if (fetchError.code === 'PGRST116') {
            console.error(`❌ User with email "${adminEmail}" not found.`)
            console.error('   Make sure the user has signed in at least once.')
        } else {
            console.error('❌ Error fetching user:', fetchError.message)
        }
        process.exit(1)
    }

    if (profile.role === 'admin') {
        console.log(`✅ User "${adminEmail}" is already an admin.`)
        process.exit(0)
    }

    // Update role to admin
    const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: 'admin' })
        .eq('id', profile.id)

    if (updateError) {
        console.error('❌ Error updating role:', updateError.message)
        process.exit(1)
    }

    console.log(`✅ Successfully promoted "${adminEmail}" to admin!`)
    console.log('   They can now access /admin after logging in.')
}

setupAdmin()
