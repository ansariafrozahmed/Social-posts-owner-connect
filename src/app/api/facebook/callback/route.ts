import { NextResponse } from 'next/server'
import { exchangeCodeForToken, getLongLivedToken } from '@/lib/facebook'

const BASE = process.env.APP_BASE_URL || 'http://localhost:3000'

// GET /api/facebook/callback?code=... — Facebook redirects here after the user
// authorizes. We exchange the code for a long-lived USER token and stash it in an
// httpOnly cookie (prototype-grade; production persists it per-user in a DB).
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error_description') || searchParams.get('error')

  if (error) {
    return NextResponse.redirect(new URL(`/?error=${encodeURIComponent(error)}`, BASE))
  }
  if (!code) {
    return NextResponse.redirect(new URL('/?error=Missing+authorization+code', BASE))
  }

  try {
    const short = await exchangeCodeForToken(code)
    const long = await getLongLivedToken(short)

    const res = NextResponse.redirect(new URL('/facebook', BASE))
    res.cookies.set('fb_token', long.access_token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: BASE.startsWith('https://'),
      maxAge: long.expires_in || 60 * 60 * 24 * 60,
      path: '/'
    })
    return res
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Token exchange failed'
    return NextResponse.redirect(new URL(`/?error=${encodeURIComponent(message)}`, BASE))
  }
}
