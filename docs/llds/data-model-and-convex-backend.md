# Data Model and Convex Backend

**Created**: 2025-03-06  
**Status**: Design Phase  
**References**: [HLD](../high-level-design.md) — Storage, Voice pipeline, Secondary artifacts

## Context and Design Philosophy

All persistent app state lives in Convex: user-scoped recordings, transcripts, and secondary artifacts. The schema supports the voice pipeline (status progression, blob reference, transcript segments, artifact fields) and the client (list recordings, show one with transcript + artifacts). Blob storage holds audio; document tables hold metadata and text. Realtime subscriptions let the client show "processing" → "ready" without polling.

## Data Model

### Recordings

One document per recording (one per upload from the client).

| Field | Type | Description |
|-------|------|--------------|
| `userId` | Id\<users\> or string | Convex auth user id (or dev user when unauth); all queries filter by this. |
| `status` | string | `uploaded` \| `transcribing` \| `transcribed` \| `post_processing` \| `ready` \| `failed` |
| `audioStorageId` | Id\<_storage\> | Convex blob storage id for the audio file. |
| `createdAt` | number | Timestamp (ms) when recording was created. |
| `durationSeconds` | number? | Optional; set by client or pipeline. |
| `title` | string? | Optional; set by pipeline or by title backfill action when missing/datetime-like. |
| `errorMessage` | string? | Set when status is `failed`; for debugging. |

Indexes: by `userId`, by `userId` + `createdAt` (for "my recordings" list, newest first).

### Transcripts

Transcript can be embedded on the recording document or in a separate table; one transcript per recording.

**Option A — Embedded**: Add fields to `recordings`: `transcriptSegments`, `artifacts`.

**Option B — Separate table `transcripts`**: `recordingId`, `userId`, `segments`, `artifacts`, `updatedAt`.

Recommendation: **Option A** for v1 (simpler: one doc per recording with all derived data). If transcript or artifacts grow large, split later.

**Transcript segments** (array on recording or transcript doc):

```ts
// Example shape
{ speakerId: string, text: string, startTime?: number, endTime?: number }[]
```

Speaker ids are from ElevenLabs (e.g. `speaker_0`, `speaker_1`). Display as "Speaker 1", "Speaker 2" in UI.

**Artifacts** (object on same doc):

```ts
// Example shape
{ summary: string, keyPoints: string[], actionItems: string[] }
```

Optional: add `summaryHtml` or markdown if we want rich display. v1 can store plain strings.

### Users (if needed)

Convex auth may provide a built-in user or we store a minimal `users` table keyed by auth id with `email`, `name` from WorkOS. Use for display only; auth is WorkOS + Convex. Defer exact shape to implementation.

## Convex Functions

- **Mutations**
  - **createRecording / uploadRecording**: Generate upload URL for blob (or accept blob), create `recordings` doc with `userId`, `status: "uploaded"`, `audioStorageId`, `createdAt`. Then trigger the voice pipeline (invoke action or enqueue).
  - Optional: **updateRecordingStatus** (internal, called by pipeline action).
- **Queries**
  - **listRecordings**: By `userId`, ordered by `createdAt` desc. Return id, status, createdAt, durationSeconds (and optionally first line of summary for list preview).
  - **getRecording**: By id; verify `userId` matches auth. Return full doc (transcript segments + artifacts).
- **Actions**
  - **runVoicePipeline**: Input `recordingId`. Fetch recording doc and blob URL; call Groq Whisper then Groq chat (gpt-oss-120b); write back transcript, title, and artifacts; set status to `ready` or `failed`. Called after upload (scheduler.runAfter(0, ...)).
  - **backfillRecordingTitle**: Input `recordingId`. Load recording; if no title or datetime-like title and transcript/summary exists, call Groq for a short title and update via internal mutation. Called from frontend when displaying a recording that needs a title.
- **Internal mutations** (callable only from backend)
  - **setRecordingTitleInternal**: Input `recordingId`, `title`. Patch only the `title` field on the recording; used by backfillRecordingTitle.

## Blob Storage

- Use Convex file storage for audio. After client uploads blob, store the returned storage id in `recordings.audioStorageId`. Pipeline action fetches by id to send to Groq (Whisper). Retention: keep blobs as long as the recording doc exists; optional TTL or cleanup job later.

## Realtime

- Client subscribes to `getRecording(recordingId)` (or list) so when the pipeline updates status and transcript/artifacts, the UI updates without refresh. No extra polling needed.

## Open Questions & Future Decisions

### Resolved

1. ✅ One recording doc holds status, blob ref, transcript segments, and artifacts (embedded) for v1.
2. ✅ Pipeline triggered after upload; runs as Convex action.

### Deferred

1. Exact table names (`recordings` vs `recording`) and Convex auth user id type — implementation.
2. Pagination for list (cursor or limit/offset) — add when needed.
3. Soft delete or hard delete for recordings — implementation.

## References

- [Convex schema](https://docs.convex.dev/database/schemas), [file storage](https://docs.convex.dev/file-storage), [actions](https://docs.convex.dev/functions/actions)
- HLD § 3 (Storage), Voice pipeline LLD (output shapes)
- Recording and offline sync LLD (upload contract)
