# Aria — High-Level Design

**Product name**: Aria
**Created**: 2025-03-06
**Status**: Draft (Phase 1 — awaiting approval)

---

## 1. Problem statement and goals

**Problem**: Someone needs to capture voice recordings of situations (meetings, conversations, notes to self) from their phone, then get a usable transcript with **who said what** (diarization + attribution). The result must be accessible on the same device, without requiring a laptop or desktop.

**Goals**:

- **Record anywhere**: Start and stop voice recordings from a mobile-friendly web app, in the browser, with minimal friction. Support offline recording: queue on device and upload when back online so recording works in low-connectivity situations (e.g. subway, travel).
- **Transcribe with attribution**: After recording (or in near real time), produce a transcript that attributes segments to distinct speakers (voice diarization) so the user can see “Person A said X, Person B said Y.”
- **Secondary artifacts from transcripts**: Use the organized transcript as the source to produce derived artifacts (e.g. summaries, key points, action items). These are first-class outputs the user can view and use, not just the raw transcript.
- **Mobile-first**: The primary use case is on a phone. The UI must work well on small screens, with touch-friendly controls and layouts that don’t assume a keyboard or large viewport.
- **Private, personal use**: Built for you and your wife (and possibly a small number of people you invite). Auth and data are scoped per user; no multi-tenant or team/org features in scope.
- **Reliable and maintainable**: Use managed services (Vercel, Convex, WorkOS, etc.) so the app stays deployable and operable without custom server ops.

---

## 2. Target users and personas

**Primary users (personas)**:

- You and your wife (and optionally a small set of invited users). Each has their own account; each sees only their own recordings and transcripts.
- Use phone as the main device for this workflow.
- Record situations (e.g. work discussions, family conversations, quick voice memos) and want a readable transcript with speaker labels.
- Need access from the same phone; may occasionally use a larger screen but phone is the default.
- Expect the app to feel simple and fast: start recording, stop, then see (or get notified when) the transcript is ready.

No team/org personas (teammates, admins, shared workspaces) are in scope for this version.

---

## 3. System architecture overview

High-level flow:

1. **Client (mobile-first web app)**
   - Runs in the browser (PWA optional later).
   - Captures audio (mic), shows recording state, lists past recordings, displays transcripts with speaker attribution and secondary artifacts (e.g. summaries).
   - Communicates with backend via Convex (realtime/API) and with third-party services only through backend/serverless functions where needed.

2. **Auth**
   - Auth is currently optional: middleware is pass-through; sign-in/callback/token routes are stubbed. Convex uses a fixed `DEV_USER_ID` when identity is null so recording and sync work without login. WorkOS can be re-enabled later for production; see authentication LLD.

3. **Storage and app state**
   - Convex: user identity binding (or dev user when unauth), recording metadata, transcript segments, optional title, secondary artifacts (summaries, key points, action items), and pipeline status (e.g. “processing” vs “ready”).
   - File storage: audio blobs in Convex Blob Storage.

4. **Voice pipeline**
   - **Capture**: Browser MediaRecorder (WebM for small size). When online, upload to Convex. When offline (or upload fails), persist in IndexedDB and sync when connectivity returns.
   - **Transcription**: Groq Whisper (`whisper-large-v3-turbo`) via Groq API; single-speaker segments (no diarization in v1).
   - **LLM post-processing**: Groq with `openai/gpt-oss-120b` for generating title, summary, key points, and action items from the transcript. Titles can be backfilled from the frontend when missing or datetime-like.

5. **Deployment and delivery**
   - Vercel: host the web app and serverless/API routes if needed (e.g. to call ElevenLabs or Groq without exposing keys).
   - Convex: backend (DB + functions + realtime).
   - Resend: transactional email (e.g. magic link, notifications) if needed.

Conceptual flow:

```
[Phone browser] → record → upload audio → [Convex]
       ↑                                        ↓
       |                              [Convex action: voice pipeline]
       |                                        ↓
       |                              [Groq Whisper: transcribe]
       |                                        ↓
       |                              [Groq gpt-oss-120b: title + artifacts]
       |                                        ↓
       └──────── Convex (realtime) ─── store transcript + title + artifacts
```

