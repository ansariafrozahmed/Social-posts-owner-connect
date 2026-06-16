/**
 * Instagram API helpers — "Instagram API with Instagram Login" (owner-only).
 *
 * This is Meta's OFFICIAL, FREE flow for Business/Creator accounts. The user
 * logs in with their own Instagram account and we read THEIR OWN posts. It does
 * NOT use a Facebook Page (unlike the older Graph API) and it can only read the
 * connected account's media — never arbitrary accounts.
 *
 * Flow:
 *   1. Redirect user to the Instagram authorize dialog (getAuthUrl).
 *   2. Instagram redirects back with ?code=...
 *   3. Exchange code -> short-lived token (exchangeCodeForToken).
 *   4. Exchange short-lived -> long-lived token, ~60 days (getLongLivedToken).
 *   5. Read profile + media with the long-lived token (getProfile / getMedia).
 *
 * Docs: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login
 */

const AUTH_BASE = 'https://www.instagram.com/oauth/authorize'
const TOKEN_URL = 'https://api.instagram.com/oauth/access_token'
const GRAPH_BASE = 'https://graph.instagram.com'

// Scopes needed just to READ the owner's profile + media.
const SCOPES = ['instagram_business_basic']

export type IgProfile = {
  user_id: string
  username: string
  account_type?: string
  name?: string
  profile_picture_url?: string
  followers_count?: number
  media_count?: number
}

export type IgMedia = {
  id: string
  caption?: string
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
  media_url?: string
  thumbnail_url?: string
  permalink: string
  timestamp: string
  like_count?: number
  comments_count?: number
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
    appId: requireEnv('INSTAGRAM_APP_ID'),
    appSecret: requireEnv('INSTAGRAM_APP_SECRET'),
    redirectUri: requireEnv('INSTAGRAM_REDIRECT_URI')
  }
}

/** Step 1: the URL we send the user to in order to authorize our app. */
export function getAuthUrl(state?: string): string {
  const { appId, redirectUri } = getConfig()
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPES.join(',')
  })
  if (state) params.set('state', state)
  return `${AUTH_BASE}?${params.toString()}`
}

/** Step 3: trade the ?code for a SHORT-lived access token (~1 hour). */
export async function exchangeCodeForToken(
  code: string
): Promise<{ access_token: string; user_id: string }> {
  const { appId, appSecret, redirectUri } = getConfig()

  const body = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    // Instagram appends "#_" to the code on redirect — strip anything after it.
    code: code.replace(/#_$/, '')
  })

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  })

  const data = await res.json()
  if (!res.ok || !data?.access_token) {
    throw new Error(
      `Token exchange failed: ${data?.error_message || JSON.stringify(data)}`
    )
  }
  return { access_token: data.access_token, user_id: String(data.user_id) }
}

/** Step 4: upgrade the short-lived token to a LONG-lived one (~60 days). */
export async function getLongLivedToken(
  shortToken: string
): Promise<{ access_token: string; expires_in: number }> {
  const { appSecret } = getConfig()
  const params = new URLSearchParams({
    grant_type: 'ig_exchange_token',
    client_secret: appSecret,
    access_token: shortToken
  })

  const res = await fetch(`${GRAPH_BASE}/access_token?${params.toString()}`)
  const data = await res.json()
  if (!res.ok || !data?.access_token) {
    throw new Error(
      `Long-lived token exchange failed: ${
        data?.error?.message || JSON.stringify(data)
      }`
    )
  }
  return { access_token: data.access_token, expires_in: data.expires_in }
}

/** Read the connected account's profile. */
export async function getProfile(token: string): Promise<IgProfile> {
  const fields = [
    'user_id',
    'username',
    'account_type',
    'name',
    'profile_picture_url',
    'followers_count',
    'media_count'
  ].join(',')

  const res = await fetch(
    `${GRAPH_BASE}/me?fields=${fields}&access_token=${token}`,
    { cache: 'no-store' }
  )
  const data = await res.json()
  if (!res.ok || data?.error) {
    throw new Error(`Profile fetch failed: ${data?.error?.message || JSON.stringify(data)}`)
  }
  return data as IgProfile
}

/** Read the connected account's media (posts). */
export async function getMedia(token: string, limit = 24): Promise<IgMedia[]> {
  const fields = [
    'id',
    'caption',
    'media_type',
    'media_url',
    'thumbnail_url',
    'permalink',
    'timestamp',
    'like_count',
    'comments_count'
  ].join(',')

  const res = await fetch(
    `${GRAPH_BASE}/me/media?fields=${fields}&limit=${limit}&access_token=${token}`,
    { cache: 'no-store' }
  )
  const data = await res.json()
  if (!res.ok || data?.error) {
    throw new Error(`Media fetch failed: ${data?.error?.message || JSON.stringify(data)}`)
  }
  return (data?.data || []) as IgMedia[]
}
