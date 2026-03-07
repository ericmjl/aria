# Voice Pipeline — EARS Specifications

**Created**: 2025-03-06  
**Traces to**: [LLD: voice-pipeline](../llds/voice-pipeline.md)

---

## Trigger and orchestration

- [ ] **PIPE-BE-001**: The system shall trigger the voice pipeline as soon as a new recording is persisted (blob stored, recording document created with status indicating upload complete).
- [ ] **PIPE-BE-002**: The system shall run the pipeline server-side only (Convex action or equivalent); Groq API key shall never be sent to the client.
- [ ] **PIPE-BE-003**: The system shall update the recording status through the states: uploaded → transcribing → transcribed → post_processing → ready (or failed at any step).
- [ ] **PIPE-BE-004**: For a given recording id, the system shall run the pipeline at most once per upload; no duplicate processing of the same recording.

## Transcription (Groq Whisper)

- [ ] **PIPE-BE-005**: The system shall call the Groq Whisper API (e.g. whisper-large-v3-turbo) with the recording audio URL to produce a transcript.
- [ ] **PIPE-BE-006**: The system shall store the transcript as an ordered list of segments, each with at least speakerId and text (and optionally timestamps), on the recording document.
- [ ] **PIPE-BE-007**: If the Whisper call fails (no segments, API error), the system shall set the recording status to failed, store an error message for debugging, and shall not proceed to Groq chat.

## LLM post-processing (Groq)

- [ ] **PIPE-BE-008**: The system shall call the Groq API with model `openai/gpt-oss-120b` (or the correct identifier at implementation time) with the transcript to produce title and secondary artifacts.
- [ ] **PIPE-BE-009**: The system shall generate and store at least: title (optional string), summary (string), keyPoints (array of strings), actionItems (array of strings).
- [ ] **PIPE-BE-010**: The system shall store the artifacts and optional title on the recording document in a structured form so the client can display them.
- [ ] **PIPE-BE-011**: If the Groq call fails, the system shall set status to failed and store an error message; behavior is implementation-defined (e.g. retry once).

## Title backfill

- [ ] **PIPE-BE-012**: The system shall provide an action (e.g. backfillRecordingTitle) that, when invoked with a recording id, generates a short title from the recording’s transcript or summary using the same Groq model, and updates only the recording’s title via an internal mutation, when the recording has no title or a datetime-like title.

## Idempotency and retry

- [ ] **PIPE-BE-013**: If the pipeline fails after a partial write, the system shall either retry the pipeline idempotently or mark the recording failed and allow manual or scheduled retry; v1 need not support resume from an intermediate step.
