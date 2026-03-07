# Aria v1 Implementation Plan

**Created**: 2025-03-06  
**Owner**: Implementation team  
**Status**: Planning  
**Design docs**: [HLD](../high-level-design.md), [LLDs](../llds/)  
**EARS specs**: [specs](../specs/)

## Overview

Implement Aria v1: mobile-first web app for voice recording with transcription, diarization (speaker attribution), and secondary artifacts (summary, key points, action items). Stack: Next.js, Convex, WorkOS AuthKit, ElevenLabs STT, Groq; offline recording with IndexedDB sync. All specs in `docs/specs/` are in scope.

## Success Criteria

- User can sign in with email (magic link or OTP), see only their data.
- User can record on phone, upload when online or queue offline and sync when back online.
- Each recording is transcribed and diarized (ElevenLabs), then post-processed for artifacts (Groq); transcript and artifacts appear in the app with realtime updates.
- UI is mobile-first, touch-friendly, with clear states (recording, uploading, processing, ready, failed) and error messaging.

## Requirements Traceability

| Phase | Specs | Count |
|-------|-------|-------|
| 1. Setup and auth | AUTH-UI-001–006, AUTH-BE-001–004 | 10 |
| 2. Data model and backend | DATA-BE-001–013 | 13 |
| 3. Recording and offline sync | REC-UI-001–009, REC-BE-001–006 | 15 |
| 4. Voice pipeline | PIPE-BE-001–013 | 13 |
| 5. Client UI | UI-NAV-001, UI-UI-001–018 | 19 |

**Total**: 70 specs across 5 phases.

---

## Phase 1: Project setup and authentication

**Goal**: Repo, Next.js app, Convex and WorkOS AuthKit wired; user can sign in with email and reach an authenticated home (empty recording list).

### Deliverables

1. **Repo and app shell**
   - **Specs**: (foundation for all)
   - Next.js project (App Router or Pages as chosen), Convex provider, Tailwind (or chosen CSS).
   - Deploy to Vercel; Convex project created; env vars documented (e.g. `.env.example`).

2. **WorkOS + Convex auth**
   - **Specs**: AUTH-BE-001, AUTH-BE-003, AUTH-BE-004
   - ConvexProviderWithAuthKit (or equivalent) with WorkOS; callback/redirect URLs configured in WorkOS dashboard.
   - Secrets in env only; no auth keys in client bundle.

3. **Sign-in and callback UI**
   - **Specs**: AUTH-UI-001, AUTH-UI-002, AUTH-UI-003, AUTH-UI-004, AUTH-UI-005, AUTH-UI-006
   - Sign-in screen when unauthenticated (e.g. "Sign in with email"); submit email → WorkOS flow → callback completes session → redirect to home.
   - Protected layout: if no session, show sign-in; if session, show app (placeholder home with "Recordings" and empty state for Phase 2).

4. **Identity and data scoping**
   - **Specs**: AUTH-BE-002
   - Convex auth used in all backend functions; placeholder query that returns data scoped by authenticated user (e.g. empty list) so pattern is established.

### Testing requirements

- **AUTH-UI-001 to AUTH-UI-005**: Sign-in flow (unauthenticated → submit email → callback → home); session persists on reload.
- **AUTH-BE-001, AUTH-BE-002**: Convex queries/mutations receive and use user identity.
- **AUTH-UI-006**: Denied/dismissed permission or invalid state shows message, no assumed auth.

### Definition of done

- [ ] Next.js app runs locally and deploys to Vercel; Convex dashboard connected.
- [ ] WorkOS sign-in and callback work; user lands on authenticated home.
- [ ] All Phase 1 deliverables implemented with `@spec` annotations where applicable.
- [ ] Phase 1 specs verified (AUTH-*); manual or automated tests as above.
- [ ] No secrets in client bundle; redirect URIs allowlisted in WorkOS.

---

## Phase 2: Data model and Convex backend

**Goal**: Recordings schema, blob storage, mutations (upload + create recording + trigger pipeline), queries (list, get with realtime), and pipeline action stub.

### Deliverables

1. **Convex schema (recordings)**
   - **Specs**: DATA-BE-001, DATA-BE-002, DATA-BE-003, DATA-BE-004, DATA-BE-005, DATA-BE-006
   - Table `recordings` with userId, status, audioStorageId, createdAt, durationSeconds?, errorMessage?, transcriptSegments?, artifacts?; indexes by userId and userId+createdAt.

2. **Upload mutation and blob storage**
   - **Specs**: DATA-BE-007, DATA-BE-008, DATA-BE-012
   - Mutation: generate upload URL (Convex file storage), create recording doc (userId from auth, status uploaded or pending_processing), return recording id to client. Client can upload blob then call mutation with storage id, or mutation accepts upload flow per Convex API.
   - Blob storage used for audio; pipeline can read by storage id.

