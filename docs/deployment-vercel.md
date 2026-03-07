# Deploying Aria to Vercel

This guide walks through deploying the Aria app to Vercel and wiring production Convex and WorkOS.

---

## Prerequisites

- Repo pushed to **GitHub** (so Vercel can import it).
- **Convex** project already set up (you’ve run `npx convex dev` at least once).
- **WorkOS** account (or Convex-managed WorkOS from `convex.json`).
- **Vercel** account (vercel.com, or via GitHub integration).

---

## Step 1: Convex production deployment

1. In the [Convex dashboard](https://dashboard.convex.dev), open your team and the **aria** project.
2. Ensure you have a **production** deployment (Convex often creates one when you first deploy). If not, create one or run:
   ```bash
   npx convex deploy
   ```
   and choose production when prompted.
3. In the Convex dashboard, switch to the **Production** deployment (dropdown in the sidebar).
4. Note your **Production deployment URL** (e.g. `https://your-project-123.convex.cloud`). You’ll need it as `NEXT_PUBLIC_CONVEX_URL` on Vercel.
5. In Production, set environment variables (Settings → Environment Variables):
   - `WORKOS_CLIENT_ID` — your **production** WorkOS Client ID.
   - `WORKOS_API_KEY` — your **production** WorkOS API key (`sk_live_...`).
   - `ELEVENLABS_API_KEY` — your ElevenLabs API key.
   - `GROQ_API_KEY` — your Groq API key.

---

## Step 2: WorkOS production configuration

1. In the [WorkOS dashboard](https://dashboard.workos.com), open the **production** environment (or the one you use for production).
2. Under **Redirects** (or Authentication → Redirect URIs), add your **production** callback URL. It will look like:
   - `https://aria.vercel.app/callback`  
   or  
   - `https://your-production-domain.com/callback`
3. Use the exact Vercel URL you’ll get in the next step (e.g. `https://aria-xxx.vercel.app`). You can add the final custom domain later and add a second redirect URI then.
4. Copy your **production** Client ID and API key; you’ll use them in Vercel and in Convex (step 1).

---

## Step 3: Import the project into Vercel

1. Go to [vercel.com](https://vercel.com) and sign in (e.g. with GitHub).
2. Click **Add New…** → **Project**.
3. **Import** the **aria** repo from GitHub. If you don’t see it, connect the GitHub account or the specific org that owns the repo.
4. Vercel will detect **Next.js** and prefill:
   - **Framework Preset**: Next.js
   - **Root Directory**: (leave blank unless the app is in a subdirectory)
   - **Build Command**: `next build` (or leave default)
   - **Output Directory**: (default)
5. Do **not** click Deploy yet. Go to **Environment Variables** first.

---

## Step 4: Set Vercel environment variables

In the Vercel project setup (or later in **Settings → Environment Variables**), add these. Prefer **Production** (and optionally Preview) for each.

| Name | Value | Notes |
|------|--------|--------|
| `NEXT_PUBLIC_CONVEX_URL` | `https://your-production.convex.cloud` | From Convex **production** dashboard URL. |
| `WORKOS_CLIENT_ID` | `client_01...` | Production WorkOS Client ID. |
| `WORKOS_API_KEY` | `sk_live_...` | Production WorkOS API key. |
| `WORKOS_COOKIE_PASSWORD` | (min 32 chars) | Same as local or a new secret; e.g. `openssl rand -base64 24`. |
| `WORKOS_REDIRECT_URI` | `https://your-app.vercel.app/callback` | Replace with your **actual** Vercel URL after first deploy if needed. |
| `NEXT_PUBLIC_WORKOS_REDIRECT_URI` | `https://your-app.vercel.app/callback` | Same as above (used by client). |
| `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` | Used for sign-out redirect; replace with real URL. |

**First deploy:** You can use a placeholder for the callback and app URL (e.g. `https://aria.vercel.app`) if you already reserved that name. After the first deploy, Vercel shows the real URL (e.g. `https://aria-abc123.vercel.app`). Then:

1. Update `WORKOS_REDIRECT_URI` and `NEXT_PUBLIC_WORKOS_REDIRECT_URI` to `https://<that-url>/callback`.
2. Update `NEXT_PUBLIC_APP_URL` to `https://<that-url>`.
3. Add the same callback URL in the WorkOS dashboard (step 2).
4. Redeploy (or trigger a new deployment) so the new env vars are used.

---

## Step 5: Deploy

1. Click **Deploy** in Vercel. The first build may take a couple of minutes.
2. When it finishes, open the **Visit** link (e.g. `https://aria-xxx.vercel.app`).
3. If you used a placeholder URL for callbacks:
   - Copy the real Vercel URL.
   - In Vercel: **Settings → Environment Variables**, edit the three variables above to use that URL, then redeploy.
   - In WorkOS: add `https://<real-url>/callback` as a redirect URI.
   - In Convex production: if you use `convex.json` with `buildEnv.VERCEL_PROJECT_PRODUCTION_URL`, Convex may read it from Vercel; otherwise ensure WorkOS credentials in Convex match the same production app.

---

## Step 6: Verify

1. Open the production URL and go to **Sign in**. You should be sent to WorkOS and then back to the app.
2. After sign-in, you should see the recordings list (empty is fine).
3. Open **Record**, grant microphone access, record a short clip, and stop. It should upload and then show as “Processing…” then “Ready” (once the pipeline runs).
4. Open a recording and confirm you see transcript and artifacts (summary, key points, action items).

If sign-in fails, double-check:

- WorkOS redirect URI exactly matches (including `/callback` and no trailing slash).
- `WORKOS_REDIRECT_URI` and `NEXT_PUBLIC_WORKOS_REDIRECT_URI` match that URL.
- Production WorkOS Client ID and API key are used (not test keys) in both Vercel and Convex.

If recording or pipeline fails, check Convex production logs and that `ELEVENLABS_API_KEY` and `GROQ_API_KEY` are set in the **production** Convex deployment.

---

## Optional: Custom domain

1. In Vercel: **Settings → Domains**, add your domain (e.g. `aria.yourdomain.com`).
2. Follow Vercel’s DNS instructions (CNAME or A record).
3. After the domain is active, add `https://aria.yourdomain.com/callback` to WorkOS redirect URIs and set:
   - `WORKOS_REDIRECT_URI` = `https://aria.yourdomain.com/callback`
   - `NEXT_PUBLIC_WORKOS_REDIRECT_URI` = `https://aria.yourdomain.com/callback`
   - `NEXT_PUBLIC_APP_URL` = `https://aria.yourdomain.com`
4. Redeploy.

---

## Summary checklist

- [ ] Convex production deployment exists; production env vars set (WorkOS, ElevenLabs, Groq).
- [ ] WorkOS production redirect URI added for `https://<your-vercel-url>/callback`.
- [ ] Repo imported in Vercel; build command `next build`.
- [ ] All required env vars set in Vercel (Convex URL, WorkOS, cookie password, redirect and app URLs).
- [ ] First deploy done; env vars updated with real Vercel URL if you used a placeholder.
- [ ] Sign-in and one recording flow tested end-to-end.
