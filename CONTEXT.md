# instagram-post — project context (handoff)

Paste this whole file into a new Claude conversation to give it full context. It
describes the project, what's already built, what's left, and the exact Meta app
setup steps using Meta's **latest "Use cases"** dashboard (the old "Add Product"
button no longer exists).

---

## What this project is

A standalone **Next.js** prototype that lets a user connect **their own** social
accounts and pull **their own** posts, via Meta's official, free APIs. It's a
proof-of-concept for a larger app ("woneview", a reviews/widgets SaaS) — once the
connect→fetch flow is proven here, it will be ported into the main product as new
"products" alongside an existing Google Reviews integration.

Two independent, owner-only connectors:
- **Instagram** — user logs in with their own **Business/Creator** account; we read
  their own media. Uses **"Instagram API with Instagram Login"** (`graph.instagram.com`,
  permission `instagram_business_basic`). Personal IG accounts are NOT supported by the API.
- **Facebook** — user logs in with Facebook; we list the **Pages** they manage and read a
  selected Page's posts. Uses **Facebook Login for Business** (`graph.facebook.com`,
  permissions `pages_show_list`, `pages_read_engagement`). Facebook's API can't read a
  personal profile feed — only Pages.

Both run under **one Meta app**.

---

## Tech stack

- Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4, `src/` dir.
- No database — OAuth tokens are stored in **httpOnly cookies** (prototype only).
  Production would persist them encrypted per-user.
- Located at `E:\Workplace\woneview\instagram-post`.

---

## What's already built (code is complete)

```
src/
├── lib/
│   ├── instagram.ts        # IG helpers: getAuthUrl, exchangeCodeForToken,
│   │                       #   getLongLivedToken, getProfile, getMedia
│   └── facebook.ts         # FB helpers: getAuthUrl, exchangeCodeForToken,
│                           #   getLongLivedToken, getPages, getPagePosts
└── app/
    ├── page.tsx            # landing: "Connect Instagram" + "Connect Facebook" cards
    ├── posts/page.tsx      # Instagram: profile + media grid
    ├── facebook/page.tsx   # Facebook: Page picker + posts grid
    └── api/
        ├── instagram/{auth,callback,disconnect}/route.ts
        └── facebook/{auth,callback,disconnect}/route.ts
```

**Instagram flow:** `/api/instagram/auth` → Instagram authorize dialog → redirects to
`/api/instagram/callback` with `?code` → we exchange code → short-lived token →
long-lived token (~60d) → store in `ig_token` cookie → redirect to `/posts`, which
server-fetches profile + media and renders a grid.

**Facebook flow:** same shape; `fb_token` cookie → `/facebook`, which lists the user's
Pages (with a picker) and renders the selected Page's posts.

Media handling: IG `IMAGE` uses `media_url`, `VIDEO` uses `thumbnail_url`,
`CAROUSEL_ALBUM` shows the album cover. FB posts use `full_picture`.

---

## What's LEFT to do

1. Finish configuring the **Meta app** (steps below) — this is the current blocker.
2. Run the app over **HTTPS** (Meta requires HTTPS redirect URIs) using a tunnel.
3. Fill `.env.local` and test the connect→fetch flow.

Nothing in the code needs to change to get a first successful connection — it's purely
Meta-app config + running it. (Optional later: persist tokens in a DB, add a
CAROUSEL_ALBUM multi-photo expander, token-refresh job.)

---

## Meta app setup — LATEST "Use cases" dashboard (no "Add Product")

Meta replaced **Add Product** with **Use cases**. Navigation now:

1. Go to <https://developers.facebook.com/apps> → open your app.
2. In the left sidebar you'll see **Use cases** (instead of "Products"). The app was
   created with the use case **"Manage messaging & content on Instagram."**
3. Click that use case → **Customize** (or **Settings/Edit**). Inside you'll find:
   - **Permissions** — make sure **`instagram_business_basic`** is added/requested.
   - **Settings** → the **Instagram business login** configuration. This is where the
     old "API setup with Instagram login" now lives.

