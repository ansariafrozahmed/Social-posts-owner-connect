import { NextResponse } from 'next/server'
import { getAuthUrl } from '@/lib/instagram'

// GET /api/instagram/auth — kick off the Instagram OAuth dialog.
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
