/**
 * Facebook API helpers — owner-only Facebook PAGE posts via Facebook Login.
 *
 * Meta's API cannot read a personal profile's feed — only Pages the user manages.
 * So "connect Facebook" means: log in with Facebook, list the Pages you manage,
 * and read a selected Page's published posts.
 *
 * Flow:
 *   1. Redirect user to the Facebook OAuth dialog (getAuthUrl).
 *   2. Facebook redirects back with ?code=...
 *   3. Exchange code -> short-lived USER token (exchangeCodeForToken).
 *   4. Exchange short-lived -> long-lived USER token, ~60 days (getLongLivedToken).
 *   5. List the user's Pages + their PAGE tokens (getPages).
 *   6. Read a Page's posts with that Page token (getPagePosts).
 *
 * Uses the app-level Facebook App ID/Secret (NOT the Instagram app id used by the
 * separate Instagram-Login flow). One Meta app, two products.
 *
 * Docs: https://developers.facebook.com/docs/pages-api
 */

const API_VERSION = 'v21.0'
const DIALOG_BASE = `https://www.facebook.com/${API_VERSION}/dialog/oauth`
const GRAPH_BASE = `https://graph.facebook.com/${API_VERSION}`

// Permissions needed to list Pages and read their posts.
//  - pages_show_list      → list the Pages the user manages
//  - pages_read_engagement → read the Page's own posts
//  - pages_read_user_content → read engagement counts (likes/comments) on posts
// NOTE: pages_read_user_content must be ADDED to the app (use case → Permissions)
// before requesting it here, or login fails with "Invalid Scopes".
const SCOPES = ['pages_show_list', 'pages_read_engagement', 'pages_read_user_content']

export type FbPage = {
  id: string
  name: string
  access_token: string
  picture_url?: string
  fan_count?: number
  link?: string
}

export type FbPost = {
  id: string
  message?: string
  story?: string
  full_picture?: string
  permalink_url?: string
  created_time: string
  like_count?: number
  comment_count?: number
}

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(
      `Missing required env var ${name}. Copy .env.example to .env.local and fill it in.`
    )
  }
  return value
}

export function getConfig() {
  return {
    appId: requireEnv('FACEBOOK_APP_ID'),
    appSecret: requireEnv('FACEBOOK_APP_SECRET'),
    redirectUri: requireEnv('FACEBOOK_REDIRECT_URI')
  }
}

/** Step 1: the URL we send the user to in order to authorize our app. */
export function getAuthUrl(state?: string): string {
  const { appId, redirectUri } = getConfig()
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPES.join(','),
    // Force Facebook to re-prompt for any permission that isn't already granted
    // (e.g. one enabled on the app AFTER an earlier login) instead of silently
    // reusing the old grant.
    auth_type: 'rerequest'
  })
  if (state) params.set('state', state)
  return `${DIALOG_BASE}?${params.toString()}`
}

/** Step 3: trade the ?code for a SHORT-lived user access token. */
export async function exchangeCodeForToken(code: string): Promise<string> {
  const { appId, appSecret, redirectUri } = getConfig()
  const params = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    redirect_uri: redirectUri,
    code
  })

  const res = await fetch(`${GRAPH_BASE}/oauth/access_token?${params.toString()}`)
  const data = await res.json()
  if (!res.ok || !data?.access_token) {
    throw new Error(
      `Token exchange failed: ${data?.error?.message || JSON.stringify(data)}`
    )
  }
  return data.access_token
}

/** Step 4: upgrade the short-lived user token to a LONG-lived one (~60 days). */
export async function getLongLivedToken(
  shortToken: string
): Promise<{ access_token: string; expires_in: number }> {
  const { appId, appSecret } = getConfig()
  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: appId,
    client_secret: appSecret,
    fb_exchange_token: shortToken
  })

  const res = await fetch(`${GRAPH_BASE}/oauth/access_token?${params.toString()}`)
  const data = await res.json()
  if (!res.ok || !data?.access_token) {
    throw new Error(
      `Long-lived token exchange failed: ${
        data?.error?.message || JSON.stringify(data)
      }`
    )
  }
  return { access_token: data.access_token, expires_in: data.expires_in || 0 }
}

/** Step 5: list the Pages the user manages, each with its own Page token. */
export async function getPages(userToken: string): Promise<FbPage[]> {
  const fields = 'id,name,access_token,fan_count,link,picture{url}'
  const res = await fetch(
    `${GRAPH_BASE}/me/accounts?fields=${fields}&limit=100&access_token=${userToken}`,
    { cache: 'no-store' }
  )
  const data = await res.json()
  if (!res.ok || data?.error) {
    throw new Error(`Pages fetch failed: ${data?.error?.message || JSON.stringify(data)}`)
  }
  return (data?.data || []).map((p: any) => ({
    id: p.id,
    name: p.name,
    access_token: p.access_token,
    picture_url: p?.picture?.data?.url,
    fan_count: p.fan_count,
    link: p.link
  }))
}

/** Step 6: read a Page's published posts using its Page token. */
export async function getPagePosts(
  pageId: string,
  pageToken: string,
  limit = 24
): Promise<FbPost[]> {
  // Base fields work with just `pages_read_engagement`. The likes/comments
  // summaries additionally need `pages_read_user_content` — if that permission
  // isn't granted, requesting them fails the whole call (#10). So we try WITH the
  // counts first, and if Facebook rejects it, retry with base fields only. Posts
  // always load; the counts simply appear when the permission is present.
  const baseFields = ['id', 'message', 'story', 'full_picture', 'permalink_url', 'created_time']
  const richFields = [...baseFields, 'likes.summary(true)', 'comments.summary(true)']

  const tryFetch = async (fields: string[]) => {
    const res = await fetch(
      `${GRAPH_BASE}/${pageId}/posts?fields=${fields.join(',')}&limit=${limit}&access_token=${pageToken}`,
      { cache: 'no-store' }
    )
    const data = await res.json()
    return { ok: res.ok && !data?.error, data }
  }

  let { ok, data } = await tryFetch(richFields)
  if (!ok) {
    ;({ ok, data } = await tryFetch(baseFields))
  }
  if (!ok) {
    throw new Error(`Posts fetch failed: ${data?.error?.message || JSON.stringify(data)}`)
  }

  return (data?.data || []).map((p: any) => ({
    id: p.id,
    message: p.message,
    story: p.story,
    full_picture: p.full_picture,
    permalink_url: p.permalink_url,
    created_time: p.created_time,
    like_count: p?.likes?.summary?.total_count,
    comment_count: p?.comments?.summary?.total_count
  }))
}
