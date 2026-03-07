# Mobile Client UI

**Created**: 2025-03-06  
**Status**: Design Phase  
**References**: [HLD](../high-level-design.md) — Mobile-first, Record anywhere, Transcribe with attribution, Secondary artifacts

## Context and Design Philosophy

The app is mobile-first: primary use is on a phone. Layouts are touch-friendly, single-column where appropriate, and avoid assuming a keyboard or large viewport. The user can record, see a list of recordings, and open one to read the transcript (with speaker attribution) and secondary artifacts (summary, key points, action items). All data is loaded from Convex via the authenticated client.

## Tech Stack (Client)

- **Framework**: Next.js (or chosen React framework) for routing and SSR/static as needed. Deployed on Vercel.
- **Backend client**: Convex React client (useQuery, useMutation, useAction) with ConvexProvider (auth optional; no AuthKit in current build).
- **Styling**: Tailwind (or chosen approach); ensure touch targets ≥ 44px and readable font sizes on small screens.

## Screens and Flows

### 1. Sign-in (when auth is re-enabled)

- Entry when there is no valid Convex/WorkOS session. Currently not required; app goes straight to recording list.

### 2. Home / Recording list

- **Primary view.** List of the user's recordings (or dev user's when unauth), newest first. Each list item: title (or date/time if no title), duration (if available), status (Processing… / Ready / Failed), and optionally a one-line summary preview. Titles that are missing or datetime-like are backfilled by the frontend (one-time trigger per recording).
- **Empty state**: "No recordings yet. Tap the red record button below to start your first recording."
- **FAB**: Red button with mic icon and "New" label (aria-label: "Start new recording"). Tapping navigates to the recording screen, which auto-starts recording.
- **Tap a list item**: Navigate to recording detail (transcript + artifacts).

### 3. Recording (in progress)

- **Start**: When the user lands on the record page from the FAB, show "Starting microphone…" and auto-start recording (no second tap). If the user navigates directly to the record page without auto-start, show "Tap the button below to start recording." and a mic button.
- **While recording**: Show a visible REC indicator (e.g. red pulsing dot + "Recording"), duration counter, and the instruction "Tap the button below to stop and save." A large Stop control (square icon + "Stop" label) stops recording and triggers upload or offline save.
- **Stop**: Stop MediaRecorder. If online, upload to Convex (show "Uploading…"); on success redirect to list. If offline (or upload fails), save to IndexedDB and show "Saved offline" with link back to list.
- **Layout**: Full-screen; one-handed use. Large, clearly labeled Stop control.

### 4. Recording detail (transcript + artifacts)

- **Title**: Display recording title when present; otherwise date/time. When title is missing or datetime-like and transcript/summary exists, the frontend triggers a one-time title backfill (action) so the title appears after a short delay.
- **When status is processing**: Show "Processing…". Use Convex realtime so the UI updates when status becomes `ready`.
- **When status is ready**:  
  - **Transcript**: Segments with speaker labels (e.g. "Speaker 1: …"). Chronological order. Scrollable.  
  - **Artifacts**: Summary (paragraph), Key points (bulleted list), Action items (bulleted list). Clear typographic hierarchy.
- **When status is failed**: Show error message and option to delete the recording.
- **Actions**: Delete (with confirm). Back to list.

### 5. Pending uploads (optional but recommended)

- If there are items in IndexedDB waiting to upload, show a small indicator on the list (e.g. "2 pending uploads") or a banner. Tapping could show a minimal "Pending" list and retry. When online, sync runs and indicator clears.

## Visual Hierarchy (Sketch)

```
┌─────────────────────────────────────┐
│ Aria                    [Profile?]  │  ← Header
├─────────────────────────────────────┤
│ Recordings                           │
│ ┌─────────────────────────────────┐ │
│ │ Mar 6, 2:30 pm · 3:24 · Ready   │ │  ← List item
│ │ "Summary preview..."            │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ Mar 5, 10:00 am · Processing…  │ │
│ └─────────────────────────────────┘ │
│                                     │
│              [ 🔴 Record ]           │  ← FAB / primary CTA
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ ← Back    Recording                  │
├─────────────────────────────────────┤
│  ● 01:24                             │  ← Duration
│  Recording...                        │
│                                     │
│         [ Stop ]                     │  ← Large stop
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ ← Back    Team standup · Mar 6      │
├─────────────────────────────────────┤
│ Summary                             │
│ The team discussed...               │
│                                     │
│ Key points                          │
│ • Point 1                           │
│ • Point 2                           │
│                                     │
│ Action items                        │
│ • Action 1                          │
│ • Action 2                          │
├─────────────────────────────────────┤
│ Transcript                          │
│ Speaker 1: So today we...            │
│ Speaker 2: I'll take that.          │
│ ...                                 │
└─────────────────────────────────────┘
```

## Responsive Behavior

- **Mobile (default)**: Single column, full-width list and detail. Sticky record button or FAB.
- **Larger viewport (tablet/desktop)**: Same flows; list can have max-width and detail can use a side panel or second column. Not the primary design target but should not break.

## Accessibility and UX

- Labels and buttons must be focusable and readable by screen readers. Recording state (recording on/off, processing, ready) announced or visible.
- Avoid long blocking operations on the main thread; upload and sync can be async with clear status.
- Errors (mic denied, upload failed, pipeline failed) with clear, actionable messages.

## Open Questions & Future Decisions

### Resolved

1. ✅ List → Detail flow; FAB "New" → record page with auto-start; transcript + artifacts + title on detail.
2. ✅ Realtime for processing → ready; pending-upload indicator; title backfill when missing or datetime-like.
3. ✅ Recording UX: "Starting microphone…", REC indicator, "Tap to stop and save", explicit Stop label.

### Deferred

1. Editable title for recordings — optional later; pipeline and backfill provide auto title.
2. PWA install prompt and offline shell — optional for v1.
3. Dark/light theme — implementation.

## References

- HLD § 1 (Goals), § 2 (Personas), § 3 (Client)
- Recording and offline sync LLD (capture and upload UX)
- Data model LLD (list and getRecording shape)
