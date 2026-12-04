# ParcelPro — Authentication & Authorization Strategy

Status: **PROPOSAL — awaiting approval.**
Stack: **Better Auth** (server in Express via Node handler, client in Next.js) + Mongoose. No custom JWT code. No packages installed yet — exact Better Auth API details must be verified against the installed version's docs at implementation time (arch risk #13).

## 1. Identity model

- **One user collection** (`users`, see database-schema §4.1): Better Auth's user model + additional fields `role`, `branchId`, `status`, `phone`, `profilePicture`.
- **Roles:** `customer` | `operator` | `admin` (spec enum). No other roles in Phase 1.
- **Credentials:**
  - Email + password (Better Auth hashing — no `passwordHash` in `users`).
  - Google social login (brief §6.2 Must) — needs OAuth client credentials (arch #7).
  - Password reset by email (brief §6.1 Must) — needs SMTP credentials (arch #6).
- **No public staff signup** (brief §7.4): sign-up endpoint is limited to `role: customer`; operator/admin accounts are created only by Admin through the API.

## 2. Authorization matrix (server-enforced; UI mirrors it)

| Resource / action                                                         | Visitor | Customer     | Operator (own branch)         | Admin |
| ------------------------------------------------------------------------- | ------- | ------------ | ----------------------------- | ----- |
| View active branches, fee quote, public tracking                          | ✓       | ✓            | ✓                             | ✓     |
| Register / log in                                                         | ✓       | ✓            | —                             | —     |
| Book parcel, pay, cancel own `booked` parcel                              | —       | ✓ (own)      | —                             | ✓     |
| View own parcels / payments / profile                                     | —       | ✓ (own only) | —                             | —     |
| Branch dashboard & branch-scoped parcel lists                             | —       | —            | ✓ (one branch)                | —     |
| Parcel actions: receive / dispatch / deliver / fail / retry / collect COD | —       | —            | ✓ (parcel touches own branch) | —     |
| Branch CRUD, activate/deactivate                                          | —       | —            | —                             | ✓     |
| Create/reassign/suspend operator accounts                                 | —       | —            | —                             | ✓     |
| User management (search, suspend/deactivate/reactivate)                   | —       | —            | —                             | ✓     |
| All-parcels oversight, admin cancel                                       | —       | —            | —                             | ✓     |
| Payment monitoring (online + COD)                                         | —       | —            | —                             | ✓     |
| Branch-scoped COD collected total (dashboard)                             | —       | —            | ✓ (own branch)                | ✓     |

Three independent checks, all mandatory (brief §10 "every action must be checked for permission on the server"):

1. **Authentication** — valid session exists.
2. **Role** — role allows this action class at all.
3. **Ownership/branch scope** — customer owns the resource; operator's `branchId` is origin/destination as required by the action (brief scenario 4: wrong-branch update is refused).

## 3. Session strategy & immediate lockout (brief §7.4, scenario 5)

- Sessions are **database-backed**; the session is read from DB on every request. **Do not enable session cookie caching** — caching would delay suspension until cache expiry.
- `requireAuth` middleware: resolve session → load user → reject if `status !== 'active'` (401/403). Suspension therefore takes effect on the very next request even if the browser still holds a valid cookie.
- Belt-and-braces: when Admin suspends/deactivates, the API also **deletes all sessions** of that user in the same operation.
- `requireRole('admin'|'operator'|'customer')` and `requireBranchScope` are pure middleware; route files declare them, controllers never re-implement them (keeps handlers logic-free).
- Services still re-verify ownership of the specific resource (defense in depth — e.g., operator passes branch middleware but requests a foreign parcel id → 404/403 from service).

## 4. Request pipeline & cookie strategy

```
Browser ── same-origin ──> Next.js (/api/* rewrite) ──> Express API
                                     │
                         /api/auth/* → Better Auth handler (mounted BEFORE express.json)
                         /api/v1/*   → app routes (json body parsed)
```

- Dev: `next.config.ts` rewrite `/api/:path*` → `http://localhost:5000/api/:path*`; prod: single domain, reverse proxy. Cookies stay first-party → default `SameSite=Lax` works, no CORS credential gymnastics.
- Better Auth base path: `/api/auth/*` (sign-in, sign-up, sign-out, get-session, forget/reset password, Google OAuth).
- CORS is therefore only a fallback (enabled for direct API access during testing), not the primary mechanism.

## 5. Frontend guarding (convenience only)

- Next.js `middleware.ts`: unauthenticated → `(auth)/login`; wrong role → role home. **Never trusted for security** — every protected action also passes the API matrix (§2).
- Better Auth client provides session state to components; role drives navigation/menus.
- After login, users land by role: customer → `/customer`, operator → `/operator`, admin → `/admin`.

## 6. Account lifecycle

| Event                           | Effect                                                                                                                                                                              |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin creates operator          | `role: operator`, `branchId` set (must be active branch — §7.5), `status: active`; account is seeded with a temp password / invite (email delivery optional in Phase 1 — open item) |
| Admin reassigns operator branch | single `branchId` update; operator's scope changes on next request                                                                                                                  |
| Admin suspends / deactivates    | `status` flips + all sessions deleted → immediate lockout (§3)                                                                                                                      |
| Reactivate                      | `status: active`; user logs in again                                                                                                                                                |
| Customer self profile update    | name, phone, profile picture only — role/status/branch are never client-writable                                                                                                    |

## 7. Bootstrap & secrets

- **First Admin** is created by a reviewed seed script (`api/src/scripts/seed-admin.ts`, run once, credentials supplied out-of-band with client approval — brief §13). No API endpoint ever creates an admin.
- **Demo data script** (brief §15) creates branches, operators, one admin, one customer.
- Secrets (`BETTER_AUTH_SECRET`, Google, SMTP, SSLCommerz, `MONGODB_URI`) live only in `api/.env` (gitignored) — never in `web/`, never in responses (brief §10).

## 8. Public privacy & abuse controls (brief §7.7, §10)

- Public tracking endpoint returns an allow-list DTO only: trackingId, status, booking/estimated dates, origin/destination _area_, current branch name, movement history (status, branch, timestamp — **no actor names/roles**, no phones/emails/addresses, no payment data). Serialization happens in the API service, not by omitting fields in the UI.
- Rate limiting: Better Auth's built-in limiter for auth routes; a light limiter on public tracking and fee-quote (prevents enumeration/scraping).
- Validation of all inputs at the controller boundary (hand-rolled validators, no Zod).

## 9. Security checklist ↔ brief

| Brief requirement                              | Where satisfied                                                  |
| ---------------------------------------------- | ---------------------------------------------------------------- |
| §7.4 no staff public signup                    | sign-up restricted to customer (§1)                              |
| §7.4 one branch per operator, branch-only data | `branchId` + `requireBranchScope` + service checks (§2)          |
| §7.4 suspension immediate                      | per-request session check + session deletion (§3)                |
| §7.4 no URL-based privilege escalation         | server matrix is authoritative (§2), UI guards are cosmetic (§5) |
| §7.7 public tracking privacy                   | allow-list DTO (§8)                                              |
| §10 server-side permission checks              | middleware + service re-check (§2)                               |
| §10 secrets never visible                      | env-only secrets (§7)                                            |
| §9 payment safety                              | signature/verification + idempotency — see api-planning §4       |
