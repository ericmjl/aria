import { NextResponse } from "next/server";

// WorkOS removed for now. Always return no token so Convex runs unauthenticated.
export async function GET() {
  return NextResponse.json({ token: null });
}
