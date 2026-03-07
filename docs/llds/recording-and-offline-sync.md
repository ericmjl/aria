# Recording and Offline Sync

**Created**: 2025-03-06  
**Status**: Design Phase  
**References**: [HLD](../high-level-design.md) — Record anywhere, Offline recording

## Context and Design Philosophy

The client must capture voice in the browser and get audio to the backend for processing. When the user is online, upload immediately. When offline (or upload fails), persist the recording locally and upload when connectivity returns so recording "always works" from the user's perspective. Balance reliability (no lost recordings), battery and storage (bounded local queue), and simplicity (single code path where possible).

## Capture (Browser)

- **API**: MediaRecorder to capture microphone input. Use WebM (opus when supported) for small file size; backend and Groq Whisper accept WebM.
- **UX**: One-tap start, one-tap stop. Show recording state (duration, level optional). On stop: either start upload (if online) or write to local queue (if offline or upload fails).
- **Permissions**: Request microphone permission on first record; handle denial and "permission dismissed" with clear messaging.

## Local Queue (Offline / Failed Upload)

- **Storage**: IndexedDB. One store (or logical equivalent) for "pending uploads": each entry is a recording (blob or blob reference) plus minimal metadata (local id, created time, optional duration). No need to store user identity in IndexedDB; identity is applied at upload time from the live Convex session.
- **When to write**: On stop recording, if upload fails (network error, 4xx/5xx) or if navigator.onLine is false, persist the recording blob + metadata to IndexedDB and show a "pending upload" state in the UI.
- **Size/count limits**: Define a reasonable cap (e.g. max N pending recordings or max M MB) to avoid unbounded storage; eviction policy (e.g. FIFO or "oldest first") if cap is hit. Exact numbers in implementation.

## Upload and Sync

- **Trigger**: When the app loads and when the client detects connectivity (e.g. `online` event or before a new recording), attempt to upload all pending items from IndexedDB.
- **Flow per pending item**: (1) Read blob + metadata from IndexedDB. (2) Call Convex mutation or action that accepts the audio (e.g. generateUploadUrl then PUT, or Convex blob storage API). (3) On success, remove from IndexedDB and update UI. (4) On failure, keep in IndexedDB and retry on next connectivity or next app load.
- **Idempotency**: Prefer creating one "recording" entity per upload; backend assigns stable id. Avoid duplicate processing (e.g. same blob uploaded twice) by treating "upload + create recording row" as the single unit of work; if upload succeeds and row is created, client removes from queue. No need for complex idempotency keys in v1 if backend design naturally prevents duplicates (e.g. one recording per upload).

## Convex / Backend Contract

- Client needs a way to upload audio and create a recording row in one logical step (e.g. Convex mutation that stores blob and creates a `recordings` document with status `uploaded` or `pending_processing`). The voice pipeline LLD consumes this (e.g. action triggered on new recording or polling).
- No requirement for partial upload or resumable upload in v1; whole-blob upload is acceptable. If a recording is very large, consider a size limit (e.g. 100 MB) and surface an error if exceeded.

## Open Questions & Future Decisions

### Resolved

1. ✅ Use IndexedDB for local queue; upload on connectivity and on load.
2. ✅ One recording = one blob upload = one backend recording entity.

### Deferred

1. Max duration/size — align with Groq/Convex limits and implementation; WebM is the chosen format.
2. Optional: background sync (e.g. Service Worker) for upload when tab is closed — v1 can rely on tab open for sync.

## References

- HLD § 1 (Record anywhere), § 3 (Voice pipeline — Capture), § 4 (Offline recording)
- [Convex file storage](https://docs.convex.dev/file-storage) (for upload API)
- Data model LLD (recording schema and mutations)
