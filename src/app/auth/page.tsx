"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// WorkOS removed. Redirect to home (which sends to /recordings).
export default function AuthPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Loading…</p>
    </div>
  );
}
