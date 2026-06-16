import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

const GRAPH = 'https://graph.facebook.com/v21.0'

// GET /api/facebook/debug — shows what the current FB token granted, whether we
// get a per-Page access token, and the raw result of probing the Page's posts
// with that page token. Visit in the browser after connecting.
export async function GET() {
  const token = (await cookies()).get('fb_token')?.value
  if (!token) {
    return NextResponse.json({ error: 'Not connected (no fb_token cookie)' }, { status: 401 })
  }

  try {
    const permsRes = await fetch(`${GRAPH}/me/permissions?access_token=${token}`, {
      cache: 'no-store'
    })
    const permissions = await permsRes.json()
    const granted = (permissions?.data || [])
      .filter((p: any) => p.status === 'granted')
      .map((p: any) => p.permission)

    // Request the page access_token explicitly.
    const pagesRes = await fetch(
      `${GRAPH}/me/accounts?fields=id,name,tasks,access_token&access_token=${token}`,
      { cache: 'no-store' }
    )
    const pages = await pagesRes.json()
    const first = pages?.data?.[0]

    let postsProbe: any = null
    if (first) {
      const pageToken = first.access_token
      const probeUrl = `${GRAPH}/${first.id}/posts?fields=id,message,created_time&limit=3&access_token=${pageToken || token}`
      const probeRes = await fetch(probeUrl, { cache: 'no-store' })
      postsProbe = {
        page_id: first.id,
        page_name: first.name,
        page_has_access_token: Boolean(pageToken),
        used_page_token: Boolean(pageToken),
        http_status: probeRes.status,
        result: await probeRes.json()
      }
    }

    return NextResponse.json(
      {
        granted,
        has_pages_read_engagement: granted.includes('pages_read_engagement'),
        has_pages_read_user_content: granted.includes('pages_read_user_content'),
        pages_count: pages?.data?.length ?? 0,
        page_names: (pages?.data || []).map((p: any) => p.name),
        postsProbe
      },
      { status: 200 }
    )
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'debug failed' },
      { status: 500 }
    )
  }
}
