# Integration contract

Treat these as conceptual names, adapt them to existing tables and authentication providers.

| Record | Fields |
|---|---|
| Export request | id, subject_id, idempotency_key, state, requested_at, review_status, reviewer (optional), ready_at, expires_at, object_key, sanitized_error_code |
| Step-up proof | proof_id, subject_id, session_id, purpose, verified_at, expires_at, consumed_at |
| Deletion job | id, subject_id (temporarily), phase, intended_scope, attempt, created_at, completed_at, non-sensitive_error_code |
| Login event | subject_id, occurred_at, event_kind, provider, minimal display metadata |
| Policy version | document_key, version, revision, rendered/escaped content, effective_at, publisher_id, published_at |
| Consent receipt | subject_id, policy_version identifiers, accepted_at, receipt_id |

## Routes and authorization

| Method/route (example) | Enforcement |
|---|---|
| GET /privacy/exports | verified owner; project safe request metadata |
| POST /privacy/exports | owner, step-up if configured, rate/idempotency guard |
| GET /privacy/exports/:id/download | verified owner, fresh proof if configured, eligible request, short signed URL |
| POST /privacy/delete/challenge | verified owner, rate limit, narrowly scoped challenge |
| POST /privacy/delete/confirm | owner, explicit confirmation, fresh one-use proof, atomic enqueue |
| GET /privacy/login-history | verified owner, configured step-up and retention |
| GET /policies/:key | public effective document only |
| POST /admin/policies/:key | staff permission, authenticated origin/CSRF protection, version compare-and-set |
| POST /admin/exports/:id/review | only if review configured; staff with explicit scope and audit |

The application database must enforce owner access and transaction guarantees. Elevated service clients remain server-only. Browser requests must not choose foreign owners, private storage keys or roles. Staff permission, CSRF checks and secure cookies differ by host framework; validate them in the server and production environment.

## UI

Privacy overview uses concise sections, not misleading switches: data access, account deletion, recent security activity and legal documents. Display queued/processing/ready/failed/expired states, optional review status and accessible error/retry controls. Use existing typography, focus management, reduced motion and keyboard patterns. Destructive confirmation is a separate dialogue and action, with clear retention and external-provider wording. Do not include a password, token, full recovery code or hidden user data in labels, error messages or analytics.

## Portable helper usage

The included Node.js module implements policy-only checks. Provide `actor` and `job` from verified server data. Call `exportDownloadDecision` before signing any object. For permanent deletion, use `deletionIntentAllowed` with a server-verified proof; then consume that proof and enqueue the deletion in a transaction. The functions are stateless and cannot replace storage, transactional constraints, cryptographic verification, rate limiting or legal review.
