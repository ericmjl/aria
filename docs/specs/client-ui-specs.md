# Client UI — EARS Specifications

**Created**: 2025-03-06
**Traces to**: [LLD: mobile-client-ui](../llds/mobile-client-ui.md)

---

## Layout and accessibility

- [ ] **UI-NAV-001**: The system shall use a mobile-first layout; primary viewport is phone-sized with touch-friendly controls (e.g. touch targets at least 44px).
- [ ] **UI-UI-001**: The system shall ensure interactive elements are focusable and that recording state (recording on/off, processing, ready) is visible or announced for accessibility.
- [ ] **UI-UI-002**: The system shall display clear, actionable messages when errors occur (e.g. mic denied, upload failed, pipeline failed).

## Recording list (home)

- [ ] **UI-UI-003**: The system shall display the user's recordings in a list, newest first, with at least date/time, status, and optionally duration and a one-line summary preview.
- [ ] **UI-UI-004**: When the user has no recordings, the system shall display an empty state that directs the user to the red record button below to start their first recording.
- [ ] **UI-UI-005**: The system shall provide a prominent Record control (FAB with mic icon and "New" label) that starts a new recording flow (navigate to record screen, which auto-starts recording).
- [ ] **UI-UI-006**: When the user taps a list item, the system shall navigate to the recording detail screen for that recording.
- [ ] **UI-UI-006b**: The system shall display recording title when present; otherwise date/time. When title is missing or datetime-like and transcript or summary exists, the system shall trigger a one-time title backfill so the title is filled in.

## Recording screen (in progress)

- [ ] **UI-UI-007**: The system shall show a recording screen with a visible REC indicator (e.g. red dot + "Recording"), duration, and a large Stop control with an explicit "Stop" label; and shall show the instruction to tap the button to stop and save. When arriving from the FAB, the system shall show "Starting microphone…" and auto-start recording without a second tap.
- [ ] **UI-UI-008**: When the user stops recording and upload starts, the system shall show an "Uploading…" state until the upload completes or fails.
- [ ] **UI-UI-009**: When the user stops recording and the recording is saved offline, the system shall show a "Saved offline" (or similar) message and then return to the list or a pending state.

## Recording detail (transcript and artifacts)

- [ ] **UI-UI-010**: When the recording status is processing, the system shall show "Processing…" (and optionally step: Transcribing / Generating summary); the UI shall update automatically when status becomes ready (realtime).
- [ ] **UI-UI-011**: When the recording status is ready, the system shall display the transcript with speaker labels (e.g. "Speaker 1: …", "Speaker 2: …") in chronological order, scrollable.
- [ ] **UI-UI-012**: When the recording status is ready, the system shall display secondary artifacts: summary (paragraph), key points (bulleted list), action items (bulleted or checklist) with clear typographic hierarchy.
- [ ] **UI-UI-013**: When the recording status is failed, the system shall show an error message and optional detail (e.g. "Transcription failed. You can try again or delete this recording.").
- [ ] **UI-UI-014**: The system shall provide a way to go back from the recording detail to the list (e.g. back button or nav).
- [ ] **UI-UI-015**: The system may provide a Delete action for a recording (with confirmation); behavior is implementation-defined.

## Pending uploads indicator

- [ ] **UI-UI-016**: When there are pending uploads in IndexedDB, the system shall show an indicator (e.g. "N pending uploads" or banner) on or near the list so the user knows sync will occur when online.
- [ ] **UI-UI-017**: When pending uploads are successfully synced, the system shall clear the pending indicator and show the new recordings in the list.

## Responsive behavior

- [ ] **UI-UI-018**: On larger viewports (tablet/desktop), the system shall preserve the same flows and shall not break layout; primary design target remains mobile.
