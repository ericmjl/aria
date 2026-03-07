# Authentication — EARS Specifications

**Created**: 2025-03-06  
**Traces to**: [LLD: authentication](../llds/authentication.md)

---

## Current implementation (auth optional)

- [ ] **AUTH-BE-000**: When no authenticated user is present, the system shall use a fixed dev user id (e.g. DEV_USER_ID) for Convex so that recordings, list, and detail flows work without sign-in.
- [ ] **AUTH-BE-003**: The system shall store credentials and API keys only in environment variables; no secrets shall be included in the client bundle.

## Sign-in and session (when auth is re-enabled)

- [ ] **AUTH-UI-001**: The system shall display a sign-in screen when the user has no valid Convex/WorkOS session (when auth is enabled).
- [ ] **AUTH-UI-002**: The system shall offer "Sign in with email" (magic link or OTP) as the primary sign-in option.
- [ ] **AUTH-UI-003**: When the user submits an email on the sign-in screen, the system shall initiate the WorkOS auth flow and show feedback that a link or code was sent.
- [ ] **AUTH-UI-004**: When the user completes the callback (magic link or OTP), the system shall establish a Convex session and redirect the user to the recording list (home).
- [ ] **AUTH-UI-005**: When the user has a valid session, the system shall not show the sign-in screen and shall allow access to the app.

## Identity and data scoping (when auth is re-enabled)

- [ ] **AUTH-BE-001**: The system shall use Convex auth with WorkOS AuthKit (or equivalent); all Convex queries and mutations shall receive the authenticated user identity.
- [ ] **AUTH-BE-002**: The system shall scope all recording, transcript, and artifact data by the authenticated user id; no user shall see or modify another user's data.

## Security and configuration

- [ ] **AUTH-BE-004**: The system shall allowlist callback and redirect URLs in the WorkOS dashboard when auth is enabled.
- [ ] **AUTH-UI-006**: If the user denies or dismisses permission required for auth (e.g. cookies), the system shall show a clear message and not assume an authenticated state.
