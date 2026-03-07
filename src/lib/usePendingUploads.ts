"use client";

import { useState, useEffect, useCallback } from "react";

const DB_NAME = "aria-pending-uploads";
const STORE_NAME = "pending";

export interface PendingRecording {
  id: string;
  blob: Blob;
  createdAt: number;
  durationSeconds?: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
  });
}

export async function getPendingRecordings(): Promise<PendingRecording[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result ?? []);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function addPendingRecording(rec: PendingRecording): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(rec);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function removePendingRecording(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

const MAX_PENDING = 50;

export function usePendingUploads() {
  const [pendingCount, setPendingCount] = useState(0);
  const [pendingList, setPendingList] = useState<PendingRecording[]>([]);

  const refresh = useCallback(async () => {
    const list = await getPendingRecordings();
    setPendingList(list);
    setPendingCount(list.length);
  }, []);

  useEffect(() => {
    refresh();
    if (typeof window !== "undefined") {
      window.addEventListener("online", refresh);
      return () => window.removeEventListener("online", refresh);
    }
  }, [refresh]);

  return {
    pendingCount,
    pendingList,
    refresh,
    addPending: addPendingRecording,
    removePending: removePendingRecording,
    maxPending: MAX_PENDING,
  };
}
