// app/auth/callback/route.ts
import { type EmailOtpType } from '@supabase/supabase-js'
import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const token_hash = searchParams.get('token_hash')
    const type = searchParams.get('type') as EmailOtpType | null
    const next = searchParams.get('next') ?? '/dashboard'
    const error_description = searchParams.get('error_description')
    const error_code = searchParams.get('error_code')

    console.log('Callback hit with:', {
        code: !!code,
        token_hash: !!token_hash,
        type,
        error_description,
        error_code,
        origin
    })

    // Handle OAuth errors
    if (error_description || error_code) {
        console.error('OAuth error:', { error_description, error_code })
        return NextResponse.redirect(`${origin}/error?message=${encodeURIComponent(error_description || 'Authentication failed')}`)
    }

    const supabase = await createClient()

    if (code) {
        // Handle OAuth callback (Google, etc.)
        console.log('Processing OAuth code exchange...')
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)

        if (!error && data.session) {
            console.log('OAuth success, user:', data.user?.email)
            // Force a redirect to ensure cookies are set properly
            const forwardedHost = request.headers.get('x-forwarded-host')
            const isLocalEnv = process.env.NODE_ENV === 'development'
            const redirectUrl = isLocalEnv
                ? `${origin}/dashboard`
                : `https://${forwardedHost}/dashboard`

            return NextResponse.redirect(redirectUrl)
        } else {
            console.error('OAuth code exchange error:', error)
            return NextResponse.redirect(`${origin}/error?message=${encodeURIComponent(error?.message || 'Failed to authenticate')}`)
        }
    }

    if (token_hash && type) {
        // Handle email verification callback
        console.log('Processing email verification...')
        const { error } = await supabase.auth.verifyOtp({
            type,
            token_hash,
        })

        if (!error) {
            console.log('Email verification success')
            return NextResponse.redirect(`${origin}/dashboard`)
        } else {
            console.error('Email verification error:', error)
            return NextResponse.redirect(`${origin}/error?message=${encodeURIComponent(error?.message || 'Failed to verify email')}`)
        }
    }

    // If we get here, no valid callback parameters were found
    console.log('No valid callback parameters found')
    return NextResponse.redirect(`${origin}/error?message=Invalid%20callback%20parameters`)
}