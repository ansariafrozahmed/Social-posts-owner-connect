import { NextResponse } from 'next/server'
import {
  exchangeCodeForToken,
  getLongLivedToken
} from '@/lib/instagram'

const BASE = process.env.APP_BASE_URL || 'http://localhost:3000'

// GET /api/instagram/callback?code=... — Instagram redirects here after the
// user authorizes. We exchange the code for a long-lived token and stash it in
// an httpOnly cookie (prototype-grade; a real app would persist it per-user).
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
    const long = await getLongLivedToken(short.access_token)

    const res = NextResponse.redirect(new URL('/posts', BASE))
    res.cookies.set('ig_token', long.access_token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: BASE.startsWith('https://'),
      // expires_in is seconds (~60 days); cookie maxAge is also seconds.
      maxAge: long.expires_in || 60 * 60 * 24 * 60,
      path: '/'
    })
    return res
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Token exchange failed'
    return NextResponse.redirect(new URL(`/?error=${encodeURIComponent(message)}`, BASE))
  }
}