3. **Queries**
   - **Specs**: DATA-BE-009, DATA-BE-010, DATA-BE-011
   - `listRecordings`: by userId, order by createdAt desc; return id, status, createdAt, durationSeconds?, summary preview?.
   - `getRecording`: by id, only if userId matches auth; return full doc (transcript + artifacts when ready). Realtime subscription supported.

4. **Pipeline action stub**
   - **Specs**: DATA-BE-013
   - Action `runVoicePipeline(recordingId)`: fetch recording and blob; for Phase 2, set status to transcribing then ready with placeholder transcript/artifacts (or leave for Phase 4). Invoked after upload in mutation.

### Testing requirements

- **DATA-BE-007, DATA-BE-008**: Upload creates one recording doc with correct userId and status.
- **DATA-BE-009**: List returns only current user's recordings, newest first.
- **DATA-BE-010**: Get returns single recording only when owner; rejects others.
- **DATA-BE-011**: Subscribing to getRecording updates when doc changes (realtime).
- **DATA-BE-013**: Action is invokable and can read blob; status progression testable in Phase 4.

### Definition of done

- [ ] Schema deployed; upload flow creates recording and stores blob.
- [ ] List and get queries work with auth; realtime works for getRecording.
- [ ] Pipeline action exists and is triggered after upload (stub or real pipeline).
- [ ] All Phase 2 deliverables with `@spec` annotations; Phase 2 specs verified.

---

## Phase 3: Recording and offline sync

**Goal**: Client can record (MediaRecorder), upload when online, and when offline (or upload fails) persist to IndexedDB and sync when back online; pending-upload indicator.

### Deliverables

1. **Capture and recording UI**
   - **Specs**: REC-UI-001, REC-UI-002, REC-UI-003, REC-UI-004, REC-BE-001
   - Record button → request mic → MediaRecorder start; show duration (and optional level). Stop → end recording. Format compatible with backend and ElevenLabs.
   - Handle permission denied/dismissed with clear message.

2. **Upload when online**
   - **Specs**: REC-UI-005, REC-BE-002, REC-BE-003
   - On stop (online): upload blob to Convex (generateUploadUrl + PUT or Convex client API), create recording via mutation; show "Uploading…" until done.

3. **Offline queue (IndexedDB)**
   - **Specs**: REC-UI-006, REC-BE-004, REC-BE-006
   - On stop (offline or upload fails): write blob + metadata to IndexedDB; show "Saved offline" (or similar). Cap queue size/count with eviction (e.g. FIFO).

4. **Sync on load and on connectivity**
   - **Specs**: REC-UI-007, REC-BE-005, REC-UI-008, REC-UI-009
   - On app load and on `online` event: drain pending queue (upload each item, on success remove from IndexedDB, on failure keep for retry). Clear error messaging on failure.

5. **Pending uploads indicator**
   - **Specs**: UI-UI-016, UI-UI-017
   - Show "N pending uploads" or banner when queue non-empty; clear when queue empty after successful sync.

### Testing requirements

- **REC-UI-001, REC-UI-002**: Start/stop recording; duration visible.
- **REC-UI-003, REC-UI-004**: Permission request and denial handling.
- **REC-UI-005, REC-BE-002, REC-BE-003**: Online stop → upload → one recording created.
- **REC-UI-006, REC-BE-004**: Offline/failed upload → saved to IndexedDB, message shown.
- **REC-UI-007, REC-BE-005**: After going online, pending items upload and are removed from queue; UI-UI-016/017 indicator updates.

### Definition of done

- [ ] Record → stop → upload (online) creates recording in Convex and shows in list.
- [ ] Record → stop (offline or fail) saves to IndexedDB and shows pending state; sync when online.
- [ ] Pending count/indicator visible; clears when sync completes.
- [ ] All Phase 3 deliverables with `@spec` annotations; Phase 3 specs verified.

---

## Phase 4: Voice pipeline (ElevenLabs + Groq)

**Goal**: Pipeline action: fetch audio, call ElevenLabs (transcribe + diarize), call Groq (cleanup + artifacts), write transcript and artifacts to recording, set status to ready or failed.

### Deliverables

1. **Pipeline trigger and state**
   - **Specs**: PIPE-BE-001, PIPE-BE-002, PIPE-BE-003, PIPE-BE-004, PIPE-BE-013
   - Action triggered from mutation after upload. Status transitions: uploaded → transcribing → transcribed → post_processing → ready (or failed). Run once per recording; idempotent or mark failed on partial write.

2. **ElevenLabs integration**
   - **Specs**: PIPE-BE-005, PIPE-BE-006, PIPE-BE-007, PIPE-BE-008
   - Call ElevenLabs STT with diarization; parse response to segments (speakerId, text, optional timestamps). Write segments to recording doc. On failure: set status failed, store errorMessage, do not call Groq.

3. **Groq integration**
   - **Specs**: PIPE-BE-009, PIPE-BE-010, PIPE-BE-011, PIPE-BE-012
   - Call Groq with transcript; prompt for summary, keyPoints, actionItems. Parse JSON (or equivalent) and write to recording doc. On failure: retain transcript; mark artifacts missing or status failed per implementation choice.

