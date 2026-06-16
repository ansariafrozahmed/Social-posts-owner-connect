# instagram-post

A standalone prototype of the **owner-only social connect** flow for woneview —
the same pattern as our Google Reviews owner connect, for **Instagram** and **Facebook**.

Two independent connectors (the user connects each network they want):
- **Instagram** — user logs in with **their own Business/Creator** account; we read
  **their own** posts via the official free **"Instagram API with Instagram Login"**.
  Personal accounts are not supported by the API.
- **Facebook** — user logs in with Facebook; we list the **Pages** they manage and read
  a selected Page's posts. Facebook's API can't read a personal profile feed — only Pages.

We never read arbitrary/other accounts — owner-only for both. Once proven here, we port
these into `woneview-updated` as products alongside Google Reviews (provider-based).

---

## What it does

**Instagram** (`src/lib/instagram.ts`):
1. `/` — landing with a **Connect Instagram** button.
2. `/api/instagram/auth` → Instagram authorization dialog.
3. `/api/instagram/callback` — exchanges `code` for a long-lived token (~60 days), httpOnly cookie.
4. `/posts` — server-fetches the connected account's profile + media, renders a grid.
5. `/api/instagram/disconnect` — clears the token.

**Facebook** (`src/lib/facebook.ts`):
1. `/` — **Connect Facebook** button.
2. `/api/facebook/auth` → Facebook OAuth dialog.
3. `/api/facebook/callback` — exchanges `code` for a long-lived USER token, httpOnly cookie.
4. `/facebook` — lists the user's Pages (with a picker) and renders the selected Page's posts.
5. `/api/facebook/disconnect` — clears the token.

---

## Meta app setup (one-time)

1. Go to <https://developers.facebook.com/apps> → **Create app** → choose
   **Business** type.
2. In the app dashboard, **Add product → Instagram → "API setup with Instagram login"**.
3. Under **Business login settings**, add the **OAuth redirect URI** — it must EXACTLY
   match `INSTAGRAM_REDIRECT_URI`, e.g. `https://localhost:3000/api/instagram/callback`.
   Meta requires HTTPS; for local dev use an https tunnel (ngrok / cloudflared) and put
   the tunnel URL here and in `.env.local`.
4. Copy the **Instagram app ID** and **Instagram app secret** into `.env.local`.
5. Add your Instagram account as an **Instagram Tester** (App roles → Roles), and accept
   the invite from the Instagram app (Settings → Apps and websites → Tester invites).
   This lets you test before App Review.
6. The account you connect must be a **Business or Creator** account (switch in the
   Instagram mobile app: Settings → Account type and tools).

> **Going to production** requires Meta **App Review** for the `instagram_business_basic`
> permission (Advanced Access). Until then only Instagram Testers can connect — this is
> the same "verification" gate the Google OAuth flow had.

### Facebook (same Meta app)

1. In the same app, **Add product → Facebook Login for Business**.
2. Under **Facebook Login → Settings**, add the **Valid OAuth Redirect URI** — must EXACTLY
   match `FACEBOOK_REDIRECT_URI`, e.g. `https://localhost:3000/api/facebook/callback`.
3. Copy the app-level **App ID** / **App Secret** (Settings → Basic) into `FACEBOOK_APP_ID` /
   `FACEBOOK_APP_SECRET`. (These are different from the Instagram app id.)
4. You manage Facebook posts through a **Page**, so have a Facebook Page on your test account.
5. While in development, add yourself under **App roles** so you can test before App Review.

> **Going to production** requires App Review for `pages_show_list` + `pages_read_engagement`.

---

## Run

```bash
cp .env.example .env.local   # then fill in the Meta values
npm run dev
```

Open the app at your configured `APP_BASE_URL` (e.g. the https tunnel). Click
**Connect Instagram** → authorize → land on `/posts`; or **Connect Facebook** →
authorize → land on `/facebook` and pick a Page.

---

## Notes / limitations

- **Owner-only:** reads the connected account's own media only.
- **Business/Creator only:** the API rejects personal accounts.
- **Token:** long-lived (~60 days) and refreshable; this prototype keeps it in a cookie.
  Production should store it encrypted per-user (mirror `google_connections`).
- **Media types:** `IMAGE` uses `media_url`; `VIDEO` uses `thumbnail_url`;
  `CAROUSEL_ALBUM` shows the album cover (children can be expanded later).
