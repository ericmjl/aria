"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addPendingRecording,
  usePendingUploads,
  PendingRecording,
} from "@/lib/usePendingUploads";

export default function RecordPage() {
  const [status, setStatus] = useState<"idle" | "starting" | "recording" | "uploading" | "saved_offline" | "error">("idle");
  const [duration, setDuration] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasAutoStartedRef = useRef(false);

  const generateUploadUrl = useMutation(api.recordings.generateUploadUrl);
  const createRecording = useMutation(api.recordings.createRecording);
  const { addPending, removePending, refresh } = usePendingUploads();
  const router = useRouter();

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // WebM (opus when supported) keeps file size small and is supported by Groq transcription.
      const webmOpus = "audio/webm;codecs=opus";
      const webm = "audio/webm";
      const mimeType = MediaRecorder.isTypeSupported(webmOpus) ? webmOpus : webm;
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setStatus("recording");
      setDuration(0);
      setErrorMessage(null);
      timerRef.current = setInterval(() => {
        setDuration((d) => d + 1);
      }, 1000);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Microphone access denied or unavailable."
      );
      setStatus("error");
    }
  }, []);

  const stopRecording = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== "recording") return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorder.stop();
    mediaRecorderRef.current = null;

    await new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    const blob = new Blob(chunksRef.current, {
      type: recorder.mimeType || "audio/webm", // always webm for small size + Groq support
    });
    const durationSeconds = duration;

    const online = typeof navigator !== "undefined" && navigator.onLine;

    let didUpload = false;
    if (online) {
      setStatus("uploading");
      setErrorMessage(null);
      try {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": blob.type },
          body: blob,
        });
        if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
        const { storageId } = (await response.json()) as { storageId: string };
        await createRecording({ audioStorageId: storageId, durationSeconds });
        didUpload = true;
        router.push("/recordings");
        return;
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : "Upload failed.");
        setStatus("error");
      }
    }

    if (!didUpload) {
      const pending: PendingRecording = {
        id: `pending-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        blob,
        createdAt: Date.now(),
        durationSeconds,
      };
      await addPending(pending);
      setStatus("saved_offline");
      setErrorMessage(null);
      await refresh();
    }
  }, [duration, generateUploadUrl, createRecording, router, addPending, refresh, status]);

  // One tap from list: land on this page and start recording immediately (no "tap to start" confusion).
  useEffect(() => {
    if (hasAutoStartedRef.current || status !== "idle") return;
    hasAutoStartedRef.current = true;
    setStatus("starting");
    startRecording();
  }, [startRecording, status]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center">
        <Link
          href="/recordings"
          className="text-gray-600 hover:text-gray-900 min-w-[44px] min-h-[44px] flex items-center"
        >
          ← Back
        </Link>
        <h1 className="flex-1 text-center text-lg font-semibold text-gray-900">
          Recording
        </h1>
        <span className="w-10" />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6">
        {(status === "idle" || status === "starting") && (
          <>
            <p className="text-gray-500 text-center mb-6">
              {status === "starting"
                ? "Starting microphone…"
                : "Tap the button below to start recording."}
            </p>
            <button
              onClick={startRecording}
              disabled={status === "starting"}
              className="flex items-center justify-center w-20 h-20 rounded-full bg-red-500 text-white shadow-lg hover:bg-red-600 active:bg-red-700 disabled:opacity-70 min-w-[44px] min-h-[44px]"
              aria-label="Start recording"
            >
              <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
              </svg>
            </button>
          </>
        )}

        {(status === "recording" || status === "uploading") && (
          <>
            {status === "recording" && (
              <div className="flex items-center gap-2 mb-2 text-red-600" aria-live="polite">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                </span>
                <span className="text-sm font-medium uppercase tracking-wide">Recording</span>
              </div>
            )}
            <p className="text-2xl font-mono text-gray-700 mb-1">
              {String(Math.floor(duration / 60)).padStart(2, "0")}:
              {String(duration % 60).padStart(2, "0")}
            </p>
            <p className="text-gray-500 mb-6">
              {status === "recording"
                ? "Tap the button below to stop and save."
                : "Uploading…"}
            </p>
            <button
              onClick={stopRecording}
              disabled={status === "uploading"}
              className="flex flex-col items-center justify-center gap-1.5 w-20 h-20 rounded-full bg-gray-800 text-white shadow-lg hover:bg-gray-900 active:bg-gray-950 disabled:opacity-50 min-w-[44px] min-h-[44px]"
              aria-label="Stop recording and save"
            >
              <svg className="w-8 h-8 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
              <span className="text-xs font-medium">Stop</span>
            </button>
          </>
        )}

        {status === "saved_offline" && (
          <>
            <p className="text-green-700 font-medium text-center mb-2">
              Saved offline
            </p>
            <p className="text-gray-600 text-center mb-6 text-sm">
              This recording will upload when you’re back online.
            </p>
            <Link
              href="/recordings"
              className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 min-h-[44px] flex items-center justify-center"
            >
              Back to recordings
            </Link>
          </>
        )}

        {status === "error" && errorMessage && (
          <>
            <p className="text-red-700 font-medium text-center mb-2">Error</p>
            <p className="text-gray-600 text-center mb-6 text-sm">
              {errorMessage}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setStatus("idle");
                  setErrorMessage(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 min-h-[44px]"
              >
                Try again
              </button>
              <Link
                href="/recordings"
                className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 min-h-[44px] flex items-center justify-center"
              >
                Back to recordings
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
