import { type NextRequest, NextResponse } from 'next/server'

export async function proxy(request: NextRequest) {
    // Session is stored in localStorage (implicit flow), not cookies.
    // Admin auth is handled client-side in the admin layout.
    // Middleware only handles session refresh for server components — not route blocking.
    return NextResponse.next()
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - auth/ routes (OAuth flow)
         */
        '/((?!_next/static|_next/image|favicon.ico|auth/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