4. **Secrets and env**
   - ElevenLabs and Groq API keys in Convex env only; action reads env and calls APIs.

### Testing requirements

- **PIPE-BE-001 to PIPE-BE-004**: New recording triggers action; status progresses; no duplicate runs.
- **PIPE-BE-005 to PIPE-BE-008**: ElevenLabs returns segments; stored correctly; failure sets status and errorMessage.
- **PIPE-BE-009 to PIPE-BE-012**: Groq returns artifacts; stored correctly; failure handling as designed.
- **PIPE-BE-013**: Retry or fail semantics verified.

### Definition of done

- [ ] End-to-end: upload recording → pipeline runs → recording has transcript segments and artifacts, status ready.
- [ ] Failure paths: ElevenLabs or Groq failure leaves recording in consistent state (failed or partial with message).
- [ ] All Phase 4 deliverables with `@spec` annotations; Phase 4 specs verified.
- [ ] No API keys in client or logs.

---

## Phase 5: Client UI (list, detail, realtime)

**Goal**: Recording list (newest first, status, preview), recording detail (transcript with speaker labels, summary, key points, action items), processing state and realtime updates; Delete optional; mobile-first layout and pending indicator (already in Phase 3).

### Deliverables

1. **Layout and nav**
   - **Specs**: UI-NAV-001, UI-UI-001, UI-UI-002, UI-UI-018
   - Mobile-first layout; touch targets ≥ 44px; accessible labels and recording state; clear error messages. Larger viewport does not break.

2. **Recording list (home)**
   - **Specs**: UI-UI-003, UI-UI-004, UI-UI-005, UI-UI-006
   - List from listRecordings: date/time, status, duration, optional summary preview. Empty state when no recordings. Record button (FAB or header). Tap item → navigate to detail.

3. **Recording screen (in progress)**
   - **Specs**: UI-UI-007, UI-UI-008, UI-UI-009
   - Recording view: large Stop, duration. On stop: "Uploading…" or "Saved offline" as per Phase 3; then back to list or pending state.

4. **Recording detail**
   - **Specs**: UI-UI-010, UI-UI-011, UI-UI-012, UI-UI-013, UI-UI-014, UI-UI-015
   - Subscribe to getRecording(id). Processing: show "Processing…" (optional step). Ready: transcript with "Speaker 1: …", "Speaker 2: …"; summary, key points, action items with clear hierarchy. Failed: error message and optional detail. Back to list; optional Delete with confirm.

5. **Pending uploads (reinforce)**
   - **Specs**: UI-UI-016, UI-UI-017
   - Already delivered in Phase 3; verify indicator and clear-on-sync behavior from UI perspective.

### Testing requirements

- **UI-UI-003 to UI-UI-006**: List shows user's recordings; empty state; Record opens recording flow; tap opens detail.
- **UI-UI-007 to UI-UI-009**: Recording and upload/offline states display correctly.
- **UI-UI-010 to UI-UI-015**: Detail shows processing then ready (realtime); transcript and artifacts render; failed shows message; back and delete work.
- **UI-UI-016, UI-UI-017**: Pending indicator and clear when synced.
- **UI-NAV-001, UI-UI-001, UI-UI-002, UI-UI-018**: Layout, accessibility, errors, responsive behavior.

### Definition of done

- [ ] Full flow: sign in → record → upload (or offline → sync) → see processing → see transcript + artifacts.
- [ ] Realtime: detail updates without refresh when pipeline completes.
- [ ] All Phase 5 deliverables with `@spec` annotations; Phase 5 specs verified.
- [ ] Mobile-first and accessibility checks done; errors are clear and actionable.

---

## Risk assessment

| Risk | Mitigation |
|------|------------|
| ElevenLabs/Groq rate limits or downtime | Retry with backoff; set status failed and surface message; optional manual retry later. |
| Large audio blobs (upload timeout or storage) | Enforce max size (e.g. 100 MB) in client and backend; clear error if exceeded. |
| IndexedDB quota or browser limits | Cap pending queue size/count; eviction (FIFO); document limits for user. |
| WorkOS callback misconfiguration (e.g. mobile browser) | Test magic link on target devices; allowlist correct redirect URIs; fallback to OTP if needed. |

## References

- [HLD](../high-level-design.md)
- [LLDs](../llds/): authentication, recording-and-offline-sync, voice-pipeline, data-model-and-convex-backend, mobile-client-ui
- [EARS specs](../specs/): authentication-specs, recording-and-sync-specs, voice-pipeline-specs, data-and-backend-specs, client-ui-specs
- Convex: [auth (WorkOS)](https://docs.convex.dev/auth/authkit), [file storage](https://docs.convex.dev/file-storage), [actions](https://docs.convex.dev/functions/actions)
- ElevenLabs: [Speech-to-Text](https://elevenlabs.io/docs/api-reference/speech-to-text/convert)
- Groq: API docs for chosen model (e.g. gpt-oss-120b)
