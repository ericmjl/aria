# Recording and Offline Sync — EARS Specifications

**Created**: 2025-03-06  
**Traces to**: [LLD: recording-and-offline-sync](../llds/recording-and-offline-sync.md)

---

## Capture

- [ ] **REC-UI-001**: The system shall allow the user to start recording with one tap (Record button or FAB) and stop with one tap (Stop button).
- [ ] **REC-UI-002**: While recording is in progress, the system shall display recording state (at least duration; optionally level or waveform).
- [ ] **REC-UI-003**: The system shall request microphone permission when the user first attempts to record.
- [ ] **REC-UI-004**: If the user denies microphone permission or permission is dismissed, the system shall show a clear message and shall not start recording.
- [ ] **REC-BE-001**: The system shall capture audio using the browser MediaRecorder in a format accepted by the backend and by the transcription service (e.g. WebM for Groq Whisper).

## Upload (online)

- [ ] **REC-UI-005**: When the user stops recording and the client is online, the system shall upload the recording to the backend and show an "Uploading…" state until upload completes.
- [ ] **REC-BE-002**: The system shall create exactly one recording document per successful upload, with status indicating the recording is ready for processing (e.g. uploaded or pending_processing).
- [ ] **REC-BE-003**: The system shall store the audio blob in Convex file storage and associate its storage id with the recording document.

## Offline queue and sync

- [ ] **REC-UI-006**: When the user stops recording and the client is offline or upload fails, the system shall persist the recording locally (IndexedDB) and show a "pending upload" or "saved offline" state.
- [ ] **REC-BE-004**: The system shall store pending uploads in IndexedDB with at least the recording blob and minimal metadata (e.g. local id, created time).
- [ ] **REC-UI-007**: When the app loads and when the client detects connectivity (e.g. online event), the system shall attempt to upload all pending recordings from IndexedDB.
- [ ] **REC-BE-005**: When an upload of a pending recording succeeds, the system shall remove that item from IndexedDB and update the UI (e.g. add to list); when it fails, the system shall keep it in IndexedDB for a later retry.
- [ ] **REC-UI-008**: The system shall show an indicator when there are pending uploads (e.g. "N pending uploads" or a banner) so the user knows recordings will sync when online.

## Errors and limits

- [ ] **REC-UI-009**: If upload fails (network or server error), the system shall show a clear, actionable message and shall retain the recording in the local queue for retry.
- [ ] **REC-BE-006**: The system shall enforce a reasonable size or count limit on the local pending queue (e.g. max N items or M MB) to avoid unbounded storage; eviction policy (e.g. FIFO) when the limit is reached.
