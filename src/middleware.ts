import { NextResponse, type NextRequest } from 'next/server'

const USE_SERVER = process.env.NEXT_PUBLIC_USE_SERVER === 'true'
const SESSION_COOKIE_PROD = '__Host-uims_session'
const SESSION_COOKIE_DEV = 'uims_session'

// Server mode: redirects /app requests without a session cookie before the page renders.
// The API still checks session validity and role on every request; demo mode skips this.
export function middleware(request: NextRequest) {
  if (!USE_SERVER) return NextResponse.next()

  const hasSessionCookie =
    request.cookies.has(SESSION_COOKIE_PROD) || request.cookies.has(SESSION_COOKIE_DEV)

  if (!hasSessionCookie) {
    const loginUrl = new URL('/login', request.url)
    const { pathname, search } = request.nextUrl
    if (pathname && pathname !== '/app') {
      loginUrl.searchParams.set('from', `${pathname}${search}`)
    }
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/app/:path*'],
}
