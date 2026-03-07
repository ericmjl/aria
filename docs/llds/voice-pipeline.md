# Voice Pipeline (Groq: Whisper + LLM)

**Created**: 2025-03-06  
**Status**: Design Phase  
**References**: [HLD](../high-level-design.md) — Voice pipeline, Transcribe, Secondary artifacts

## Context and Design Philosophy

After audio is stored in Convex, the pipeline (1) transcribes with Groq Whisper, (2) post-processes with Groq chat (openai/gpt-oss-120b) to produce title, summary, key points, and action items. All steps run server-side (Convex actions); API keys never touch the client. The pipeline is triggered once per recording and produces one transcript (single-speaker segments) and one set of artifacts stored back in Convex. Titles can be backfilled from the frontend when missing or datetime-like via a separate action.

## Pipeline Trigger

- **When**: As soon as a new recording is persisted (blob stored, recording document created with status `uploaded`). Trigger is a Convex action invoked by the mutation after upload (scheduler.runAfter(0, runVoicePipeline, { recordingId })).
- **Input**: Recording id; the action fetches the recording doc and blob URL from Convex storage.

## Step 1: Transcription (Groq Whisper)

- **API**: Groq Whisper API (`whisper-large-v3-turbo`). Audio is supplied via URL (Convex storage getUrl). Format: WebM (from browser MediaRecorder) is supported.
- **Output**: Plain transcript text plus segments. Segments are normalized to a canonical form: list of `{ speakerId, text, startTime?, endTime? }`. In v1 we use a single speaker id (e.g. `speaker_0`) since Whisper does not perform diarization.
- **Errors**: On failure (missing key, no segments, API error), set recording status to `failed`, store error message, and do not proceed to Groq chat.

## Step 2: LLM Post-Processing (Groq)

- **Input**: The full transcript text (and optionally segments).
- **API**: Groq chat completions with model `openai/gpt-oss-120b`. Single prompt that asks for JSON: title (short phrase), summary, keyPoints (array), actionItems (array).
- **Output**: Parsed JSON; store title on the recording and artifacts (summary, keyPoints, actionItems) on the recording document. Title is optional; if missing or empty, frontend can trigger a backfill.
- **Errors**: On failure, set status to `failed` and store error message; do not retain partial artifacts in the main pipeline (implementation may retry once).

## Title Backfill (Frontend-Triggered)

- **When**: The frontend (list or detail page) shows a recording that has no title (or a title that looks like a datetime). If the recording has transcript or summary content, the client calls the `backfillRecordingTitle` action once per recording.
- **Action**: Load recording by id; if title is present and not datetime-like, return. Otherwise build source text from transcript segments or artifacts.summary; call Groq (same model) with a short “summarize in 3–8 words as a title” prompt; then call an internal mutation to set only the `title` field on the recording.

## Orchestration and State

- **State machine**: `uploaded` → `transcribing` → `transcribed` → `post_processing` → `ready` (or `failed` at any step). Recording document holds status so the client can show "Processing…" vs "Ready".
- **Convex actions**: Run Whisper and Groq from Convex actions; secrets (GROQ_API_KEY) from Convex env; write results back via mutations (updateRecordingPipeline, setRecordingTitleInternal for backfill).
- **Idempotency**: For a given recording id, the main pipeline runs once per upload. Backfill action is idempotent (skips if title already set and not datetime-like).

## Data Shapes (Summary)

- **Transcript**: List of segments with speakerId and text (and optionally timestamps). Stored on the recording document.
- **Title**: Optional string on the recording; set by pipeline or backfill action.
- **Artifacts**: `summary` (string), `keyPoints` (string[]), `actionItems` (string[]). Stored on the recording document; client displays alongside transcript.

## Open Questions & Future Decisions

### Resolved

1. Groq-only pipeline: Whisper for transcription, gpt-oss-120b for artifacts and title (and title backfill).
2. Pipeline runs server-side only; trigger on new recording. Title backfill is frontend-triggered, backend-executed.

### Deferred

1. Multi-speaker diarization (e.g. separate service or model) — later.
2. Retry and partial-failure behavior — implement with simple retry then mark failed.

## References

- Groq API docs (Whisper, Chat Completions, model `openai/gpt-oss-120b`)
- HLD § 3 (Voice pipeline), § 4 (Transcription, LLM)
- Data model LLD (recording, transcript, artifacts, title schema)
