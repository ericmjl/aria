"use client";

import { useEffect, useRef, useCallback } from "react";
import { useMutation } from "convex/react";
import { api } from "convex/_generated/api";
import {
  getPendingRecordings,
  removePendingRecording,
} from "@/lib/usePendingUploads";

export function SyncPendingRecordings() {
  const generateUploadUrl = useMutation(api.recordings.generateUploadUrl);
  const createRecording = useMutation(api.recordings.createRecording);
  const syncingRef = useRef(false);

  const sync = useCallback(async () => {
    if (syncingRef.current || typeof navigator === "undefined" || !navigator.onLine) return;
    const pending = await getPendingRecordings();
    if (pending.length === 0) return;

    syncingRef.current = true;
    for (const rec of pending) {
      try {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": rec.blob.type },
          body: rec.blob,
        });
        if (!response.ok) continue;
        const { storageId } = (await response.json()) as { storageId: string };
        await createRecording({
          audioStorageId: storageId,
          durationSeconds: rec.durationSeconds,
        });
        await removePendingRecording(rec.id);
      } catch {
        // keep in queue for next sync
      }
    }
    syncingRef.current = false;
  }, [generateUploadUrl, createRecording]);

  useEffect(() => {
    sync();
  }, [sync]);

  useEffect(() => {
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [sync]);

  return null;
}
