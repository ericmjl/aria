import { NextResponse } from "next/server";

// WorkOS removed for now. Redirect to home.
export async function GET() {
  return NextResponse.redirect(new URL("/", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"));
}
