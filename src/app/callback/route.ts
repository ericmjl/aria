import { NextResponse } from "next/server";

// WorkOS removed for now. Redirect to home.
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return NextResponse.redirect(new URL("/", baseUrl));
}
