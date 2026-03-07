# Aria

Voice recordings with transcription, speaker diarization, and secondary artifacts (summaries, key points, action items). Mobile-first web app.

## Stack

- **Next.js** (App Router) + **Convex** (backend, realtime, file storage)
- **WorkOS AuthKit** (email magic link / sign-in)
- **ElevenLabs** (speech-to-text + diarization)
- **Groq** (LLM for cleanup and artifacts)
- **Vercel** (deployment)

## Setup

1. **Install and run Convex** (creates project and generates types):

   ```bash
   npm install
   npx convex dev
   ```

   Follow the prompts to create or link a Convex project. This will overwrite `convex/_generated/` with real generated code.

2. **Environment variables**

   - Copy `.env.local.example` to `.env.local` and fill in:
     - `NEXT_PUBLIC_CONVEX_URL` — from Convex dashboard after `npx convex dev`
     - WorkOS: `WORKOS_CLIENT_ID`, `WORKOS_API_KEY`, `WORKOS_COOKIE_PASSWORD`, `WORKOS_REDIRECT_URI`, `NEXT_PUBLIC_WORKOS_REDIRECT_URI`
   - In Convex dashboard (or `npx convex env set`): `ELEVENLABS_API_KEY`, `GROQ_API_KEY`

3. **WorkOS**

   - In WorkOS dashboard, set redirect URI to `http://localhost:3000/callback` (and your production callback URL).
   - If using Convex-managed WorkOS (via `convex.json`), env may be provisioned when you run `npx convex dev`.

4. **Run the app**

   ```bash
   npm run dev
   ```

   With `npx convex dev` running in another terminal, the app will use your Convex backend. Open `http://localhost:3000`, sign in, then record and view transcripts + artifacts.

## Project structure

- `convex/` — schema, recordings (mutations/queries), voice pipeline (ElevenLabs + Groq action)
- `src/app/` — Next.js routes: `/`, `/sign-in`, `/record`, `/recordings`, `/recordings/[id]`, `/api/convex-token`, `/api/sign-out`, `/callback`
- `src/components/` — ConvexClientProvider (auth + Convex), SyncPendingRecordings (offline queue sync)
- `src/lib/` — usePendingUploads (IndexedDB queue for offline recordings)
- `docs/` — HLD, LLDs, EARS specs, implementation plan

## Deployment

See **[docs/deployment-vercel.md](docs/deployment-vercel.md)** for step-by-step deployment to Vercel (Convex production, WorkOS redirects, and environment variables).

## Design docs

See `docs/high-level-design.md` for goals and architecture, `docs/planning/aria-v1-implementation-plan.2025-03-06.md` for the implementation plan and spec traceability.
