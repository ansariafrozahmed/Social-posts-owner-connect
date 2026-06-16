import { NextResponse } from 'next/server'
import { getAuthUrl } from '@/lib/facebook'

// GET /api/facebook/auth — kick off the Facebook OAuth dialog.
export async function GET() {
  try {
    const url = getAuthUrl()
    return NextResponse.redirect(url)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.redirect(
      new URL(
        `/?error=${encodeURIComponent(message)}`,
        process.env.APP_BASE_URL || 'http://localhost:3000'
      )
    )
  }
}
