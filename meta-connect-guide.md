# Meta Connect Guide — Instagram & Facebook (owner-only)

Complete setup to connect **Instagram** (own Business/Creator posts) and **Facebook**
(own Page posts) in the `instagram-post` prototype, using Meta's official free APIs.
This is the exact, ordered checklist — including every error we hit and its fix.

- Instagram = **"Instagram API with Instagram Login"** (`graph.instagram.com`)
- Facebook = **"Facebook Login for Business" + Pages API** (`graph.facebook.com`)
- Both live under **ONE Meta app**.

---

## 0. Prerequisites

- [ ] Instagram account switched to **Business or Creator** (IG app → Settings → Account type and tools). Personal accounts are rejected by the API.
- [ ] A **Facebook Page** you are an **Admin** of (FB posts come from Pages, not profiles).
- [ ] An **HTTPS tunnel** to your local dev server (Meta requires HTTPS redirect URIs). e.g. ngrok:
      `ngrok http <dev-port>` → gives `https://<sub>.ngrok-free.dev`.
      The tunnel port must match the port `npm run dev` runs on. The public domain (no port) is what goes in all Meta URLs.

> Throughout this guide, replace `https://YOUR-TUNNEL` with your actual tunnel URL,
> e.g. `https://sibling-tingly-flint.ngrok-free.dev`.

---

## 1. Create the Meta app

1. <https://developers.facebook.com/apps> → **Create app**.
2. App name (e.g. "woneview") + contact email.
3. **Use case** step (the new UI replaced "Add Product" with "Use cases"):
   - For Instagram, pick **"Manage messaging & content on Instagram."**
   - You can add the Facebook use case later (Step 3).
4. **Connect a Business Portfolio** when prompted (create one with your real business
   details — required later for App Review / Business Verification).

---

## 2. Instagram setup

### 2a. Configure the Instagram use case
- Left sidebar → **Use cases → Manage messaging & content on Instagram → Customize**.
- **Permissions:** ensure **`instagram_business_basic`** is added.
- **Instagram business login settings** (a.k.a. "API setup with Instagram login"):
  - **OAuth redirect URI:** `https://YOUR-TUNNEL/api/instagram/callback`
  - Copy the **Instagram app ID** and **Instagram app secret** (these are Instagram-specific,
    NOT the top-level App ID).

### 2b. Add yourself as an Instagram Tester (required in Development mode)
- App **Roles** → **Instagram Testers** → add your Instagram **username**.
- Accept the invite: instagram.com → **Settings → Apps and websites → Tester invites** → Accept.
- *(Without this you get **"Insufficient Developer Role"** at login.)*

### 2c. Instagram values for `.env.local`
```
INSTAGRAM_APP_ID=<Instagram app ID>
INSTAGRAM_APP_SECRET=<Instagram app secret>
INSTAGRAM_REDIRECT_URI=https://YOUR-TUNNEL/api/instagram/callback
```

---

## 3. Facebook setup

### 3a. Add the Page use case
- **Use cases → Add use case → "Manage everything on your Page."**

