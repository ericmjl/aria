# Authentication (Optional — WorkOS + Convex Later)

**Created**: 2025-03-06  
**Status**: Design Phase  
**References**: [HLD](../high-level-design.md) — Auth, Private personal use

## Context and Design Philosophy

Auth is currently **optional**. The app runs without requiring sign-in: middleware is pass-through, sign-in/callback/convex-token/sign-out routes are stubbed, and Convex uses a fixed `DEV_USER_ID` when identity is null. This allows recording, upload, sync, and list/detail to work for development and testing. WorkOS + Convex AuthKit can be re-enabled for production so that data is scoped per user.

## Current Behavior (No Auth)

- **Middleware**: Does not redirect unauthenticated users; paths such as `/api/convex-token`, `/auth`, `/api/sign-out` are allowlisted so the app and Convex client can operate without a real session.
- **Convex**: All mutations and queries that need a user id call a small helper that returns `ctx.auth.getUserIdentity()?.subject ?? DEV_USER_ID` (e.g. `"dev-user"`). Recordings and data are therefore scoped to this dev user when no one is signed in.
- **Client**: Uses ConvexProvider (or equivalent) without AuthKit; no sign-in screen is required. Home redirects to `/recordings`; users can record and view list/detail without logging in.

## Future: WorkOS AuthKit (When Re-Enabled)

**Chosen**: WorkOS AuthKit.

**Flow (high level)**:

1. User opens app; if no valid session, show sign-in (e.g. "Sign in with email").
2. User enters email; WorkOS sends magic link (or OTP).
3. User taps link (or enters OTP); callback hits WorkOS then Convex.
4. Convex provider receives WorkOS token, establishes Convex session; all subsequent Convex queries/mutations are scoped to that user.
5. Session persists. On next visit, if session valid, user goes straight to app.

Redirect URIs must be configured in WorkOS (e.g. production and localhost). Convex identity binding: all tables that store user data include a `userId` derived from Convex auth; every read/write is filtered by this identity when auth is enabled.

## Security and Secrets

- WorkOS Client ID and API key (when used) live in environment variables; never in client bundle.
- Convex env vars for backend (e.g. GROQ_API_KEY); no public API routes that bypass Convex when auth is enabled.

## Open Questions & Future Decisions

### Resolved

1. Auth is optional for current implementation; Convex uses DEV_USER_ID when identity is null.
2. WorkOS AuthKit can be re-enabled for production; Convex has first-class integration.

### Deferred

1. Exact email delivery path and Resend usage — when re-enabling auth.
2. Optional SSO / social login — can add later.

## References

- [Convex Auth + WorkOS AuthKit](https://docs.convex.dev/auth/authkit)
- HLD § 2 (Auth), § 3 (Auth decision)
