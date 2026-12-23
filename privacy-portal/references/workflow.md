# Privacy-center workflows

## Identity and verification

Authenticate server-side on every private route; derive an immutable subject and session identifier from the verified credential. Enforce owner predicates in queries and context binding in services, even if the database client uses elevated credentials. A proof must bind subject, session, purpose (such as export, download, deletion), verification timestamp, expiry, and one-use state when needed. Proof data must come from a trusted verifier or protected server store; never accept a proof object sent by a browser as authoritative. Check recent verification again when a sensitive action is confirmed, rather than when a modal opens.

Issue challenges to an already-authenticated subject. Apply per-account and per-IP abuse controls, store a keyed digest with expiry and attempt counter, and consume using a compare-and-set or database transaction. Keep action-confirmation separate from code verification. Revocation, logout, and credential changes should invalidate relevant proof.

## Export

Use request states `queued → processing → ready | failed` plus `expired`. A configurable review decision is independent: `pending | approved | rejected`. If no review is necessary, generation may proceed directly without pretending the user has an approval. The operator must configure policy with appropriate legal timing and fallback.

- On create: require a verified session and, where appropriate, fresh proof; use an idempotency key and one-active-request database constraint; rate limit retries.
- In a worker: use a fixed export schema and explicit subject-scoped query inventory. Fail on a required dataset read failure rather than creating a misleading partial archive. Write JSON or another portable format with a schema version, creation time, and allowed datasets. Exclude secrets, password hashes, active tokens, recovery codes, internal abuse signals and unrelated people's data.
- Store privately under a deterministic subject/request object key. Record readiness only after durable storage success; if DB transition fails, sweep orphaned objects later.
- On download: verify authenticated ownership of the request, any required review, ready state, object-key consistency and expiration. Sign only the exact object and bound URL lifetime by both a short default (e.g. 15 minutes) and the artifact expiry. Do not use a public bucket. Return generic denial/absence responses where needed to avoid cross-account disclosure. Use no-store on private responses.
- Cleanup: authenticated scheduler removes expired objects, then updates their records transactionally/idempotently. Retry safe partial failure. Never delete objects whose ownership/key cannot be validated.

## Permanent deletion

Display clear scope, irreversibility, pending export option and known retention exceptions. Ask the owner to explicitly confirm and complete fresh purpose-bound proof. Do not hold a legal data-access request hostage to an unrelated action.

An idempotent job should revoke sessions, prevent further writes, handle in-flight jobs, enumerate account-owned rows and objects, delete or anonymize them as appropriate, then close identity access according to the host's architecture. Document any ordered FK constraints, protected backups and processor retention. Persist enough minimal progress to retry failures; do not claim that everything disappeared synchronously if purge is asynchronous. Externally revoke OAuth grants where supported and where the correct authorized token is still available; if unavailable or failed, inform the user accurately and point to the relevant provider's settings. A minimal non-identifying audit may be retained when justified. Never include internal credentials or codes in notifications.

## Login history

Use actual authentication events, not page visits. Include timestamp, event type, provider, and bounded display-safe device/browser labels when justified. IP and approximate location may be sensitive; only show what policy permits to the verified owner. Do not make exact-location claims from IP. Paginate newest-first, apply a configurable retention window, and audit staff access separately. User-agent strings are untrusted: classify server-side and escape on render.

## Legal content and consent

Maintain document key, immutable published version/revision, content blocks, effective timestamp, publisher audit and archived revisions. Staff require strong authentication and explicit publish permissions, and stale revisions produce conflicts. Sanitize renderable HTML with a maintained allowlist library or use safe plain text; forbid inline event handlers, scripts, frames, unsafe URL schemes and unsafe arbitrary styles. Draft and scheduled revisions must not masquerade as effective ones. Capture a receipt recording verified account, each exact document version, acceptance time, and minimal contextual metadata; never accept the browser's arbitrary timestamp or unrelated version. Use no-store where necessary, render revisions consistently, and handle updates without silently recording new acceptance.
