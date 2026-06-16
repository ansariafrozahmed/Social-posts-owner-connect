import { NextResponse } from 'next/server'

const BASE = process.env.APP_BASE_URL || 'http://localhost:3000'

// GET /api/instagram/disconnect — clear the stored token.
export async function GET() {
  const res = NextResponse.redirect(new URL('/', BASE))
  res.cookies.set('ig_token', '', { maxAge: 0, path: '/' })
  return res
}
