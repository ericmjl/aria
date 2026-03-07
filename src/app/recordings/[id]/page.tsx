"use client";

import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "convex/_generated/api";
import { Id } from "convex/_generated/dataModel";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useEffect } from "react";
import { shouldBackfillTitle } from "@/lib/isDatetimeTitle";

export default function RecordingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const recordingId = params.id as Id<"recordings">;
  const recording = useQuery(api.recordings.getRecording, { recordingId });
  const deleteRecording = useMutation(api.recordings.deleteRecording);
  const backfillTitle = useAction(api.voicePipeline.backfillRecordingTitle);
  const backfillRequested = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (
      !recording ||
      backfillRequested.current ||
      !shouldBackfillTitle(recording.title) ||
      (!(recording.transcriptSegments?.length) && !recording.artifacts?.summary)
    )
      return;
    backfillRequested.current = true;
    backfillTitle({ recordingId }).catch(() => {});
  }, [recording, recordingId, backfillTitle]);

  const handleDelete = async () => {
    if (!confirm("Delete this recording? This cannot be undone.")) return;
    await deleteRecording({ recordingId });
    router.push("/recordings");
  };

  if (recording === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading…</p>
      </div>
    );
  }

  if (recording === null) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <p className="text-gray-600">Recording not found.</p>
        <Link href="/recordings" className="mt-4 text-blue-600 hover:underline">
          Back to recordings
        </Link>
      </div>
    );
  }

  const isProcessing =
    recording.status !== "ready" && recording.status !== "failed";

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center">
        <Link
          href="/recordings"
          className="text-gray-600 hover:text-gray-900 min-w-[44px] min-h-[44px] flex items-center"
        >
          ← Back
        </Link>
        <h1 className="flex-1 text-center text-lg font-semibold text-gray-900 line-clamp-2">
          {recording.title?.trim() || new Date(recording.createdAt).toLocaleString()}
        </h1>
        <button
          type="button"
          onClick={handleDelete}
          className="text-red-600 hover:text-red-800 text-sm font-medium min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label="Delete recording"
        >
          Delete
        </button>
      </header>

      <main className="flex-1 p-4 pb-8">
        {isProcessing && (
          <p className="text-gray-600 py-4">Processing…</p>
        )}

        {recording.status === "failed" && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="font-medium text-red-800">Transcription failed</p>
            {recording.errorMessage && (
              <p className="text-sm text-red-700 mt-1">{recording.errorMessage}</p>
            )}
            <p className="text-sm text-red-600 mt-2 mb-3">
              You can try again or delete this recording.
            </p>
            <button
              type="button"
              onClick={handleDelete}
              className="px-3 py-1.5 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-md hover:bg-red-50"
            >
              Delete recording
            </button>
          </div>
        )}

        {recording.status === "ready" && (
          <>
            {recording.artifacts && (
              <div className="space-y-6 mb-8">
                <section>
                  <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    Summary
                  </h2>
                  <p className="text-gray-800 whitespace-pre-wrap">
                    {recording.artifacts.summary}
                  </p>
                </section>
                {recording.artifacts.keyPoints.length > 0 && (
                  <section>
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Key points
                    </h2>
                    <ul className="list-disc list-inside space-y-1 text-gray-800">
                      {recording.artifacts.keyPoints.map((point: string, i: number) => (
                        <li key={i}>{point}</li>
                      ))}
                    </ul>
                  </section>
                )}
                {recording.artifacts.actionItems.length > 0 && (
                  <section>
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Action items
                    </h2>
                    <ul className="list-disc list-inside space-y-1 text-gray-800">
                      {recording.artifacts.actionItems.map((item: string, i: number) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            <section>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Transcript
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
                {recording.transcriptSegments?.map((seg: { speakerId: string; text: string }, i: number) => (
                  <p key={i} className="text-gray-800">
                    <span className="font-medium text-gray-600">
                      Speaker {seg.speakerId.replace("speaker_", "")}:{" "}
                    </span>
                    {seg.text}
                  </p>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
