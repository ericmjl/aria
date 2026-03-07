"use client";

import { ReactNode, useCallback, useState } from "react";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithAuth } from "convex/react";

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const [convex] = useState(
    () => new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!)
  );
  return (
    <ConvexProviderWithAuth client={convex} useAuth={useAuthNoOp}>
      {children}
    </ConvexProviderWithAuth>
  );
}

// No auth for now (WorkOS removed). Convex runs unauthenticated.
function useAuthNoOp() {
  const [token] = useState<string | null>(null);
  const fetchAccessToken = useCallback(async () => null, []);
  return {
    isLoading: false,
    isAuthenticated: false,
    fetchAccessToken,
  };
}
