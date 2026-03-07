"use client";

import { useQuery, useAction } from "convex/react";
import { api } from "convex/_generated/api";
import Link from "next/link";
import { useRef, useEffect } from "react";
import { usePendingUploads } from "@/lib/usePendingUploads";
import { shouldBackfillTitle } from "@/lib/isDatetimeTitle";

export default function RecordingsPage() {
  const recordings = useQuery(api.recordings.listRecordings);
  const backfillTitle = useAction(api.voicePipeline.backfillRecordingTitle);
  const backfillRequested = useRef<Set<string>>(new Set());
  const { pendingCount } = usePendingUploads();

  useEffect(() => {
    if (!recordings?.length) return;
    for (const r of recordings) {
      const id = r._id;
      if (
        !shouldBackfillTitle(r.title) ||
        (!r.transcriptSegments?.length && !r.artifacts?.summary) ||
        backfillRequested.current.has(id)
      )
        continue;
      backfillRequested.current.add(id);
      backfillTitle({ recordingId: id }).catch(() => {});
    }
  }, [recordings, backfillTitle]);

  if (recordings === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading recordings…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">Aria</h1>
        {pendingCount > 0 && (
          <span className="text-sm text-amber-700 bg-amber-100 px-2 py-1 rounded">
            {pendingCount} recording{pendingCount !== 1 ? "s" : ""} waiting to sync
          </span>
        )}
      </header>

      <main className="flex-1 p-4 pb-24">
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
          Recordings
        </h2>

        {recordings.length === 0 && pendingCount === 0 ? (
          <p className="text-gray-500 py-8 text-center px-2">
            No recordings yet. Tap the red record button below to start your first recording.
          </p>
        ) : (
          <ul className="space-y-2">
            {recordings.map((r: { _id: string; createdAt: number; status: string; title?: string; durationSeconds?: number; artifacts?: { summary?: string } }) => (
              <li key={r._id}>
                <Link
                  href={`/recordings/${r._id}`}
                  className="block bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:border-gray-300 min-h-[44px] flex flex-col justify-center"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {r.title?.trim() || new Date(r.createdAt).toLocaleString()}
                        {!r.title?.trim() && r.durationSeconds != null &&
                          ` · ${Math.floor(r.durationSeconds / 60)}:${String(r.durationSeconds % 60).padStart(2, "0")}`}
                      </p>
                      {r.title?.trim() && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          {new Date(r.createdAt).toLocaleString()}
                          {r.durationSeconds != null &&
                            ` · ${Math.floor(r.durationSeconds / 60)}:${String(r.durationSeconds % 60).padStart(2, "0")}`}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${
                        r.status === "ready"
                          ? "bg-green-100 text-green-800"
                          : r.status === "failed"
                            ? "bg-red-100 text-red-800"
                            : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {r.status === "ready"
                        ? "Ready"
                        : r.status === "failed"
                          ? "Failed"
                          : "Processing…"}
                    </span>
                  </div>
                  {r.artifacts?.summary && (
                    <p className="text-sm text-gray-700 mt-1 line-clamp-2">
                      {r.artifacts.summary}
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>

      <div className="fixed bottom-6 left-0 right-0 flex justify-center">
        <Link
          href="/record"
          className="flex flex-col items-center justify-center gap-0.5 w-16 h-16 rounded-full bg-red-500 text-white shadow-lg hover:bg-red-600 active:bg-red-700 min-w-[44px] min-h-[44px]"
          aria-label="Start new recording"
        >
          <svg
            className="w-6 h-6 shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
            <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
          </svg>
          <span className="text-[10px] font-medium leading-tight">New</span>
        </Link>
      </div>
    </div>
  );
}