### 3b. Permissions (Customize → Permissions) — add all three:
- [ ] **`pages_show_list`** — list the Pages you manage
- [ ] **`pages_read_engagement`** — read the Page's own posts
- [ ] **`pages_read_user_content`** — read like/comment counts on posts
- *(Requesting a scope that isn't added here causes **"Invalid Scopes"** at login.)*

### 3c. App Domains + Website platform (App settings → Basic)
- [ ] **App Domains:** add `YOUR-TUNNEL` (domain only — no `https://`, no path).
- [ ] **+ Add Platform → Website → Site URL:** `https://YOUR-TUNNEL/`
- [ ] **Save Changes.**
- *(Skipping this causes **"The domain of this URL isn't included in the app's domains."**)*

### 3d. Facebook Login → Valid OAuth Redirect URIs
- **Facebook Login → Settings** (or inside the use case) → field **"Valid OAuth Redirect URIs"**:
  - Paste `https://YOUR-TUNNEL/api/facebook/callback`
  - **Press Enter** so it becomes a saved entry, then **Save Changes**.
  - The "Redirect URI to check" tool below only *validates* — it does not save. Add to the field above it.
  - *(Otherwise: **"This is an invalid redirect URI for this application."**)*

### 3e. Facebook values for `.env.local` (app-LEVEL App ID/Secret, not Instagram's)
- App settings → **Basic** → copy **App ID** and **App Secret**.
```
FACEBOOK_APP_ID=<app-level App ID>
FACEBOOK_APP_SECRET=<app-level App Secret>
FACEBOOK_REDIRECT_URI=https://YOUR-TUNNEL/api/facebook/callback
```

---

## 4. `.env.local` (full)

Every URL is the PUBLIC tunnel domain (no port). The local port only matters for what
the tunnel forwards to.

```
INSTAGRAM_APP_ID=...
INSTAGRAM_APP_SECRET=...
INSTAGRAM_REDIRECT_URI=https://YOUR-TUNNEL/api/instagram/callback

FACEBOOK_APP_ID=...
FACEBOOK_APP_SECRET=...
FACEBOOK_REDIRECT_URI=https://YOUR-TUNNEL/api/facebook/callback

APP_BASE_URL=https://YOUR-TUNNEL
```

> All four URLs above must use the **same** tunnel domain, and the redirect URIs must be
> **character-for-character identical** to what's registered in Meta.

---

## 5. Run & connect

```bash
cd E:\Workplace\woneview\instagram-post
npm install        # first time only
npm run dev
```

- **Restart `npm run dev` whenever you change `.env.local`** (env is read only at startup).
- Open the **tunnel URL** (not localhost) in the browser.
- **Connect Instagram** → authorize → land on `/posts` with your media grid.
- **Connect Facebook** → on the **"Which Pages do you want to use?"** screen **select ALL Pages**
  you want → keep all permissions ON → land on `/facebook`, pick a Page, see its posts.

---

## 6. Consistency checklist (everything must match the same tunnel domain)

| Where | Value |
|---|---|
| App settings → Basic → **App Domains** | `YOUR-TUNNEL` (domain only) |
| App settings → Basic → **Website → Site URL** | `https://YOUR-TUNNEL/` |
| Instagram → **OAuth redirect URI** | `https://YOUR-TUNNEL/api/instagram/callback` |
| Facebook Login → **Valid OAuth Redirect URIs** | `https://YOUR-TUNNEL/api/facebook/callback` |
| `.env.local` → `INSTAGRAM_REDIRECT_URI` | same as IG redirect above |
| `.env.local` → `FACEBOOK_REDIRECT_URI` | same as FB redirect above |
| `.env.local` → `APP_BASE_URL` | `https://YOUR-TUNNEL` |

---

## 7. Troubleshooting (every error we actually hit)

| Error | Cause → Fix |
|---|---|
| **Insufficient Developer Role** | The IG/FB account isn't a role-holder while app is in Dev mode → add it as an **Instagram Tester** (IG) / **App Role** (FB) and **accept** the invite. |
| **The domain of this URL isn't included in the app's domains** | Tunnel domain not in **App Domains** → add it in App settings → Basic + add a **Website** platform with `https://YOUR-TUNNEL/`, Save. |
| **This is an invalid redirect URI for this application** | URL not saved in **Valid OAuth Redirect URIs** → paste into that field, press **Enter**, **Save Changes** (the "check" tool only validates). |
| **Invalid Scopes: pages_read_engagement** (or other) | Permission not added to the app → add it under the use case's **Permissions**, then reconnect. |
| **redirect_uri does not match** | `.env.local` redirect ≠ the one registered in Meta → make identical. |
| **Failed to fetch RSC payload …/api/…/auth** (browser warning) | Benign — Next `<Link>` to a route handler that redirects externally. We use plain `<a>` tags so it does a clean full navigation. |
| Authorized but lands on a broken page | `APP_BASE_URL` was still `localhost` → set it to the tunnel domain, restart dev. |
| **(#10) requires 'pages_read_engagement' …** on posts | Token was minted **before** the permission was granted, OR a requested field needs a permission you don't have. Disconnect + reconnect to mint a fresh token; for like/comment counts you also need **`pages_read_user_content`**. The code now **auto-retries without the count fields** so posts still load. |
| Posts load but **no like/comment counts** | `pages_read_user_content` not granted → add it (use case → Permissions), disconnect + reconnect granting it. Verify with the debug route (`has_pages_read_user_content`). |
| **Only one of multiple Pages shows** | Not all Pages granted at consent, or you're not an **Admin** on the missing Page → reconnect and **select all Pages** on the "Which Pages?" step; ensure Admin role on each. |

---

## 8. Debug route

A built-in diagnostic shows what your Facebook token actually has:

```
https://YOUR-TUNNEL/api/facebook/debug
```

Returns: `granted` permissions, `has_pages_read_engagement`,
`has_pages_read_user_content`, `pages_count`, `page_names`, and a live `postsProbe`
of the first Page's `/posts`.

> ⚠️ This route exposes token-derived data — **delete `src/app/api/facebook/debug/route.ts`
> before any real deployment.**

---

## 9. Going to production (later)

- Both flows need Meta **App Review** (Advanced Access) for their permissions
  (`instagram_business_basic` / `pages_read_engagement` / `pages_read_user_content`).
- Requires **Business Verification** via the connected Business Portfolio.
- Until then, only added **Testers / Roles** can connect.
- Switch from cookie token storage to **encrypted per-user DB storage** when porting into
  the main product.
