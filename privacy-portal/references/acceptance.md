# Acceptance checklist

Use synthetic accounts and isolated storage. Never access or mutate real user records during testing without explicit permission.

- User A cannot list, download, inspect, sign, or delete User B's records by changing route/body IDs.
- Anonymous, expired, unverified, wrong-purpose, wrong-session or consumed proof cannot authorize sensitive actions.
- Two simultaneous create requests result in one active export; repeated jobs are idempotent.
- A failed dataset read cannot produce a ready archive. No raw tokens, password hashes or foreign data are exported.
- Missing, malformed, expired, unapproved or not-ready artifacts cannot be signed; URL lifetime cannot exceed expiry.
- Cleanup only removes validated, expired owned objects and resumes after failure; orphan sweeping is safe.
- Wrong, stale, over-attempted, or replayed deletion code fails. Confirming an already-running deletion does not duplicate a processor request.
- Explicit confirmation and purpose-bound proof are both required; account deletion retriable failure is distinguishable from completion.
- Failed or unavailable external revocation is accurately displayed; user sessions are invalidated after deletion begins.
- Login activity only reveals owner-visible data within configured retention, with escaped display labels and deterministic pagination.
- Staff-only publish and export review reject ordinary users; policy publishing fails safely on outdated revision.
- Unsafe HTML and URL schemes are rejected/escaped. Effective revision shown and consent receipt version match.
- All provider credentials remain server-side. Logs and analytics contain no raw verification secrets or private export URLs.

Run `node --test assets/privacy-policy.test.mjs` from the skill directory with Node.js 20+ or `npm test` from the full repository root. Add integration and browser tests for the host database, identity service, external revocation and HTTP routes. Assess legal requirements separately.