### Get the Instagram credentials + set the redirect URI

Inside the use case's Instagram business login settings:
- Copy the **Instagram app ID** and **Instagram app secret** → these go in `.env.local`
  as `INSTAGRAM_APP_ID` / `INSTAGRAM_APP_SECRET`. (They are NOT the same as the
  top-level App ID under App settings → Basic.)
- Add the **OAuth redirect URI** — must EXACTLY match `INSTAGRAM_REDIRECT_URI`
  (e.g. `https://<your-tunnel>.trycloudflare.com/api/instagram/callback`).

### Add yourself as a tester (required before App Review)

- App **Roles** → add your Instagram username as an **Instagram Tester**.
- Accept the invite at `instagram.com → Settings → Apps and websites → Tester invites`.
- Your IG account must be **Business or Creator** (switch in the IG mobile app:
  Settings → Account type and tools).

### Facebook (same app, optional second connector)

- Add the **Facebook Login for Business** use case (or product equivalent in the UI).
- In its settings, add **Valid OAuth Redirect URI**:
  `https://<your-tunnel>/api/facebook/callback`.
- Copy the **app-level** App ID/Secret (App settings → Basic) into
  `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET`.
- Your test account must manage a **Facebook Page** (FB posts come from Pages).

> If you can't find a setting by the names above, the Meta UI shifts often — look for
> "Business login", "OAuth redirect URI", "Generate access token", and the Instagram
> app id/secret. Ask Claude with a screenshot of the current screen if stuck.

---

## HTTPS tunnel (required for local dev)

Instagram redirect URIs must be HTTPS — `localhost` won't work. Use **cloudflared**
(free, no signup, no warning page):

```bash
# install once (Windows): winget install --id Cloudflare.cloudflared
cloudflared tunnel --url http://localhost:3000
```

It prints `https://<random>.trycloudflare.com`. Keep it running. Use that URL in BOTH
Meta's redirect URI and `.env.local`. (A quick tunnel changes URL on each restart —
update both places each time, or set up a stable named tunnel.)

ngrok works too (`ngrok http 3000`) but its free warning page can disrupt the redirect.

---

## .env.local

```
INSTAGRAM_APP_ID=<Instagram app ID>
INSTAGRAM_APP_SECRET=<Instagram app secret>
INSTAGRAM_REDIRECT_URI=https://<tunnel>.trycloudflare.com/api/instagram/callback

FACEBOOK_APP_ID=<app-level App ID>
FACEBOOK_APP_SECRET=<app-level App secret>
FACEBOOK_REDIRECT_URI=https://<tunnel>.trycloudflare.com/api/facebook/callback

APP_BASE_URL=https://<tunnel>.trycloudflare.com
```

Redirect URIs must be character-for-character identical to what's registered in Meta.

---

## Run

```bash
cd E:\Workplace\woneview\instagram-post
npm install        # first time
npm run dev
```

Open the **tunnel URL** (not localhost) → **Connect Instagram** → authorize → land on
`/posts` with your post grid. Facebook → `/facebook` → pick a Page.

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `redirect_uri does not match` | The URI in `.env.local` ≠ the one in Meta. Make them identical. |
| `Missing required env var …` | `.env.local` not filled, or tunnel URL changed but env not updated. Restart `npm run dev` after edits. |
| Authorize fails / app not available | IG account isn't Business/Creator, or Tester invite not accepted. |
| `/posts` loads but empty | Account has no posts, or it's a personal (unsupported) account. |
| Tunnel URL changed | Quick tunnels get a new URL each run — update Meta + `.env.local`. |

---

## Going to production (later)

Both flows need Meta **App Review** (Advanced Access) for their permissions
(`instagram_business_basic` / `pages_read_engagement`) and **Business Verification**
via the connected Business Portfolio. Until then, only added Testers can connect.