---

## 4. Key design decisions and trade-offs

| Decision | Choice | Rationale / trade-off |
|----------|--------|------------------------|
| **Product name** | Aria | Single word, voice/melody connotation, works for repo, Vercel project, and branding. |
| **Transcription** | Groq Whisper | Single vendor (Groq) for both transcription and LLM; WebM supported; no diarization in v1. |
| **LLM** | Groq (`openai/gpt-oss-120b`) | Title, summary, key points, action items from transcript; used in pipeline and for title backfill. |
| **Backend / DB** | Convex | Realtime and serverless functions fit the “see when it’s ready” UX; per-user (or dev-user) data scoping. |
| **Auth** | Optional (WorkOS later) | Currently pass-through; Convex uses DEV_USER_ID when identity is null; WorkOS can be re-enabled for production. |
| **Deployment** | Vercel | You specified; good fit for a Next.js/React app and serverless. |
| **Email** | Resend | You specified; for magic links and optional notifications. |
| **Mobile experience** | Web-first, mobile-optimized | No native app in scope; one codebase, installable later as PWA if desired. |
| **Offline recording** | Queue on device, sync when online | In scope for v1; IndexedDB (or similar) for local persistence so recording works in low-connectivity situations; upload and process when back online. |
| **Secondary artifacts** | Derived from organized transcript | Summaries, key points, action items (etc.) generated by LLM; stored and displayed as first-class outputs alongside the transcript. |
| **Who speaks** | Single speaker in v1 | Transcript segments use a single speaker label; multi-speaker diarization can be added later. |

---

## 5. Non-goals (out of scope for this design)

- **Multi-tenant or team features**: No orgs, no shared workspaces, no team roles. Each account is independent; no sharing of recordings between users.
- **Real-time streaming transcription in the UI**: v1 can be “record → upload → process → show transcript”; live streaming can be a later enhancement.
- **Native iOS/Android apps**: Mobile-friendly web only for now.
- **Editing speaker names**: Optional later; v1 can show “Speaker 1”, “Speaker 2”, etc.
- **Public or unauthenticated access**: When auth is re-enabled, all access behind WorkOS; current build allows unauthenticated use with a dev user id for development.

---

## 6. Naming and branding (for repo and deployment)

- **App / product name**: **Aria**
- **Repo name**: `aria` (already in use)
- **Vercel project**: `aria` (or `aria-app` if you want to distinguish from other “aria” projects)
- **Convex project**: Can match (e.g. `aria` or `aria-prod`)

Use “Aria” consistently in the UI (e.g. “Aria — Voice notes with attribution”), domain (e.g. `aria.yourdomain.com` or `usearia.com`), and any docs or README.

---

**Phase 2 (LLDs)** are in `docs/llds/`: [authentication](llds/authentication.md), [recording-and-offline-sync](llds/recording-and-offline-sync.md), [voice-pipeline](llds/voice-pipeline.md), [data-model-and-convex-backend](llds/data-model-and-convex-backend.md), [mobile-client-ui](llds/mobile-client-ui.md).

**Phase 3 (EARS)** specs are in `docs/specs/`: [authentication-specs](specs/authentication-specs.md), [recording-and-sync-specs](specs/recording-and-sync-specs.md), [voice-pipeline-specs](specs/voice-pipeline-specs.md), [data-and-backend-specs](specs/data-and-backend-specs.md), [client-ui-specs](specs/client-ui-specs.md).

**Phase 4 (Implementation plan)** is [aria-v1-implementation-plan.2025-03-06.md](planning/aria-v1-implementation-plan.2025-03-06.md). Five phases: (1) Setup and auth, (2) Data model and backend, (3) Recording and offline sync, (4) Voice pipeline, (5) Client UI. **Next step**: Execute the plan; check off deliverables and update spec status in `docs/specs/` as work completes. Move the plan to `docs/planning/old/` when v1 is complete.
