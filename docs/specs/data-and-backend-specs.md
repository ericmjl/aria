# Data Model and Convex Backend — EARS Specifications

**Created**: 2025-03-06  
**Traces to**: [LLD: data-model-and-convex-backend](../llds/data-model-and-convex-backend.md)

---

## Schema (recordings)

- [ ] **DATA-BE-001**: The system shall store one document per recording with at least: userId, status, audioStorageId, createdAt; and optionally durationSeconds, title, errorMessage.
- [ ] **DATA-BE-002**: The system shall store recording status as one of: uploaded, transcribing, transcribed, post_processing, ready, failed.
- [ ] **DATA-BE-003**: The system shall embed transcript segments and artifacts on the recording document for v1 (one doc per recording with full derived data).
- [ ] **DATA-BE-004**: The system shall store transcript segments as an array of objects with at least speakerId and text (and optionally startTime, endTime).
- [ ] **DATA-BE-005**: The system shall store artifacts as an object with at least summary (string), keyPoints (array of strings), actionItems (array of strings).
- [ ] **DATA-BE-006**: The system shall index recordings by userId and by userId + createdAt so the list can be queried per user, ordered newest first.

## Mutations and upload

- [ ] **DATA-BE-007**: The system shall provide a mutation (or equivalent) that accepts an audio upload, stores the blob in Convex file storage, creates a recording document with status uploaded (or pending_processing), and triggers the voice pipeline.
- [ ] **DATA-BE-008**: The system shall set the recording's userId from the authenticated Convex user for every new recording.

## Queries

- [ ] **DATA-BE-009**: The system shall provide a query that returns the authenticated user's recordings ordered by createdAt descending (list); each item shall include at least id, status, createdAt, and optionally durationSeconds and a short summary preview.
- [ ] **DATA-BE-010**: The system shall provide a query that returns a single recording by id, only if the recording's userId matches the authenticated user; the result shall include full transcript segments and artifacts when status is ready.
- [ ] **DATA-BE-011**: The system shall allow the client to subscribe to the single-recording query (realtime) so the UI updates when the pipeline updates status, transcript, or artifacts.

## Blob storage and pipeline action

- [ ] **DATA-BE-012**: The system shall use Convex file storage for audio blobs; the pipeline action shall be able to fetch the blob by storage id to send to Groq (Whisper).
- [ ] **DATA-BE-013**: The system shall provide an action (e.g. runVoicePipeline) that takes a recording id, fetches the recording and blob, calls Groq Whisper then Groq chat (gpt-oss-120b), and writes back transcript, title, artifacts, and status via mutations. The system shall also provide a title backfill action and an internal mutation to set only the title when triggered from the frontend.
